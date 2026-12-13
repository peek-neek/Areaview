// Home size: square feet, square metres and the price of each.

export const SQFT_PER_M2 = 10.7639;

/** Price per square foot, or null without both figures. */
export function pricePerSqFt(
  price: number | null | undefined,
  squareFeet: number | null | undefined,
): number | null {
  return price && squareFeet ? price / squareFeet : null;
}

const whole = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 0 });

/** "1,250 sq ft" */
export const formatSqFt = (sqft: number) => `${whole.format(sqft)} sq ft`;

/** "$720/sq ft" */
export const formatPerSqFt = (perSqFt: number) => `$${whole.format(perSqFt)}/sq ft`;

export type SizeComp = { label: string; price: number; squareFeet: number };

/**
 * This home's price per square foot next to comparable homes: their
 * average (homes missing a price or size are left out), the range, where
 * this home sits against the average, and its size priced at that average.
 */
export function compareBySize({
  price,
  squareFeet,
  comps,
}: {
  price: number;
  squareFeet: number;
  comps: SizeComp[];
}) {
  const perSqFt = pricePerSqFt(price, squareFeet);
  const rows = comps.map((c) => ({ ...c, perSqFt: pricePerSqFt(c.price, c.squareFeet) }));
  const rates = rows.map((r) => r.perSqFt).filter((v): v is number => v != null);
  const average = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  return {
    perSqFt,
    rows,
    counted: rates.length,
    average,
    low: rates.length ? Math.min(...rates) : null,
    high: rates.length ? Math.max(...rates) : null,
    vsAverage: perSqFt != null && average ? perSqFt / average - 1 : null,
    valueAtAverage: average != null ? average * squareFeet : null,
  };
}
