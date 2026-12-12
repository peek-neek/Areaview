// Adapts a location section from a home nearby (same neighbourhood) to
// another: places kept, re-measured from the new home, with times estimated
// from distance. Pure (no database), so it can be tested on its own.
import type {
  AmenitiesData,
  CommuteData,
  SchoolsData,
  SharedFrom,
} from "../lib/report-sections";
import { estimateMinutes } from "../lib/travel";
import { distanceMeters, type LatLng } from "./geo";

type AdaptableKind = "amenities" | "commute" | "schools";

type Timed = {
  lat: number;
  lng: number;
  distanceMeters: number;
  walkMinutes: number;
  walkEstimated: boolean;
  driveMinutes?: number | null;
  driveEstimated?: boolean | null;
};

/** A place re-measured from `origin`, with times estimated from distance. */
function retime<T extends Timed>(place: T, origin: LatLng): T {
  const straight = Math.round(distanceMeters(origin, place));
  return {
    ...place,
    distanceMeters: straight,
    walkMinutes: estimateMinutes(straight, "walk"),
    walkEstimated: true,
    driveMinutes: estimateMinutes(straight, "drive"),
    driveEstimated: true,
  };
}

/** Places re-measured from `origin`, estimated times, nearest first. */
export const retimePlaces = <T extends Timed>(places: T[], origin: LatLng) =>
  places.map((p) => retime(p, origin)).sort((a, b) => a.distanceMeters - b.distanceMeters);

const ADAPT: {
  [K in AdaptableKind]: (
    data: K extends "amenities" ? AmenitiesData : K extends "commute" ? CommuteData : SchoolsData,
    origin: LatLng,
    sharedFrom: SharedFrom,
  ) => unknown;
} = {
  amenities: (data, origin, sharedFrom) => ({
    ...data,
    categories: Object.fromEntries(
      Object.entries(data.categories).map(([id, places]) => [id, retimePlaces(places, origin)]),
    ),
    sharedFrom,
  }),
  // Drive and transit times to downtowns and airports barely change over a
  // few hundred metres: kept. Walks there are estimated by the UI.
  commute: (data, origin, sharedFrom) => ({
    ...data,
    destinations: data.destinations.map((d) => ({ ...d, walkMinutes: null, walkKm: null })),
    stations: retimePlaces(data.stations, origin),
    sharedFrom,
  }),
  schools: (data, origin, sharedFrom) => ({
    ...data,
    systems: data.systems.map((s) => ({
      ...s,
      elementary: retimePlaces(s.elementary, origin),
      secondary: retimePlaces(s.secondary, origin),
    })),
    sharedFrom,
  }),
};

/** `kind`'s section from a neighbour, as this home's (with `sharedFrom`). */
export function adaptSection(
  kind: AdaptableKind,
  data: unknown,
  origin: LatLng,
  sharedFrom: SharedFrom,
) {
  return ADAPT[kind](data as never, origin, sharedFrom);
}
