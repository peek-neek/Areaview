// Today's Bank of Canada rates for code that runs outside Next's cache: the
// chat (a Trigger.dev task) and the MCP route. Shared by Next.js and
// Trigger.dev tasks (no "server-only" import). Kept in memory for an hour.
import { BOC_SERIES, type BocRates, parseBocRates, type ValetResponse } from "../lib/boc-rates";

const URL = `https://www.bankofcanada.ca/valet/observations/${Object.values(BOC_SERIES).join(",")}/json?recent_months=24`;
const TTL = 60 * 60 * 1000;

let memo: { at: number; rates: BocRates } | null = null;

/** Latest rates (last change within two years), or null if unreachable. */
export async function latestBocRates(): Promise<BocRates | null> {
  if (memo && Date.now() - memo.at < TTL) return memo.rates;
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rates = parseBocRates((await res.json()) as ValetResponse);
    if (!rates) throw new Error("a series came back empty");
    memo = { at: Date.now(), rates };
    return rates;
  } catch (err) {
    console.error("[boc-latest]", err);
    return memo?.rates ?? null;
  }
}
