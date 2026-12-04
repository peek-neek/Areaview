// Weekly buckets for the dashboard chart (UTC, weeks start on Monday).

/** Weeks of activity on the dashboard's chart. */
export const SUMMARY_WEEKS = 8;
export const DAY = 86_400_000;

/** Monday 00:00 UTC of the week holding `date`. */
export function weekStart(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY);
}

/** Counts dates into `weeks` Monday-start buckets ending with this week. */
export function bucketByWeek(dates: Date[], now: Date, weeks = SUMMARY_WEEKS) {
  const first = weekStart(now).getTime() - (weeks - 1) * 7 * DAY;
  const counts = Array.from({ length: weeks }, () => 0);
  for (const d of dates) {
    const i = Math.floor((d.getTime() - first) / (7 * DAY));
    if (i >= 0 && i < weeks) counts[i]++;
  }
  return counts.map((count, i) => ({ weekStart: new Date(first + i * 7 * DAY).toISOString(), count }));
}
