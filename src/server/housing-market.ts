import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { PROVINCE_NAMES, type Province } from "@/lib/finance/provinces";
import {
  MARKET_AREAS,
  type MarketArea,
  NHPI_CANADA,
  NHPI_MONTHS,
  NHPI_PID,
  NHPI_PROVINCES,
  type Point,
  type PriceTrend,
  pointsOf,
  priceTrend,
  STARTS_ESTIMATES,
  STARTS_MONTHS,
  STARTS_PID,
  type StartsSummary,
  startsSummary,
  type WdsSeries,
} from "@/lib/housing-market";

const WDS = "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods";

type StartsSeries = { starts: Point[]; underConstruction: Point[]; completions: Point[] };
type HousingMarketData = {
  nhpi: Record<number, Point[]>;
  starts: Record<number, StartsSeries>;
};

async function wds(requests: { productId: number; coordinate: string; latestN: number }[]) {
  const res = await fetch(WDS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requests),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Statistics Canada WDS: HTTP ${res.status}`);
  return (await res.json()) as WdsSeries[];
}

const unique = (ns: (number | null | undefined)[]) =>
  [...new Set(ns.filter((n): n is number => n != null))];

async function fetchHousingMarket(): Promise<HousingMarketData> {
  const nhpiMembers = unique([
    NHPI_CANADA,
    ...Object.values(NHPI_PROVINCES),
    ...MARKET_AREAS.map((a) => a.nhpi),
  ]);
  const startsMembers = unique(MARKET_AREAS.map((a) => a.starts));
  const estimates = Object.values(STARTS_ESTIMATES);

  const [nhpiRes, startsRes] = await Promise.all([
    // Total (house and land) index for each geography.
    wds(nhpiMembers.map((g) => ({ productId: NHPI_PID, coordinate: `${g}.1.0.0.0.0.0.0.0.0`, latestN: NHPI_MONTHS }))),
    // Starts, under construction and completions, all unit types.
    wds(
      startsMembers.flatMap((g) =>
        estimates.map((e) => ({ productId: STARTS_PID, coordinate: `${g}.${e}.1.0.0.0.0.0.0.0`, latestN: STARTS_MONTHS })),
      ),
    ),
  ]);

  // Results don't come back in the order asked: match them by coordinate.
  const byCoordinate = (results: WdsSeries[]) =>
    new Map(results.flatMap((r) => (r.object ? [[r.object.coordinate, r] as const] : [])));
  const nhpiBy = byCoordinate(nhpiRes);
  const startsBy = byCoordinate(startsRes);

  const nhpi: HousingMarketData["nhpi"] = {};
  for (const g of nhpiMembers) nhpi[g] = pointsOf(nhpiBy.get(`${g}.1.0.0.0.0.0.0.0.0`));
  if (!nhpi[NHPI_CANADA]?.length) throw new Error("Statistics Canada WDS: no price index for Canada");

  const starts: HousingMarketData["starts"] = {};
  for (const g of startsMembers) {
    const at = (e: number) => pointsOf(startsBy.get(`${g}.${e}.1.0.0.0.0.0.0.0`));
    starts[g] = {
      starts: at(STARTS_ESTIMATES.starts),
      underConstruction: at(STARTS_ESTIMATES.underConstruction),
      completions: at(STARTS_ESTIMATES.completions),
    };
  }
  return { nhpi, starts };
}

/**
 * Every area's new-home price index and housing starts, or null when
 * Statistics Canada can't be reached. Both tables are monthly, so this keeps
 * for days; a failure only for minutes.
 */
async function getHousingMarketData(): Promise<HousingMarketData | null> {
  "use cache";
  cacheTag("housing-market");
  try {
    const data = await fetchHousingMarket();
    cacheLife("days");
    return data;
  } catch (err) {
    console.error("[housing-market]", err);
    cacheLife("minutes");
    return null;
  }
}

export type AreaMarket = {
  area: Pick<MarketArea, "slug" | "name" | "province" | "nhpiNote"> | null;
  /** The metro's price index, else its province's. */
  prices: PriceTrend | null;
  /** Canada's, for comparison. */
  canada: PriceTrend | null;
  starts: StartsSummary | null;
};

function summarize(data: HousingMarketData, area: MarketArea | null, province: Province | null): AreaMarket {
  const provinceMember = province ? NHPI_PROVINCES[province] : undefined;
  const prices =
    area?.nhpi != null
      ? priceTrend(data.nhpi[area.nhpi] ?? [], area.nhpiNote ?? area.name)
      : provinceMember != null && province
        ? priceTrend(data.nhpi[provinceMember] ?? [], PROVINCE_NAMES[province])
        : null;
  const s = area?.starts != null ? data.starts[area.starts] : undefined;
  return {
    area: area ? { slug: area.slug, name: area.name, province: area.province, nhpiNote: area.nhpiNote } : null,
    prices,
    canada: priceTrend(data.nhpi[NHPI_CANADA] ?? [], "Canada"),
    starts: s ? startsSummary(s.starts, s.underConstruction, s.completions) : null,
  };
}

/** The market for one metro (or, without one, the province). Null when unreachable or nothing applies. */
export async function getAreaMarket(area: MarketArea | null, province: Province | null): Promise<AreaMarket | null> {
  const data = await getHousingMarketData();
  if (!data) return null;
  const market = summarize(data, area, province);
  // With no area or province asked for, Canada's figures are the answer.
  if (!area && !province) return market.canada ? market : null;
  return market.prices || market.starts ? market : null;
}

/** Every metro, for the index page. */
export async function getAllAreaMarkets(): Promise<AreaMarket[] | null> {
  const data = await getHousingMarketData();
  if (!data) return null;
  return MARKET_AREAS.map((a) => summarize(data, a, a.province));
}
