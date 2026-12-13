// New-home prices (Statistics Canada's New Housing Price Index, table
// 18-10-0205-01) and housing starts (CMHC, via Statistics Canada table
// 34-10-0154-01), by metro area. Both are monthly and free through
// Statistics Canada's Web Data Service. This file holds the area list, the
// parsing and the summaries, apart from the fetch, so it can be tested and
// used on the client.

import type { Province } from "./finance/provinces";

export const NHPI_PID = 18100205;
export const STARTS_PID = 34100154;
export const NHPI_SOURCE_URL = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810020501";
export const STARTS_SOURCE_URL = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410015401";

/** Months of history kept: five years and one month, for a year-on-year at each end. */
export const NHPI_MONTHS = 61;
export const STARTS_MONTHS = 25;

/** The three housing estimates in the starts table (dimension 2). */
export const STARTS_ESTIMATES = { starts: 1, underConstruction: 2, completions: 3 } as const;

export type MarketArea = {
  slug: string;
  name: string;
  province: Province;
  /** Statistics Canada metro codes (CMAUID, or CMAPUID for a provincial part) that map here. */
  codes: string[];
  /** Geography member in the price index table, or null when it isn't covered. */
  nhpi: number | null;
  /** When the price index covers a wider area than the name, e.g. three NB cities together. */
  nhpiNote?: string;
  /** Geography member in the starts table, or null. */
  starts: number | null;
};

const NB_NHPI = "Saint John, Fredericton and Moncton together";

// Every metro in either table (member ids from the tables' metadata). The
// two parts of Ottawa-Gatineau are listed as Ottawa and Gatineau.
export const MARKET_AREAS: MarketArea[] = [
  { slug: "abbotsford-mission", name: "Abbotsford-Mission", province: "BC", codes: ["932"], nhpi: null, starts: 30 },
  { slug: "barrie", name: "Barrie", province: "ON", codes: ["568"], nhpi: null, starts: 32 },
  { slug: "brantford", name: "Brantford", province: "ON", codes: ["543"], nhpi: null, starts: 33 },
  { slug: "calgary", name: "Calgary", province: "AB", codes: ["825"], nhpi: 35, starts: 2 },
  { slug: "charlottetown", name: "Charlottetown", province: "PE", codes: ["105"], nhpi: 6, starts: null },
  { slug: "edmonton", name: "Edmonton", province: "AB", codes: ["835"], nhpi: 36, starts: 4 },
  { slug: "fredericton", name: "Fredericton", province: "NB", codes: ["320"], nhpi: 10, nhpiNote: NB_NHPI, starts: null },
  { slug: "gatineau", name: "Gatineau", province: "QC", codes: ["24505"], nhpi: 16, starts: 13 },
  { slug: "greater-sudbury", name: "Greater Sudbury", province: "ON", codes: ["580"], nhpi: 27, starts: 21 },
  { slug: "guelph", name: "Guelph", province: "ON", codes: ["550"], nhpi: 24, starts: 34 },
  { slug: "halifax", name: "Halifax", province: "NS", codes: ["205"], nhpi: 8, starts: 5 },
  { slug: "hamilton", name: "Hamilton", province: "ON", codes: ["537"], nhpi: 21, starts: 6 },
  { slug: "kelowna", name: "Kelowna", province: "BC", codes: ["915"], nhpi: 38, starts: 35 },
  { slug: "kingston", name: "Kingston", province: "ON", codes: ["521"], nhpi: null, starts: 31 },
  { slug: "kitchener-cambridge-waterloo", name: "Kitchener-Cambridge-Waterloo", province: "ON", codes: ["541"], nhpi: 23, starts: 7 },
  { slug: "london", name: "London", province: "ON", codes: ["555"], nhpi: 25, starts: 8 },
  { slug: "moncton", name: "Moncton", province: "NB", codes: ["305"], nhpi: 10, nhpiNote: NB_NHPI, starts: 36 },
  { slug: "montreal", name: "Montréal", province: "QC", codes: ["462"], nhpi: 15, starts: 29 },
  { slug: "oshawa", name: "Oshawa", province: "ON", codes: ["532"], nhpi: 19, starts: 10 },
  { slug: "ottawa", name: "Ottawa", province: "ON", codes: ["35505", "505"], nhpi: 18, starts: 12 },
  { slug: "peterborough", name: "Peterborough", province: "ON", codes: ["529"], nhpi: null, starts: 37 },
  { slug: "quebec-city", name: "Québec City", province: "QC", codes: ["421"], nhpi: 12, starts: 14 },
  { slug: "regina", name: "Regina", province: "SK", codes: ["705"], nhpi: 32, starts: 15 },
  { slug: "saguenay", name: "Saguenay", province: "QC", codes: ["408"], nhpi: null, starts: 3 },
  { slug: "saint-john", name: "Saint John", province: "NB", codes: ["310"], nhpi: 10, nhpiNote: NB_NHPI, starts: 17 },
  { slug: "saskatoon", name: "Saskatoon", province: "SK", codes: ["725"], nhpi: 33, starts: 19 },
  { slug: "sherbrooke", name: "Sherbrooke", province: "QC", codes: ["433"], nhpi: 13, starts: 20 },
  { slug: "st-catharines-niagara", name: "St. Catharines-Niagara", province: "ON", codes: ["539"], nhpi: 22, starts: 16 },
  { slug: "st-johns", name: "St. John's", province: "NL", codes: ["001", "1"], nhpi: 4, starts: 18 },
  { slug: "thunder-bay", name: "Thunder Bay", province: "ON", codes: ["595"], nhpi: null, starts: 22 },
  { slug: "toronto", name: "Toronto", province: "ON", codes: ["535"], nhpi: 20, starts: 23 },
  { slug: "trois-rivieres", name: "Trois-Rivières", province: "QC", codes: ["442"], nhpi: 14, starts: 24 },
  { slug: "vancouver", name: "Vancouver", province: "BC", codes: ["933"], nhpi: 39, starts: 25 },
  { slug: "victoria", name: "Victoria", province: "BC", codes: ["935"], nhpi: 40, starts: 26 },
  { slug: "windsor", name: "Windsor", province: "ON", codes: ["559"], nhpi: 26, starts: 27 },
  { slug: "winnipeg", name: "Winnipeg", province: "MB", codes: ["602"], nhpi: 30, starts: 28 },
];

