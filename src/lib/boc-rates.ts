// Bank of Canada rates, read from its free Valet API (no key). The parsing
// lives here, apart from the fetch, so it can be tested and used on the
// client. Rates are percents as published (2.75 means 2.75%).

export const BOC_SERIES = {
  policy: "V39079",
  prime: "V80691311",
  fixed1: "V80691333",
  fixed3: "V80691334",
  fixed5: "V80691335",
  bond5: "BD.CDN.5YR.DQ.YLD",
} as const;
export type BocRateId = keyof typeof BOC_SERIES;

export const BOC_RATE_LABELS: Record<BocRateId, { label: string; short: string; note: string }> = {
  policy: {
    label: "Bank of Canada policy rate",
    short: "Policy rate",
    note: "The overnight rate target. Banks move prime when it changes.",
  },
  prime: {
    label: "Prime rate",
    short: "Prime",
    note: "Variable mortgages and HELOCs are priced off prime.",
  },
  fixed1: {
    label: "Posted 1-year fixed",
    short: "1-yr fixed",
    note: "The big banks' posted rate. Most borrowers get less.",
  },
  fixed3: {
    label: "Posted 3-year fixed",
    short: "3-yr fixed",
    note: "The big banks' posted rate. Most borrowers get less.",
  },
  fixed5: {
    label: "Posted 5-year fixed",
    short: "5-yr fixed",
    note: "The big banks' posted rate, also used for penalties. Most borrowers get less.",
  },
  bond5: {
    label: "5-year Government of Canada bond yield",
    short: "5-yr bond",
    note: "Fixed mortgage rates tend to follow this yield.",
  },
};

export const BOC_SOURCE_URL = "https://www.bankofcanada.ca/rates/";
/** History on the rates page starts here (before the 2020 cuts). */
export const BOC_HISTORY_START = "2019-06-01";

export type BocRate = {
  /** Percent, e.g. 2.75. */
  value: number;
  /** ISO date of the observation. */
  date: string;
  /** The value before the latest change, and when it changed. */
  previous: number | null;
  changedOn: string | null;
  /**
   * Prime only: the Bank of Canada moved its rate after the latest weekly
   * prime figure, so this is that figure moved by the same step (the big
   * banks change prime the day the policy rate changes).
   */
  followsPolicy?: boolean;
};

export type BocRates = {
  rates: Record<BocRateId, BocRate>;
  /** The newest observation date across all series. */
  asOf: string;
};

export type BocHistoryPoint = {
  date: string;
  policy: number | null;
  prime: number | null;
  fixed5: number | null;
};

type ValetObservation = { d: string } & Record<string, { v: string } | string>;
export type ValetResponse = { observations?: ValetObservation[] };

const IDS = Object.keys(BOC_SERIES) as BocRateId[];

function valueOf(o: ValetObservation, series: string): number | null {
  const cell = o[series];
  if (!cell || typeof cell === "string") return null;
  const n = Number(cell.v);
  return Number.isFinite(n) && cell.v !== "" ? n : null;
}

/** Each series as [date, value] pairs, oldest first. */
function seriesOf(res: ValetResponse) {
  const obs = [...(res.observations ?? [])].sort((a, b) => a.d.localeCompare(b.d));
  const out = {} as Record<BocRateId, [string, number][]>;
  for (const id of IDS) {
    out[id] = [];
    for (const o of obs) {
      const v = valueOf(o, BOC_SERIES[id]);
      if (v != null) out[id].push([o.d, v]);
    }
  }
  return out;
}

