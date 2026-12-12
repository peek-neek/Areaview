// Places from OpenStreetMap through the Overpass API: free, for amenity
// categories OpenStreetMap maps well (parks, libraries, fire stations…).
// Shared by Next.js and Trigger.dev tasks, so no "server-only" import here.
import {
  type AmenityCategoryId,
  OSM_AMENITY_TAGS,
} from "../lib/report-sections";
import { distanceMeters, type LatLng } from "./geo";
import type { NearbyResult } from "./google-places";

/**
 * The public Overpass server by default. It's free but shared, rate limited
 * and bans heavy users, and its usage policy isn't meant for a business's
 * volume: set OVERPASS_URL to a commercial or self-hosted instance for
 * dependable savings. Whenever it fails, callers fall back to Google.
 */
const OVERPASS_URL = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";

/** A slow Overpass mustn't hold up the report: Google takes over. */
const OVERPASS_TIMEOUT_MS = 12_000;

/** Names for places OpenStreetMap leaves unnamed (common for these). */
const UNNAMED: Partial<Record<AmenityCategoryId, string>> = {
  parks: "Park",
  playgrounds: "Playground",
  dogParks: "Dog park",
  libraries: "Library",
  fireStations: "Fire station",
  postOffices: "Post office",
  worship: "Place of worship",
  evCharging: "EV charging station",
};

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

/** A street address from OpenStreetMap's addr:* tags, when it has one. */
function addressOf(tags: Record<string, string>) {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const parts = [street, tags["addr:city"]].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Tells the categories' radii from one query's mixed results. */
function categoryOf(
  tags: Record<string, string>,
  categories: readonly AmenityCategoryId[],
): AmenityCategoryId | null {
  for (const id of categories) {
    if (OSM_AMENITY_TAGS[id]?.some((t) => tags[t.key] === t.value)) return id;
  }
  return null;
}

/**
 * Places for each category within its radius, nearest first, from one
 * Overpass query. Throws when Overpass fails, so callers can fall back to
 * Google.
 */
export async function findOsmPlaces(
  origin: LatLng,
  categories: readonly { id: AmenityCategoryId; radius: number }[],
): Promise<Map<AmenityCategoryId, NearbyResult[]>> {
  const ids = categories.map((c) => c.id);
  const clauses = categories.flatMap(({ id, radius }) =>
    (OSM_AMENITY_TAGS[id] ?? []).map(
      (t) => `nwr["${t.key}"="${t.value}"](around:${Math.round(radius)},${origin.lat},${origin.lng});`,
    ),
  );
  const query = `[out:json][timeout:10];(${clauses.join("")});out center tags;`;
  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Overpass failed (HTTP ${res.status})`);
  // Overpass reports bans, overload and runtime errors with HTTP 200: an
  // error field, a "remark", or a page that isn't JSON. Never read those as
  // "nothing nearby".
  const json = (await res.json().catch(() => null)) as {
    elements?: OverpassElement[];
    error?: string;
    remark?: string;
  } | null;
  if (!json || !Array.isArray(json.elements) || json.error || /error/i.test(json.remark ?? "")) {
    throw new Error(`Overpass failed: ${json?.error ?? json?.remark ?? "unreadable answer"}`);
  }

  const found = new Map<AmenityCategoryId, NearbyResult[]>(ids.map((id) => [id, []]));
  for (const el of json.elements) {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const id = categoryOf(tags, ids);
    if (lat == null || lng == null || !id) continue;
    found.get(id)!.push({
      id: `osm:${el.type}/${el.id}`,
      name: tags.name || tags.brand || tags.operator || UNNAMED[id] || "Place",
      lat,
      lng,
      address: addressOf(tags),
      rating: null,
      ratingCount: null,
      primaryType: null,
      source: "osm",
    });
  }
  for (const [id, list] of found) {
    found.set(
      id,
      list.sort((a, b) => distanceMeters(origin, a) - distanceMeters(origin, b)),
    );
  }
  return found;
}
