import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  BOC_HISTORY_START,
  BOC_SERIES,
  type BocHistoryPoint,
  type BocRates,
  bocHistory,
  parseBocRates,
  type ValetResponse,
} from "@/lib/boc-rates";

const VALET = "https://www.bankofcanada.ca/valet/observations";

export type BocData = BocRates & { history: BocHistoryPoint[] };

async function fetchBocData(): Promise<BocData> {
  const url = `${VALET}/${Object.values(BOC_SERIES).join(",")}/json?start_date=${BOC_HISTORY_START}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Bank of Canada Valet: HTTP ${res.status}`);
  const json = (await res.json()) as ValetResponse;
  const rates = parseBocRates(json);
  if (!rates) throw new Error("Bank of Canada Valet: a series came back empty");
  return { ...rates, history: bocHistory(json) };
}

/**
 * Today's rates plus weekly history since mid-2019, or null when the Bank
 * of Canada can't be reached. Cached for hours (posted rates change weekly,
 * the policy rate eight times a year); a failure only for minutes, so the
 * next visit tries again.
 */
export async function getBocData(): Promise<BocData | null> {
  "use cache";
  cacheTag("boc-rates");
  try {
    const data = await fetchBocData();
    cacheLife("hours");
    return data;
  } catch (err) {
    console.error("[boc-rates]", err);
    cacheLife("minutes");
    return null;
  }
}

/** Today's rates only, for calculators and the chat. */
export async function getBocRates(): Promise<BocRates | null> {
  const data = await getBocData();
  if (!data) return null;
  return { rates: data.rates, asOf: data.asOf };
}