/** Price index members for Canada and each province (no territories in the table). */
export const NHPI_CANADA = 1;
export const NHPI_PROVINCES: Partial<Record<Province, number>> = {
  NL: 3, PE: 5, NS: 7, NB: 9, QC: 11, ON: 17, MB: 29, SK: 31, AB: 34, BC: 37,
};

export const marketAreaBySlug = (slug: string) => MARKET_AREAS.find((a) => a.slug === slug);

/** The metro for a home: its province's part of a two-province area first, then its metro. */
export function marketAreaFor(place: { cmaUid?: string | null; cmaPuid?: string | null } | null | undefined) {
  if (!place) return null;
  for (const code of [place.cmaPuid, place.cmaUid]) {
    if (!code) continue;
    const hit = MARKET_AREAS.find((a) => a.codes.includes(code));
    if (hit) return hit;
  }
  return null;
}

/** A month as "2026-10" and a value. */
export type Point = { month: string; value: number };

export type PriceTrend = {
  /** Where the index is from: the metro, the province or Canada. */
  scope: string;
  latest: Point;
  /** Percent change over 1 and 12 months (e.g. -1.6). */
  monthChange: number | null;
  yearChange: number | null;
  /** The highest point in the last five years, and how far below it the index is now. */
  peak: Point;
  fromPeak: number;
  /** Monthly, oldest first (Dec 2016 = 100). */
  series: Point[];
};

export type StartsSummary = {
  latestMonth: string;
  /** Homes started in the latest 12 months, and the 12 before. */
  last12: number;
  prior12: number | null;
  /** Percent change, last 12 months vs the 12 before. */
  change: number | null;
  underConstruction: number | null;
  completions12: number | null;
  /** Starts per month, oldest first. */
  series: Point[];
};

