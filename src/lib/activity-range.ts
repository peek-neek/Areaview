// Time ranges for the dashboard's analytics, and counting dates into a
// range's buckets: hours for a day, days for a week or month, weeks (from
// Monday) for three or six months, months for a year. Days, weeks and months
// start at midnight Toronto time (daylight saving included), so an evening
// report counts on the day it was made.

const HOUR = 3_600_000;

/** Where the agents are: day, week and month boundaries follow this zone. */
export const ACTIVITY_TIME_ZONE = "America/Toronto";

export const ACTIVITY_RANGES = {
  "24h": { label: "24h", long: "24 hours", unit: "hour", count: 24 },
  "7d": { label: "7d", long: "7 days", unit: "day", count: 7 },
  "30d": { label: "30d", long: "30 days", unit: "day", count: 30 },
  "3m": { label: "3m", long: "3 months", unit: "week", count: 13 },
  "6m": { label: "6m", long: "6 months", unit: "week", count: 26 },
  "1y": { label: "1y", long: "year", unit: "month", count: 12 },
} as const;

export type ActivityRange = keyof typeof ACTIVITY_RANGES;
export type BucketUnit = (typeof ACTIVITY_RANGES)[ActivityRange]["unit"];
export const ACTIVITY_RANGE_IDS = Object.keys(ACTIVITY_RANGES) as [ActivityRange, ...ActivityRange[]];
export const DEFAULT_ACTIVITY_RANGE: ActivityRange = "30d";

const formatters = new Map<string, Intl.DateTimeFormat>();
/** The wall-clock date and time of `date` in `timeZone`. */
function wallClock(date: Date, timeZone: string) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, f);
  }
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month - 1, d: p.day, h: p.hour, min: p.minute, s: p.second };
}

/** How far `timeZone` is ahead of UTC at `date`, in ms. */
function offsetAt(date: Date, timeZone: string) {
  const w = wallClock(date, timeZone);
  return Date.UTC(w.y, w.m, w.d, w.h, w.min, w.s) - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant a wall-clock time happens in `timeZone` (overflowing days or months roll over). */
function zoned(y: number, m: number, d: number, timeZone: string): Date {
  const guess = Date.UTC(y, m, d);
  const first = guess - offsetAt(new Date(guess), timeZone);
  // Again at the result, in case daylight saving changed in between.
  return new Date(guess - offsetAt(new Date(first), timeZone));
}

/** Start of the bucket holding `date`. */
function bucketStart(date: Date, unit: BucketUnit, timeZone: string): Date {
  // Toronto is a whole number of hours from UTC, so hours line up either way.
  if (unit === "hour") return new Date(Math.floor(date.getTime() / HOUR) * HOUR);
  const { y, m, d } = wallClock(date, timeZone);
  if (unit === "day") return zoned(y, m, d, timeZone);
  if (unit === "month") return zoned(y, m, 1, timeZone);
  const weekday = new Date(Date.UTC(y, m, d)).getUTCDay(); // 0 = Sunday
  return zoned(y, m, d - ((weekday + 6) % 7), timeZone);
}

/** The bucket `steps` buckets after `start` (negative goes back). */
function shift(start: Date, unit: BucketUnit, steps: number, timeZone: string): Date {
  if (unit === "hour") return new Date(start.getTime() + steps * HOUR);
  const { y, m, d } = wallClock(start, timeZone);
  if (unit === "day") return zoned(y, m, d + steps, timeZone);
  if (unit === "week") return zoned(y, m, d + steps * 7, timeZone);
  return zoned(y, m + steps, 1, timeZone);
}

/**
 * The range's bucket starts, oldest first, ending with the bucket holding
 * `now`; and where the range (and the same-length period before it) begin.
 */
export function rangeWindow(range: ActivityRange, now: Date, timeZone = ACTIVITY_TIME_ZONE) {
  const { unit, count } = ACTIVITY_RANGES[range];
  const last = bucketStart(now, unit, timeZone);
  const starts = Array.from({ length: count }, (_, i) => shift(last, unit, i - (count - 1), timeZone));
  return { unit, starts, since: starts[0], previousSince: shift(starts[0], unit, -count, timeZone) };
}

/** Counts dates into the range's buckets; dates outside are dropped. */
export function bucketDates(dates: Date[], range: ActivityRange, now: Date, timeZone = ACTIVITY_TIME_ZONE) {
  const { unit, starts } = rangeWindow(range, now, timeZone);
  const index = new Map(starts.map((s, i) => [s.getTime(), i]));
  const counts = starts.map(() => 0);
  for (const d of dates) {
    const i = index.get(bucketStart(d, unit, timeZone).getTime());
    if (i != null && d <= now) counts[i]++;
  }
  return starts.map((s, i) => ({ start: s.toISOString(), count: counts[i] }));
}
