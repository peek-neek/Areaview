import { db } from "@/server/db";
import { bucketByWeek, DAY, SUMMARY_WEEKS, weekStart } from "@/lib/week-buckets";

/**
 * Everything the dashboard home shows, in one round trip: totals, an
 * eight-week series of reports and buyer leads, top cities and the
 * latest reports. Dates are ISO strings (no superjson).
 */
export async function dashboardSummary(userId: string, now = new Date()) {
  const since = new Date(weekStart(now).getTime() - (SUMMARY_WEEKS - 1) * 7 * DAY);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY);

  const [reports, recentLeads, leadTotal, shares] = await Promise.all([
    db.report.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 500,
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
    db.reportLead.findMany({
      where: { report: { userId }, createdAt: { gte: since < thirtyDaysAgo ? since : thirtyDaysAgo } },
      select: { createdAt: true },
    }),
    db.reportLead.count({ where: { report: { userId } } }),
    db.reportShare.count({ where: { report: { userId } } }),
  ]);

  const reportWeeks = bucketByWeek(reports.map((r) => r.createdAt), now);
  const leadWeeks = bucketByWeek(recentLeads.map((l) => l.createdAt), now);

  const cityCounts = new Map<string, number>();
  for (const r of reports) {
    const city = r.property?.city;
    if (city) cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
  }

  return {
    totals: {
      reports: reports.length,
      reportsThisMonth: reports.filter((r) => r.createdAt >= monthStart).length,
      leads: leadTotal,
      leads30d: recentLeads.filter((l) => l.createdAt >= thirtyDaysAgo).length,
      shares,
    },
    weekly: reportWeeks.map((w, i) => ({
      weekStart: w.weekStart,
      reports: w.count,
      leads: leadWeeks[i].count,
    })),
    cities: [...cityCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([city, count]) => ({ city, count })),
    recent: reports.slice(0, 6).map((r) => ({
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
