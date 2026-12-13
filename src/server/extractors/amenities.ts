// Runs inside the Trigger.dev "amenities" task (and, for on-demand
// categories, the report router).
import type { Prisma } from "../../generated/prisma/client";
import {
  AMENITY_CATEGORIES,
  AMENITY_FILTERS,
  AMENITY_TEXT_QUERIES,
  type AmenitiesData,
  type AmenityCategoryId,
  type AmenityTextQuery,
  amenitiesSchema,
  CORE_AMENITY_CATEGORIES,
  isAmenityLoaded,
  type NearbyPlace,
  OSM_AMENITY_TAGS,
  SECTION_KEYS,
  uniqueById,
} from "../../lib/report-sections";
import { estimateMinutes } from "../../lib/travel";
import { distanceMeters, type LatLng } from "../geo";
import {
  type FieldTier,
  type NearbyResult,
  searchNearby,
  searchTextNearby,
} from "../google-places";
import { RoutesUnavailableError, routeMatrix } from "../google-routes";
import { nearbyAmenityCategory } from "../location-reuse";
import { findOsmPlaces } from "../osm-places";
import { reportStore } from "../report-store";

const PER_CATEGORY = 5;

type Matrix = Awaited<ReturnType<typeof routeMatrix>>;

/** Pass as `walkFor` / `driveFor` to estimate that mode for every place. */
export const ESTIMATE_ALL: ReadonlySet<string> = new Set();

/**
 * Walk and drive times to places (one matrix call per mode), falling back to
 * distance estimates (shown as "about"). Walk is required unless the Routes
 * API is off; drive failures only cost accuracy.
 *
 * Route Matrix bills per place, so callers route only the places that
 * matter: `walkFor` / `driveFor` are the ids to route in each mode (all
 * when left out, none for an empty set); the rest are estimated from
 * straight-line distance.
 */
export async function withTravelTimes(
  origin: LatLng,
  places: NearbyResult[],
  { walkFor, driveFor }: { walkFor?: ReadonlySet<string>; driveFor?: ReadonlySet<string> } = {},
): Promise<NearbyPlace[]> {
  /** One entry per place, null where not routed (or no route). */
  const routed = async (
    mode: "WALK" | "DRIVE",
    only: ReadonlySet<string> | undefined,
    strict: boolean,
  ): Promise<Matrix | null> => {
    const targets = only ? places.filter((p) => only.has(p.id)) : places;
    if (targets.length === 0) return places.map(() => null);
    let rows: Matrix;
    try {
      rows = await routeMatrix(origin, targets, mode);
    } catch (error) {
      if (strict && !(error instanceof RoutesUnavailableError)) throw error;
      return null;
    }
    const byId = new Map(targets.map((p, i) => [p.id, rows[i] ?? null]));
    return places.map((p) => byId.get(p.id) ?? null);
  };
  const [walk, drive] = await Promise.all([
    routed("WALK", walkFor, true),
    routed("DRIVE", driveFor, false),
  ]);

  const minutes = (m: Matrix | null, i: number) => {
    const cell = m?.[i];
    return cell ? Math.max(1, Math.round(cell.seconds / 60)) : null;
  };

  return places.map((place, i) => {
    const straight = Math.round(distanceMeters(origin, place));
    const w = walk?.[i];
    const driveMinutes = minutes(drive, i);
    return {
      id: place.id,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      address: place.address,
      rating: place.rating,
      ratingCount: place.ratingCount,
      distanceMeters: w ? w.meters : straight,
      walkMinutes: minutes(walk, i) ?? estimateMinutes(straight, "walk"),
      walkEstimated: !w,
      driveMinutes: driveMinutes ?? estimateMinutes(straight, "drive"),
      driveEstimated: driveMinutes == null,
      ...(place.source && { source: place.source }),
      photo: place.photo ?? null,
      photos: place.photos ?? (place.photo ? [place.photo] : []),
    };
  });
}

/**
 * Categories people pick by quality, where cards show stars: their searches
 * ask for ratings (a pricier Places tier), as do those that filter on
 * review counts (AMENITY_FILTERS). Everyday utilities (gas, banks, parks,
 * post offices…) use the cheaper fields.
 */
const RATED_CATEGORIES = new Set<string>([
  "activities",
  "bakeries",
  "cafes",
  "carRepair",
  "childcare",
  "dentists",
  "doctors",
  "entertainment",
  "groceries",
  "gyms",
  "restaurants",
  "spas",
  "trails",
  "universities",
  "vets",
]);

type AmenityCategory = (typeof AMENITY_CATEGORIES)[number];

/**
 * One category's places from Google, nearest first (up to PER_CATEGORY).
 * `province` (two-letter code) picks province-only name searches, such as
 * ServiceOntario.
 */
