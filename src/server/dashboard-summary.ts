import {
  type ActivityRange,
  bucketDates,
  DEFAULT_ACTIVITY_RANGE,
  rangeWindow,
} from "@/lib/activity-range";
import { db } from "@/server/db";

/**
 * Everything the analytics page shows, in one round trip, for a time range:
 * totals (with the same-length period before, for comparison), activity per
 * bucket and top cities. Dates are ISO strings (no superjson).
 */
export async function dashboardSummary(
  userId: string,
  range: ActivityRange = DEFAULT_ACTIVITY_RANGE,
  now = new Date(),
) {
  const { unit, since, previousSince } = rangeWindow(range, now);
  const window = { gte: previousSince, lte: now };

  const [reports, leads, shares, allTime] = await Promise.all([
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
    /** Reports ever made: the analytics page shows an empty state until there's one. */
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
  };
}

export type DashboardSummary = Awaited<ReturnType<typeof dashboardSummary>>;
