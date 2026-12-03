// Runs inside the Trigger.dev "amenities" task.
import {
  AMENITY_CATEGORIES,
  AMENITY_FILTERS,
  AMENITY_TEXT_QUERIES,
  type AmenitiesData,
  type AmenityTextQuery,
  type NearbyPlace,
  SECTION_KEYS,
} from "../../lib/report-sections";
import { estimateMinutes } from "../../lib/travel";
import { distanceMeters, type LatLng } from "../geo";
import {
  type NearbyResult,
  searchNearby,
  searchTextNearby,
} from "../google-places";
import { RoutesUnavailableError, routeMatrix } from "../google-routes";
import { reportStore } from "../report-store";

const PER_CATEGORY = 5;

type Matrix = Awaited<ReturnType<typeof routeMatrix>>;

/**
 * Walk and drive times to places (one matrix call per mode), falling back to
 * distance estimates. Walk drives distanceMeters (and is required unless the
 * Routes API is off); drive failures only cost accuracy.
 */
export async function withTravelTimes(
  origin: LatLng,
  places: NearbyResult[],
): Promise<NearbyPlace[]> {
  const matrix = async (mode: "WALK" | "DRIVE", strict: boolean) => {
    try {
      return await routeMatrix(origin, places, mode);
    } catch (error) {
      if (strict && !(error instanceof RoutesUnavailableError)) throw error;
      return null;
    }
  };
  const [walk, drive]: (Matrix | null)[] = await Promise.all([
    matrix("WALK", true),
    matrix("DRIVE", false),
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
      photo: place.photo ?? null,
      photos: place.photos ?? (place.photo ? [place.photo] : []),
    };
  });
}

/**
 * Up to PER_CATEGORY places per amenity category around `origin`, nearest
 * first. `province` (two-letter code) picks province-only name searches,
 * such as ServiceOntario.
 */
export async function findAmenities(origin: LatLng, province: string | null) {
  // Places found by name (e.g. ServiceOntario), for categories where a type
  // alone finds the wrong places: every query that applies to this province,
  // merged, nearest first.
  const byName = async (queries: readonly AmenityTextQuery[], radius: number) => {
    const applicable = queries.filter(
      (q) => !q.provinces || (province != null && q.provinces.includes(province)),
    );
    const results = await Promise.all(
      applicable.map((q) =>
        searchTextNearby({ ...origin, query: q.query, type: q.type, radius }).then(
          (places) =>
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

  const found = await Promise.all(
    AMENITY_CATEGORIES.map((category) => {
      const queries = AMENITY_TEXT_QUERIES[category.id];
      const filter = AMENITY_FILTERS[category.id];
      const search = queries
        ? byName(queries, category.radius)
        : searchNearby({
            ...origin,
            types: category.types,
            radius: category.radius,
            match: category.match,
            // Fetch extra: strict primary-type filtering and the category's
            // filters can drop some results.
            maxResults: category.match === "primary" || filter ? 20 : PER_CATEGORY,
          });
      return search.then((places) =>
        places
          .filter(
            (p) =>
              (!filter?.minReviews || (p.ratingCount ?? 0) >= filter.minReviews) &&
              (!filter?.name || filter.name.test(p.name)),
          )
          .slice(0, PER_CATEGORY),
      );
    }),
  );
  return found;
}

export async function extractAmenities(reportId: string) {
  const report = await reportStore.findWithDetails(reportId);
  const { latitude: lat, longitude: lng } = report?.property ?? {};
  if (lat == null || lng == null) {
    throw new Error("The property's location isn't available yet.");
  }
  const origin = { lat, lng };
  const found = await findAmenities(origin, report?.property?.province ?? null);

  // One matrix call per travel mode for every place across all categories.
  const all = found.flat();
  const timed = await withTravelTimes(origin, all);
  const byId = new Map(timed.map((p) => [p.id, p]));

  const categories: AmenitiesData["categories"] = {};
  AMENITY_CATEGORIES.forEach((category, i) => {
    categories[category.id] = found[i]
      .map((p) => byId.get(p.id)!)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  });

  const data: AmenitiesData = {
    categories,
    fetchedAt: new Date().toISOString(),
  };
  await reportStore.setSection(reportId, SECTION_KEYS.amenities, data);
  return {
    places: all.length,
    walkTimesEstimated: timed.some((p) => p.walkEstimated),
  };
}