async function googleCategory(
  origin: LatLng,
  province: string | null,
  category: AmenityCategory,
): Promise<NearbyResult[]> {
  const queries = AMENITY_TEXT_QUERIES[category.id];
  const filter = AMENITY_FILTERS[category.id];
  const fields: FieldTier =
    RATED_CATEGORIES.has(category.id) || filter?.minReviews ? "rated" : "basic";

  // Places found by name (e.g. ServiceOntario), for categories where a type
  // alone finds the wrong places: every query that applies to this
  // province, merged, nearest first.
  const byName = async (list: readonly AmenityTextQuery[]) => {
    const applicable = list.filter(
      (q) => !q.provinces || (province != null && q.provinces.includes(province)),
    );
    const results = await Promise.all(
      applicable.map((q) =>
        searchTextNearby({
          ...origin,
          query: q.query,
          type: q.type,
          radius: category.radius,
          fields,
        }).then((places) =>
          places.filter(
            (p) =>
              (!q.name || q.name.test(p.name)) &&
              (!q.primaryTypes ||
                (p.primaryType != null && q.primaryTypes.includes(p.primaryType))),
          ),
        ),
      ),
    );
    const unique = new Map(results.flat().map((p) => [p.id, p]));
    return [...unique.values()].sort(
      (a, b) => distanceMeters(origin, a) - distanceMeters(origin, b),
    );
  };

  const places = await (queries
    ? byName(queries)
    : searchNearby({
        ...origin,
        types: category.types,
        radius: category.radius,
        match: category.match,
        fields,
        // Fetch extra: strict primary-type filtering and the category's
        // filters can drop some results.
        maxResults: category.match === "primary" || filter ? 20 : PER_CATEGORY,
      }));
  return places
    .filter(
      (p) =>
        (!filter?.minReviews || (p.ratingCount ?? 0) >= filter.minReviews) &&
        (!filter?.name || filter.name.test(p.name)),
    )
    .slice(0, PER_CATEGORY);
}

/**
 * Up to PER_CATEGORY places for each of `categories` around `origin`,
 * nearest first, in the same order. Categories OpenStreetMap maps well come
 * from one free Overpass query, run alongside the Google searches; if it
 * fails, those categories are searched on Google instead.
 */
export async function findAmenities(
  origin: LatLng,
  province: string | null,
  categories: readonly AmenityCategory[] = CORE_AMENITY_CATEGORIES,
): Promise<NearbyResult[][]> {
  const fromOsm = categories.filter((c) => OSM_AMENITY_TAGS[c.id]);
  const osm = fromOsm.length
    ? findOsmPlaces(origin, fromOsm).catch((error) => {
        console.warn("[amenities] OpenStreetMap unavailable, using Google", error);
        return null;
      })
    : Promise.resolve(null);
  return Promise.all(
    categories.map(async (category) => {
      const list = OSM_AMENITY_TAGS[category.id] ? (await osm)?.get(category.id) : undefined;
      const places = list ?? (await googleCategory(origin, province, category));
      return uniqueById(places).slice(0, PER_CATEGORY);
    }),
  );
}

/**
 * Walk and drive times for each category's places: routed for the nearest
 * in each (the header shortcuts, the overview and the story use it), the
 * rest estimated from distance. One matrix call per travel mode.
 */
async function timeCategories(origin: LatLng, found: NearbyResult[][]) {
  const all = found.flat();
  const nearest = new Set(found.flatMap((places) => (places[0] ? [places[0].id] : [])));
  const timed = await withTravelTimes(origin, all, { walkFor: nearest, driveFor: nearest });
  const byId = new Map(timed.map((p) => [p.id, p]));
  return {
    lists: found.map((places) =>
      places.map((p) => byId.get(p.id)!).sort((a, b) => a.distanceMeters - b.distanceMeters),
    ),
    estimated: timed.some((p) => p.walkEstimated),
  };
}

/**
 * Builds the amenities section with the core categories. On-demand ones
 * (ON_DEMAND_AMENITY_IDS) are left out until someone opens them, see
 * loadAmenityCategory.
 */
export async function extractAmenities(reportId: string) {
  const report = await reportStore.findWithDetails(reportId);
  const { latitude: lat, longitude: lng } = report?.property ?? {};
  if (lat == null || lng == null) {
    throw new Error("The property's location isn't available yet.");
  }
  const origin = { lat, lng };
  const found = await findAmenities(origin, report?.property?.province ?? null);
  const { lists, estimated } = await timeCategories(origin, found);

  const categories: AmenitiesData["categories"] = {};
  CORE_AMENITY_CATEGORIES.forEach((category, i) => {
    categories[category.id] = lists[i];
  });
  const data: AmenitiesData = { categories, fetchedAt: new Date().toISOString() };
  await reportStore.setSection(reportId, SECTION_KEYS.amenities, data);
  return {
    places: found.flat().length,
    fromOpenStreetMap: found.flat().filter((p) => p.source === "osm").length,
    walkTimesEstimated: estimated,
  };
}

/**
 * Looks up one category the analysis doesn't have yet (an on-demand one,
 * opened by the agent) and adds it to the amenities section: borrowed from
 * a recent analysis at or near this home when one has it (free), otherwise
 * searched. Returns how many places were found.
 */
export async function loadAmenityCategory(reportId: string, categoryId: AmenityCategoryId) {
  const category = AMENITY_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) throw new Error("Unknown amenity category.");
  const report = await reportStore.findWithDetails(reportId);
  const { latitude: lat, longitude: lng } = report?.property ?? {};
  const current = amenitiesSchema.safeParse(
    report?.sections.find((s) => s.key === SECTION_KEYS.amenities)?.data,
  );
  if (lat == null || lng == null || !current.success) {
    throw new Error("Amenities aren't ready yet.");
  }
  if (isAmenityLoaded(current.data, categoryId)) {
    return { places: current.data.categories[categoryId].length, shared: false };
  }
  const origin = { lat, lng };

  const borrowed = await nearbyAmenityCategory(reportId, categoryId);
  const places = uniqueById(
    borrowed ??
      (await timeCategories(origin, await findAmenities(origin, report?.property?.province ?? null, [category])))
        .lists[0]!,
  );
  await reportStore.setAmenityCategory(reportId, categoryId, places as Prisma.InputJsonValue);
  return { places: places.length, shared: borrowed != null };
}