/** The latest value of every series, with its last change. Null if any is missing. */
export function parseBocRates(res: ValetResponse): BocRates | null {
  const series = seriesOf(res);
  const rates = {} as Record<BocRateId, BocRate>;
  for (const id of IDS) {
    const points = series[id];
    const last = points.at(-1);
    if (!last) return null;
    let previous: number | null = null;
    let changedOn: string | null = null;
    // Policy, prime and posted rates move in steps: find the last step.
    // The bond yield moves daily, so its "previous" is the prior close.
    if (id === "bond5") {
      const prior = points.at(-2);
      if (prior) {
        previous = prior[1];
        changedOn = last[0];
      }
    } else {
      for (let i = points.length - 2; i >= 0; i--) {
        if (points[i][1] !== last[1]) {
          previous = points[i][1];
          changedOn = points[i + 1][0];
          break;
        }
      }
    }
    rates[id] = { value: last[1], date: last[0], previous, changedOn };
  }
  rates.prime = primeAfterPolicy(rates.prime, series.prime, series.policy);
  const asOf = IDS.map((id) => rates[id].date).sort().at(-1)!;
  return { rates, asOf };
}

/** The policy rate's steps: the effective date and the size of each. */
function stepsOf(points: [string, number][]) {
  const steps: { date: string; by: number }[] = [];
  for (let i = 1; i < points.length; i++) {
    const by = Math.round((points[i][1] - points[i - 1][1]) * 100) / 100;
    if (by !== 0) steps.push({ date: points[i][0], by });
  }
  return steps;
}

/**
 * Prime is published weekly, the policy rate daily, and the big banks move
 * prime the day the policy rate changes. So a policy step after the latest
 * prime figure is carried into prime at once, and a prime step is dated to
 * the policy step it followed, not to the next weekly figure.
 */
export function primeAfterPolicy(
  prime: BocRate,
  primePoints: [string, number][],
  policyPoints: [string, number][],
): BocRate {
  const steps = stepsOf(policyPoints);
  const pending = steps.filter((s) => s.date > prime.date);
  if (pending.length > 0) {
    const by = pending.reduce((sum, s) => sum + s.by, 0);
    const value = Math.round((prime.value + by) * 100) / 100;
    if (value !== prime.value) {
      const last = pending.at(-1)!;
      return {
        value,
        date: last.date,
        previous: prime.value,
        changedOn: last.date,
        followsPolicy: true,
      };
    }
  }
  if (prime.changedOn && prime.previous != null) {
    // The weekly figure before the one that showed the change.
    const i = primePoints.findIndex(([d]) => d === prime.changedOn);
    const before = i > 0 ? primePoints[i - 1][0] : null;
    const by = Math.round((prime.value - prime.previous) * 100) / 100;
    const step = steps.findLast(
      (s) =>
        s.by === by &&
        s.date <= prime.changedOn! &&
        (before === null || s.date > before),
    );
    if (step) return { ...prime, changedOn: step.date };
  }
  return prime;
}

/**
 * Weekly points for a chart: policy rate, prime and the posted 5-year, on
 * the posted rates' weekly dates (daily policy values carried forward).
 */
export function bocHistory(res: ValetResponse): BocHistoryPoint[] {
  const series = seriesOf(res);
  const policy = series.policy;
  let p = -1;
  return series.fixed5.map(([date, fixed5]) => {
    while (p + 1 < policy.length && policy[p + 1][0] <= date) p++;
    const prime = series.prime.find(([d]) => d === date)?.[1] ?? null;
    return { date, policy: p >= 0 ? policy[p][1] : null, prime, fixed5 };
  });
}

/** Posted fixed rate for a term: 1, 3 or 5 years, else the nearest. */
export function postedFor(rates: BocRates, termYears: number): { term: 1 | 3 | 5; rate: BocRate } {
  const term = termYears <= 1 ? 1 : termYears <= 3 ? 3 : 5;
  return { term, rate: rates.rates[`fixed${term}`] };
}

export const formatRate = (v: number) => `${v.toFixed(2)}%`;

/** "Dec 10, 2026" from an ISO date, without time zone shifts. */
export function formatRateDate(iso: string, opts: { year?: boolean } = {}) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    ...(opts.year === false ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

/** "+0.25" / "−0.50" points between two percents. */
export function formatRateChange(now: number, before: number) {
  const diff = Math.round((now - before) * 100) / 100;
  if (diff === 0) return "no change";
  return `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(2)} pts`;
}
