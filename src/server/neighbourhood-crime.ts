// Neighbourhood crime rates for cities other than Toronto (whose police
// publish rates themselves; see crimeAt in extractors/safety.ts). The police
// services of Vancouver, Edmonton, Winnipeg and Ottawa publish incident-level
// open data; scripts/import-neighbourhood-crime.mts counts it per
// neighbourhood and year, with each neighbourhood's boundary and population,
// into datasets/neighbourhood-crime.json (npm run data:neighbourhood-crime).
// Here an address is matched to its neighbourhood and turned into the same
// shape as Toronto's figures.
// Shared by Next.js and Trigger.dev tasks (no "server-only" import).
import type { SafetyData } from "../lib/report-sections";
import raw from "./datasets/neighbourhood-crime.json";
import type { LatLng } from "./geo";

export type CrimeCategory = { id: string; label: string };

export type CrimeNeighbourhood = {
  name: string;
  /** Residents (2021 census, or the city's own count), when known. */
  population: number | null;
  /** Boundary rings as flat [lng, lat, lng, lat, …] arrays (even-odd). */
  rings: number[][];
  /** Incidents per category, one per entry of the city's `years`. */
  counts: Record<string, (number | null)[]>;
};

export type CityCrime = {
  city: string;
  province: string;
  /** "Vancouver Police Department" */
  source: string;
  /** Where the population figures come from. */
  populationSource: string;
  /** Complete calendar years, oldest first. */
  years: number[];
  categories: CrimeCategory[];
  /** [west, south, east, north] */
  bbox: [number, number, number, number];
  neighbourhoods: CrimeNeighbourhood[];
};

export type NeighbourhoodCrimeData = {
  fetchedAt: string | null;
  cities: CityCrime[];
};

const DATA = raw as unknown as NeighbourhoodCrimeData;

/**
 * Below this many residents a rate per 100,000 means little (an industrial
 * park with 40 residents and a mall "has" a sky-high rate), so such areas
 * show counts only and are left out of the city's rate and ranking.
 */
export const MIN_POPULATION = 500;
const TREND_YEARS = 6;

/** Even-odd point-in-polygon over flat [x, y, x, y, …] rings. */
export function inRings(rings: number[][], x: number, y: number) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i];
      const yi = ring[i + 1];
      const xj = ring[j];
      const yj = ring[j + 1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
  }
  return inside;
}

const inBox = ([w, s, e, n]: CityCrime["bbox"], { lat, lng }: LatLng) =>
  lng >= w && lng <= e && lat >= s && lat <= n;

/** The city and neighbourhood an address falls in, if it's in one we cover. */
export function neighbourhoodAt(point: LatLng, data = DATA) {
  for (const city of data.cities) {
    if (!inBox(city.bbox, point)) continue;
    const hood = city.neighbourhoods.find((n) =>
      inRings(n.rings, point.lng, point.lat),
    );
    if (hood) return { city, hood };
  }
  return null;
}

const per100k = (count: number, population: number) =>
  Math.round((count / population) * 100_000);

/** The report's crime figures for one neighbourhood of a covered city. */
export function crimeFor(
  city: CityCrime,
  hood: CrimeNeighbourhood,
): NonNullable<SafetyData["crime"]> {
  const last = city.years.length - 1;
  const from = Math.max(0, city.years.length - TREND_YEARS);
  const latest = (n: CrimeNeighbourhood, id: string) => n.counts[id]?.[last] ?? null;
  const rated = city.neighbourhoods.filter(
    (n) => (n.population ?? 0) >= MIN_POPULATION,
  );
  const cityPop = rated.reduce((sum, n) => sum + (n.population ?? 0), 0);
  const total = (n: CrimeNeighbourhood) =>
    city.categories.reduce((sum, c) => sum + (latest(n, c.id) ?? 0), 0);
  const ratedPop = (n: CrimeNeighbourhood) =>
    n.population != null && n.population >= MIN_POPULATION ? n.population : null;

  const population = ratedPop(hood);
  const rates = rated.map((n) => total(n) / n.population!);
  const own = population == null ? null : total(hood) / population;

  return {
    source: city.source,
    city: city.city,
    neighbourhood: hood.name,
    population: hood.population,
    year: city.years[last],
    firstYear: city.years[from],
    types: city.categories.map((c) => {
      const count = latest(hood, c.id) ?? 0;
      const cityCount = rated.reduce((sum, n) => sum + (latest(n, c.id) ?? 0), 0);
      return {
        id: c.id,
        label: c.label,
        count,
        rate: population == null ? null : per100k(count, population),
        cityRate: cityPop ? per100k(cityCount, cityPop) : null,
        trend: city.years.slice(from).map((_, i) => hood.counts[c.id]?.[from + i] ?? null),
      };
    }),
    lowerRateThanShare:
      own == null || rates.length === 0
        ? null
        : rates.filter((r) => r > own).length / rates.length,
  };
}

/** Neighbourhood crime figures for an address outside Toronto, or null. */
export function neighbourhoodCrimeAt(point: LatLng, data = DATA) {
  const found = neighbourhoodAt(point, data);
  return found ? crimeFor(found.city, found.hood) : null;
}

/** Cities covered, for copy: ["Vancouver", "Edmonton", …]. */
export const neighbourhoodCrimeCities = () => DATA.cities.map((c) => c.city);