/** One series from the Web Data Service, as {month, value}, oldest first. */
type WdsPoint = { refPer: string; value: number | null };
export type WdsSeries = { status: string; object?: { coordinate: string; vectorDataPoint: WdsPoint[] } };

export function pointsOf(res: WdsSeries | undefined): Point[] {
  if (!res || res.status !== "SUCCESS" || !res.object) return [];
  return res.object.vectorDataPoint
    .filter((p) => p.value != null && Number.isFinite(p.value))
    .map((p) => ({ month: p.refPer.slice(0, 7), value: p.value as number }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

const pctChange = (now: number, before: number | undefined) =>
  before == null || before === 0 ? null : Math.round(((now - before) / before) * 1000) / 10;

/** The month n months before "2026-10". */
export function monthsBefore(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 - n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function priceTrend(series: Point[], scope: string): PriceTrend | null {
  const latest = series.at(-1);
  if (!latest) return null;
  const at = (month: string) => series.find((p) => p.month === month)?.value;
  const peak = series.reduce((a, b) => (b.value > a.value ? b : a));
  return {
    scope,
    latest,
    monthChange: pctChange(latest.value, at(monthsBefore(latest.month, 1))),
    yearChange: pctChange(latest.value, at(monthsBefore(latest.month, 12))),
    peak,
    fromPeak: pctChange(latest.value, peak.value) ?? 0,
    series,
  };
}

const sumMonths = (series: Point[], from: string, to: string) => {
  const inRange = series.filter((p) => p.month > from && p.month <= to);
  return { total: inRange.reduce((s, p) => s + p.value, 0), months: inRange.length };
};

export function startsSummary(
  starts: Point[],
  underConstruction: Point[],
  completions: Point[],
): StartsSummary | null {
  const latest = starts.at(-1);
  if (!latest) return null;
  const yearAgo = monthsBefore(latest.month, 12);
  const twoYearsAgo = monthsBefore(latest.month, 24);
  const last = sumMonths(starts, yearAgo, latest.month);
  if (last.months < 12) return null;
  const prior = sumMonths(starts, twoYearsAgo, yearAgo);
  const done = sumMonths(completions, yearAgo, latest.month);
  return {
    latestMonth: latest.month,
    last12: last.total,
    prior12: prior.months === 12 ? prior.total : null,
    change: prior.months === 12 ? pctChange(last.total, prior.total) : null,
    underConstruction: underConstruction.at(-1)?.value ?? null,
    completions12: done.months === 12 ? done.total : null,
    series: starts.slice(-24),
  };
}

/** "October 2026" from "2026-10". */
export function formatMonth(month: string, opts: { short?: boolean } = {}) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-CA", {
    month: opts.short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "+1.2%" / "−3.4%" / "0.0%". */
export function formatChange(pct: number, digits = 1) {
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(digits)}%`;
}

/** What a year's change in new-home prices means for a buyer, in one line. */
export function priceRead(yearChange: number | null) {
  if (yearChange == null) return null;
  if (yearChange <= -2) return { tone: "down" as const, text: "Builders are cutting prices: there may be room to negotiate on a new build." };
  if (yearChange < -0.5) return { tone: "down" as const, text: "New-home prices are easing a little." };
  if (yearChange <= 0.5) return { tone: "flat" as const, text: "New-home prices are holding steady." };
  if (yearChange < 3) return { tone: "up" as const, text: "New-home prices are edging up." };
  return { tone: "up" as const, text: "New-home prices are rising: builders have pricing power." };
}

/** What a year's change in starts means for supply, in one line. */
export function startsRead(change: number | null) {
  if (change == null) return null;
  if (change <= -15) return { tone: "down" as const, text: "Builders are starting far fewer homes than a year earlier, so less new supply is on the way." };
  if (change < -3) return { tone: "down" as const, text: "Fewer homes are being started than a year earlier." };
  if (change <= 3) return { tone: "flat" as const, text: "Builders are starting about as many homes as a year earlier." };
  if (change < 15) return { tone: "up" as const, text: "More homes are being started than a year earlier." };
  return { tone: "up" as const, text: "A building boom: far more homes started than a year earlier, so more supply is on the way." };
}
