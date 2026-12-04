import {
  type ActivityRange,
  bucketDates,
  DEFAULT_ACTIVITY_RANGE,
  rangeWindow,
} from "@/lib/activity-range";
import { db } from "@/server/db";

/**
 * Everything the dashboard home shows, in one round trip, for a time range:
 * totals (with the same-length period before, for comparison), activity per
 * bucket, top cities, and the latest reports (always the latest, whatever the
 * range). Dates are ISO strings (no superjson).
 */
export async function dashboardSummary(
  userId: string,
  range: ActivityRange = DEFAULT_ACTIVITY_RANGE,
  now = new Date(),
) {
  const { unit, since, previousSince } = rangeWindow(range, now);
  const window = { gte: previousSince, lte: now };

  const [reports, leads, shares, recent, allTime] = await Promise.all([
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
      select: { createdAt: true },
      take: 10_000,
    }),
    db.reportShare.findMany({
      where: { report: { userId }, createdAt: window },
      select: { createdAt: true },
      take: 10_000,
    }),
    db.report.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        name: true,
        inputAddress: true,
        mode: true,
        createdAt: true,
        property: { select: { city: true, formattedAddress: true } },
        share: { select: { access: true } },
        _count: { select: { leads: true } },
      },
    }),
    db.report.count({ where: { userId } }),
  ]);

  const inRange = <T extends { createdAt: Date }>(rows: T[]) => rows.filter((r) => r.createdAt >= since);
  const before = <T extends { createdAt: Date }>(rows: T[]) => rows.filter((r) => r.createdAt < since);
  const current = { reports: inRange(reports), leads: inRange(leads), shares: inRange(shares) };

  const reportBuckets = bucketDates(current.reports.map((r) => r.createdAt), range, now);
  const leadBuckets = bucketDates(current.leads.map((l) => l.createdAt), range, now);

  const cityCounts = new Map<string, number>();
  for (const r of current.reports) {
    const city = r.property?.city;
    if (city) cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
  }

  return {
    range,
    unit,
    /** Reports ever made: the dashboard hides analytics until there's one. */
    allTimeReports: allTime,
    totals: {
      reports: current.reports.length,
      leads: current.leads.length,
      shares: current.shares.length,
      /** Of this range's reports, how many have a share link. */
      sharedReports: current.reports.filter((r) => r.share != null).length,
      cities: cityCounts.size,
    },
    previous: {
      reports: before(reports).length,
      leads: before(leads).length,
      shares: before(shares).length,
    },
    series: reportBuckets.map((b, i) => ({
      start: b.start,
      reports: b.count,
      leads: leadBuckets[i].count,
    })),
    cities: [...cityCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([city, count]) => ({ city, count })),
    recent: recent.map((r) => ({
      id: r.id,
      title: r.name ?? r.property?.formattedAddress ?? r.inputAddress,
      city: r.property?.city ?? null,
      mode: r.mode,
      createdAt: r.createdAt.toISOString(),
      leads: r._count.leads,
      shared: r.share != null,
    })),
  };
}

export type DashboardSummary = Awaited<ReturnType<typeof dashboardSummary>>;
