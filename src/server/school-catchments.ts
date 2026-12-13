import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  type Catchment,
  catchmentSourcesAt,
  collectSchools,
  type CatchmentSource,
} from "@/lib/school-catchments";

type Features = { features?: { attributes: Record<string, unknown> }[]; error?: { message?: string } };

/** The boundaries of one ArcGIS layer that contain a point (attributes only). */
async function boundariesAt(url: string, lat: number, lng: number) {
  const params = new URLSearchParams({
    f: "json",
    geometry: `${lng},${lat}`,
    geometryType: "esriGeometryPoint",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "*",
    returnGeometry: "false",
  });
  const res = await fetch(`${url}/query?${params}`, { signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const body = (await res.json()) as Features;
  if (body.error) throw new Error(`${url}: ${body.error.message ?? "query failed"}`);
  return (body.features ?? []).map((f) => f.attributes);
}

/** One board: its schools for the point, or null when its layers failed. */
async function fromSource(source: CatchmentSource, lat: number, lng: number) {
  const results = await Promise.allSettled(
    source.layers.map(async (layer) => ({ layer, attributes: await boundariesAt(layer.url, lat, lng) })),
  );
  const hits = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (hits.length < results.length) {
    console.warn(
      `[school-catchments] ${source.board}:`,
      results.flatMap((r) => (r.status === "rejected" ? [String(r.reason)] : [])).join("; "),
    );
  }
  if (hits.length === 0) return null;
  return {
    board: source.board,
    edition: source.edition,
    sourceUrl: source.sourceUrl,
    schools: collectSchools(hits),
    complete: hits.length === results.length,
  };
}

/**
 * The schools a home is assigned to, from the boards that publish their
 * attendance boundaries (an empty list elsewhere). Boundaries change about
 * once a year, so answers are cached for days; a partial answer (a layer
 * that didn't respond) only for minutes.
 */
export async function getCatchments(lat: number, lng: number): Promise<Catchment[]> {
  "use cache";
  cacheTag("school-catchments");
  const results = await Promise.all(catchmentSourcesAt(lat, lng).map((s) => fromSource(s, lat, lng)));
  const found = results.filter((r) => r != null);
  if (found.length === results.length && found.every((r) => r.complete)) cacheLife("days");
  else cacheLife("minutes");
  // A home outside a board's area matches nothing: leave that board out.
  return found
    .filter((r) => r.schools.length > 0)
    .map((r) => ({ board: r.board, edition: r.edition, sourceUrl: r.sourceUrl, schools: r.schools }));
}
