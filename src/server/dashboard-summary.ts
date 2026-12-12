import {
  ACTIVITY_TIME_ZONE,
  type ActivityRange,
  bucketDates,
  DEFAULT_ACTIVITY_RANGE,
  rangeWindow,
} from "@/lib/activity-range";
import { SHAREABLE_TABS } from "@/lib/report-share";
import { ENGAGED_SECONDS, VISIT_DEVICES, VISIT_SOURCES } from "@/lib/share-visits";
import { db } from "@/server/db";

// Weekday (0 = Monday) and hour of a moment in Toronto time, for "when
// buyers look".
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: ACTIVITY_TIME_ZONE,
  weekday: "short",
  hour: "numeric",
  hourCycle: "h23",
});
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function weekdayHour(date: Date) {
  const parts = Object.fromEntries(clock.formatToParts(date).map((p) => [p.type, p.value]));
  return { day: WEEKDAYS.indexOf(parts.weekday), hour: Number(parts.hour) % 24 };
}

const unique = <T,>(values: T[]) => new Set(values).size;
const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

/** Counts per id, in the order of `ids`, with ids never seen kept at 0. */
function tally<Id extends string>(ids: readonly Id[], values: string[]) {
  const counts = new Map<string, number>(ids.map((id) => [id, 0]));
  for (const v of values) if (counts.has(v)) counts.set(v, counts.get(v)! + 1);
  return ids.map((id) => ({ id, count: counts.get(id)! }));
}

/** The street (first part) and the rest of an address. */
function splitAddress(full: string) {
  const [street, ...rest] = full.split(",").map((s) => s.trim());
  return { street, place: rest.filter((s) => s && s !== "Canada").join(", ") };
}

/**
 * Everything the analytics page shows, in one round trip, for a time range:
 * totals (with the same-length period before, for comparison), activity per
 * bucket, top cities, and how buyers use the share links: visits per link,
 * where they came from, devices, tabs, when they look and how many become
 * leads. Dates are ISO strings (no superjson).
 */
