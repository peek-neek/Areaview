// The condo fee check: what the monthly fee works out to per square foot,
// how that sits against the usual range, and what it does and doesn't cover.
// Plain arithmetic on what the agent entered; no lookups.

/** What a condo fee can include, in the order the form lists them. */
export const CONDO_FEE_COVERS = [
  { id: "heat", label: "Heat" },
  { id: "hydro", label: "Hydro" },
  { id: "water", label: "Water" },
  { id: "centralAir", label: "Central air" },
  { id: "buildingInsurance", label: "Building insurance" },
  { id: "commonElements", label: "Common areas" },
  { id: "parking", label: "Parking" },
  { id: "locker", label: "Locker" },
  { id: "internet", label: "Internet / cable" },
] as const;

export type CondoFeeCover = (typeof CONDO_FEE_COVERS)[number]["id"];

export const CONDO_FEE_COVER_IDS = CONDO_FEE_COVERS.map((c) => c.id) as [
  CondoFeeCover,
  ...CondoFeeCover[],
];

const LABEL = Object.fromEntries(CONDO_FEE_COVERS.map((c) => [c.id, c.label])) as Record<
  CondoFeeCover,
  string
>;

/** The utilities and extras an owner pays for separately when not included. */
const WORTH_CHECKING: readonly CondoFeeCover[] = ["heat", "hydro", "water", "parking", "internet"];

/**
 * The usual range of monthly fees per square foot for Canadian condos (a
 * rule of thumb: fees vary with the building's age, amenities and what's
 * included). Upper bounds, cheapest first.
 */
export const FEE_BANDS = [
  {
    max: 0.5,
    label: "Low",
    color: "#2563eb",
    note: "Below the usual range. Check the reserve fund: fees kept low can mean a special assessment later.",
  },
  {
    max: 0.85,
    label: "Typical",
    color: "#16a34a",
    note: "Within the usual range for a Canadian condo.",
  },
  {
    max: 1.1,
    label: "High",
    color: "#ca8a04",
    note: "Above the usual range. Fair if it covers heat and hydro or a lot of amenities; worth asking why otherwise.",
  },
  {
    max: Infinity,
    label: "Very high",
    color: "#dc2626",
    note: "Well above the usual range. Ask what's driving it: utilities, amenities, an older building or a reserve fund being topped up.",
  },
] as const;

/** Whether a property type is a condo (the fee fields and check apply). */
export const isCondoType = (type: string | null | undefined) =>
  Boolean(type?.toLowerCase().includes("condo"));

/** "$0.87/sq ft" */
export const formatFeePerSqFt = (v: number) => `$${v.toFixed(2)}/sq ft`;

/** The document that shows the corporation's finances, by province. */
export function condoDocument(province: string | null | undefined): string {
  switch (province) {
    case "ON":
      return "the status certificate";
    case "BC":
      return "the Form B information certificate";
    case "QC":
      return "the syndicate's financial statements and contingency fund study";
    default:
      return "the estoppel certificate";
  }
}

export type CondoFeeCheck = {
  fee: number;
  annual: number;
  /** Null without the home's size. */
  perSqFt: number | null;
  band: (typeof FEE_BANDS)[number] | null;
  included: string[];
  /** Common costs the owner pays on top (from the worth-checking list). */
  notIncluded: string[];
  /** Covers heat and hydro, which explains a higher fee. */
  utilitiesIncluded: boolean;
};

/** The check for a fee, or null without one. */
export function condoFeeCheck(input: {
  fee: number | null | undefined;
  squareFeet?: number | null;
  covers?: readonly CondoFeeCover[] | null;
}): CondoFeeCheck | null {
  const { fee } = input;
  if (fee == null || !(fee > 0)) return null;
  const size = input.squareFeet && input.squareFeet > 0 ? input.squareFeet : null;
  const exact = size ? fee / size : null;
  // Rounded for display; the band uses the exact figure.
  const perSqFt = exact == null ? null : Math.round(exact * 100) / 100;
  const covers = new Set(input.covers ?? []);
  return {
    fee,
    annual: fee * 12,
    perSqFt,
    band: exact == null ? null : FEE_BANDS.find((b) => exact < b.max)!,
    included: CONDO_FEE_COVERS.filter((c) => covers.has(c.id)).map((c) => c.label),
    notIncluded: covers.size
      ? WORTH_CHECKING.filter((id) => !covers.has(id)).map((id) => LABEL[id])
      : [],
    utilitiesIncluded: covers.has("heat") && covers.has("hydro"),
  };
}
