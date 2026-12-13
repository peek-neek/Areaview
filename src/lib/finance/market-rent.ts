// Typical rents from CMHC's Rental Market Survey, matched to the home's
// census area and bedroom count. Used as the starting rent in the rental and
// rent-vs-buy calculators and shown on the Neighbourhood tab.
import { CMHC_RENT_YEAR, CMHC_RENTS } from "./cmhc-rents";
import { normalize } from "../text-search";

/** Where the home sits in Statistics Canada's geography (saved with the census figures). */
export type RentPlace = {
  /** Census subdivision (the municipality), e.g. "3521005". */
  csdUid?: string | null;
  /** Census metropolitan area or agglomeration, e.g. "535". */
  cmaUid?: string | null;
  /** Provincial part of a two-province area, e.g. "35505". */
  cmaPuid?: string | null;
};

export const RENT_UNITS = [
  { id: "bachelor", label: "Bachelor", short: "Studio" },
  { id: "one", label: "1 bedroom", short: "1 bed" },
  { id: "two", label: "2 bedrooms", short: "2 bed" },
  { id: "three", label: "3+ bedrooms", short: "3+ bed" },
] as const;
export type RentUnit = (typeof RENT_UNITS)[number]["id"];

export type RentArea = {
  name: string;
  province: string;
  year: number;
  rents: Record<RentUnit, number | null>;
};

const toArea = (row: (typeof CMHC_RENTS)[number]): RentArea => ({
  name: row[1],
  province: row[2],
  year: CMHC_RENT_YEAR,
  rents: { bachelor: row[3], one: row[4], two: row[5], three: row[6] },
});

const BY_KEY = new Map(CMHC_RENTS.map((row) => [row[0], row]));

/** "Ottawa-Gatineau (Ontario part)" → "ottawa-gatineau". */
const baseName = (name: string) => normalize(name.replace(/\s*\(.*\)$/, ""));

/**
 * The surveyed area for a home: its own town when CMHC surveys it alone,
 * then its province's part of a two-province area, then its metro area.
 * Older reports have no geography saved: they match on the city's name.
 */
export function rentAreaFor({
  place,
  city,
  province,
}: {
  place?: RentPlace | null;
  city?: string | null;
  province?: string | null;
}): RentArea | null {
  const keys = [
    place?.csdUid && `s${place.csdUid}`,
    place?.cmaPuid && `p${place.cmaPuid}`,
    place?.cmaUid && `c${place.cmaUid}`,
  ];
  for (const key of keys) {
    const row = key ? BY_KEY.get(key) : undefined;
    if (row) return toArea(row);
  }
  if (!city) return null;
  const wanted = normalize(city);
  const row = CMHC_RENTS.find(
    (r) =>
      baseName(r[1]) === wanted &&
      (!province || r[2] === province) &&
      !r[0].startsWith("p"),
  );
  return row ? toArea(row) : null;
}

/** 0 → bachelor, 1, 2, 3 or more → 3+; unknown → 2 bedrooms, the most common rental. */
export function rentUnitFor(bedrooms: number | null | undefined): RentUnit {
  if (bedrooms == null || !Number.isFinite(bedrooms)) return "two";
  if (bedrooms <= 0) return "bachelor";
  if (bedrooms === 1) return "one";
  if (bedrooms === 2) return "two";
  return "three";
}

/** Nearest sizes first, for when CMHC didn't publish the exact one. */
const FALLBACK: Record<RentUnit, RentUnit[]> = {
  bachelor: ["bachelor", "one", "two"],
  one: ["one", "two", "bachelor"],
  two: ["two", "one", "three"],
  three: ["three", "two"],
};

export type MarketRent = {
  rent: number;
  /** The size the rent is for (may differ from the home's when CMHC had no figure). */
  unit: RentUnit;
  bedroomsKnown: boolean;
  area: RentArea;
};

export function marketRent({
  place,
  city,
  province,
  bedrooms,
}: {
  place?: RentPlace | null;
  city?: string | null;
  province?: string | null;
  bedrooms?: number | null;
}): MarketRent | null {
  const area = rentAreaFor({ place, city, province });
  if (!area) return null;
  for (const unit of FALLBACK[rentUnitFor(bedrooms)]) {
    const rent = area.rents[unit];
    if (rent != null) return { rent, unit, bedroomsKnown: bedrooms != null, area };
  }
  return null;
}

/**
 * CMHC surveys apartments and row houses. Detached and semi-detached houses
 * and multiplexes rent differently, so they keep the price-based example rent.
 */
export function apartmentLike(propertyType: string | null | undefined) {
  return !/detached|multiplex/i.test(propertyType ?? "");
}

export const rentUnitLabel = (unit: RentUnit) =>
  RENT_UNITS.find((u) => u.id === unit)!.label;

/** A rent for the calculators, with where it came from ("2-bedroom average in Toronto"). */
export type AreaRent = { rent: number; source: string };

export function areaRentFor(args: {
  place?: RentPlace | null;
  city?: string | null;
  province?: string | null;
  bedrooms?: number | null;
}): AreaRent | null {
  const m = marketRent(args);
  if (!m) return null;
  const size = RENT_UNITS.find((u) => u.id === m.unit)!;
  const what = m.unit === "bachelor" ? "bachelor" : size.label.replace(/ bedrooms?$/, "-bedroom");
  return { rent: m.rent, source: `${what} average in ${m.area.name}` };
}

/**
 * The rent the calculators start from: CMHC's figure for apartments and row
 * houses, or null (the price-based example) for houses and multiplexes.
 */
export function startingRent(args: {
  place?: RentPlace | null;
  city?: string | null;
  province?: string | null;
  bedrooms?: number | null;
  propertyType?: string | null;
}): number | null {
  if (!apartmentLike(args.propertyType)) return null;
  return marketRent(args)?.rent ?? null;
}