export async function dashboardSummary(
  userId: string,
  range: ActivityRange = DEFAULT_ACTIVITY_RANGE,
  now = new Date(),
) {
  const { unit, since, previousSince } = rangeWindow(range, now);
  const window = { gte: previousSince, lte: now };

  const [reports, leads, shares, allTime, visits, chats, linkReports, allTimeVisits] =
    await Promise.all([
      db.report.findMany({
        where: { userId, createdAt: window },
        select: {
          createdAt: true,
          property: { select: { city: true } },
          share: { select: { token: true } },
        },
        take: 10_000,
      }),
      db.reportLead.findMany({
        where: { report: { userId }, createdAt: window },
        select: { createdAt: true, reportId: true, verifiedAt: true, status: true },
        take: 10_000,
      }),
      db.reportShare.findMany({
        where: { report: { userId }, createdAt: window },
        select: { createdAt: true },
        take: 10_000,
      }),
      db.report.count({ where: { userId } }),
      db.shareVisit.findMany({
        where: { report: { userId }, createdAt: window },
        select: {
          createdAt: true,
          reportId: true,
          visitorId: true,
          source: true,
          device: true,
          tabs: true,
          seconds: true,
          listingClicks: true,
          contactClicks: true,
        },
        take: 50_000,
      }),
      db.chatMessageUsage.findMany({
        where: { userId, createdAt: window },
        select: { createdAt: true },
        take: 50_000,
      }),
      // Every live link, and any report visited in this range (its link may
      // since have been turned off).
      db.report.findMany({
        where: {
          userId,
          OR: [{ share: { isNot: null } }, { visits: { some: { createdAt: { gte: since } } } }],
        },
        select: {
          id: true,
          name: true,
          inputAddress: true,
          property: { select: { formattedAddress: true } },
          share: { select: { createdAt: true } },
        },
        take: 500,
      }),
      db.shareVisit.groupBy({
        by: ["reportId"],
        where: { report: { userId } },
        _count: { _all: true },
        _max: { createdAt: true },
      }),
    ]);

  const inRange = <T extends { createdAt: Date }>(rows: T[]) => rows.filter((r) => r.createdAt >= since);
  const before = <T extends { createdAt: Date }>(rows: T[]) => rows.filter((r) => r.createdAt < since);
  const current = {
    reports: inRange(reports),
    leads: inRange(leads),
    shares: inRange(shares),
    visits: inRange(visits),
    chats: inRange(chats),
  };
  const previousVisits = before(visits);

  const reportBuckets = bucketDates(current.reports.map((r) => r.createdAt), range, now);
  const leadBuckets = bucketDates(current.leads.map((l) => l.createdAt), range, now);
  const visitBuckets = bucketDates(current.visits.map((v) => v.createdAt), range, now);
  const chatBuckets = bucketDates(current.chats.map((c) => c.createdAt), range, now);

  const cityCounts = new Map<string, number>();
  for (const r of current.reports) {
    const city = r.property?.city;
    if (city) cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
  }

  // Visitors who came back: more than one visit in this range.
  const visitsPerVisitor = new Map<string, number>();
  for (const v of current.visits) {
    visitsPerVisitor.set(v.visitorId, (visitsPerVisitor.get(v.visitorId) ?? 0) + 1);
  }
  const visitors = visitsPerVisitor.size;
  const returning = [...visitsPerVisitor.values()].filter((n) => n > 1).length;
  const engaged = current.visits.filter((v) => v.seconds >= ENGAGED_SECONDS).length;

  // When buyers look: visits by weekday and hour, Toronto time.
  const heat = WEEKDAYS.map(() => Array.from({ length: 24 }, () => 0));
  for (const v of current.visits) {
    const { day, hour } = weekdayHour(v.createdAt);
    if (day >= 0) heat[day][hour]++;
  }

  // Per link.
  const lifetime = new Map(allTimeVisits.map((g) => [g.reportId, g]));
  const byReport = new Map<string, typeof current.visits>();
  for (const v of current.visits) {
    const list = byReport.get(v.reportId);
    if (list) list.push(v);
    else byReport.set(v.reportId, [v]);
  }
  const leadsByReport = new Map<string, number>();
  for (const l of current.leads) leadsByReport.set(l.reportId, (leadsByReport.get(l.reportId) ?? 0) + 1);
  const links = linkReports
    .map((r) => {
      const list = byReport.get(r.id) ?? [];
      const { street, place } = splitAddress(r.property?.formattedAddress ?? r.inputAddress);
      const life = lifetime.get(r.id);
      return {
        reportId: r.id,
        title: r.name?.trim() || street,
        place,
        /** The link is still on (else only its past visits show). */
        live: r.share != null,
        sharedAt: r.share?.createdAt.toISOString() ?? null,
        visits: list.length,
        visitors: unique(list.map((v) => v.visitorId)),
        avgSeconds: average(list.map((v) => v.seconds)),
        taps: list.reduce((n, v) => n + v.listingClicks + v.contactClicks, 0),
        leads: leadsByReport.get(r.id) ?? 0,
        allTimeVisits: life?._count._all ?? 0,
        lastVisit: life?._max.createdAt?.toISOString() ?? null,
      };
    })
    .sort(
      (a, b) =>
        b.visits - a.visits ||
        (b.lastVisit ?? "").localeCompare(a.lastVisit ?? "") ||
        (b.sharedAt ?? "").localeCompare(a.sharedAt ?? ""),
    )
    .slice(0, 50);

  return {
    range,
    unit,
    /** Reports ever made: the analytics page shows an empty state until there's one. */
    allTimeReports: allTime,
    totals: {
      reports: current.reports.length,
      leads: current.leads.length,
      shares: current.shares.length,
      /** Of this range's reports, how many have a share link. */
      sharedReports: current.reports.filter((r) => r.share != null).length,
      cities: cityCounts.size,
      visits: current.visits.length,
      visitors,
      returning,
      /** Visits of ENGAGED_SECONDS or more. */
      engaged,
      /** Mean time on screen per visit, in seconds. */
      avgSeconds: average(current.visits.map((v) => v.seconds)),
      listingClicks: current.visits.reduce((n, v) => n + v.listingClicks, 0),
      contactClicks: current.visits.reduce((n, v) => n + v.contactClicks, 0),
      /** Links opened at least once in this range. */
      linksVisited: byReport.size,
      liveLinks: linkReports.filter((r) => r.share != null).length,
      chats: current.chats.length,
    },
    previous: {
      reports: before(reports).length,
      leads: before(leads).length,
      shares: before(shares).length,
      visits: previousVisits.length,
      visitors: unique(previousVisits.map((v) => v.visitorId)),
      avgSeconds: average(previousVisits.map((v) => v.seconds)),
      taps: previousVisits.reduce((n, v) => n + v.listingClicks + v.contactClicks, 0),
      chats: before(chats).length,
    },
    series: reportBuckets.map((b, i) => ({
      start: b.start,
      reports: b.count,
      leads: leadBuckets[i].count,
      visits: visitBuckets[i].count,
      chats: chatBuckets[i].count,
    })),
    cities: [...cityCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([city, count]) => ({ city, count })),
    links,
    sources: tally(
      VISIT_SOURCES.map((s) => s.id),
      current.visits.map((v) => v.source),
    ).sort((a, b) => b.count - a.count),
    devices: tally(
      VISIT_DEVICES.map((d) => d.id),
      current.visits.map((v) => v.device),
    ),
    /** How many visits opened each tab. */
    tabs: tally(
      SHAREABLE_TABS.map((t) => t.id),
      current.visits.flatMap((v) => v.tabs),
    ).sort((a, b) => b.count - a.count),
    /** Visits per weekday (Monday first) and hour, Toronto time. */
    heat,
    funnel: {
      visits: current.visits.length,
      visitors,
      engaged,
      leads: current.leads.length,
      verified: current.leads.filter((l) => l.verifiedAt != null).length,
      contacted: current.leads.filter((l) => l.status === "contacted").length,
    },
  };
}

export type DashboardSummary = Awaited<ReturnType<typeof dashboardSummary>>;
