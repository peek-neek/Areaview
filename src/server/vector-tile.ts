// Point lookups in public Mapbox vector tiles (the format ArcGIS vector tile
// services serve), for map layers published only as tiles. Decodes just what
// a polygon lookup needs: layers, their extent and feature geometry.
// Shared by Next.js and Trigger.dev tasks (no "server-only" import).
import { gunzipSync } from "node:zlib";
import type { LatLng } from "./geo";

export type TilePolygon = { rings: [number, number][][] };
export type TileLayer = { name: string; extent: number; polygons: TilePolygon[] };
export type TileXY = { z: number; x: number; y: number };

const EARTH_CIRCUMFERENCE_M = 40_075_016.686;
const POLYGON = 3;

/** Fractional Web Mercator tile coordinates of a point at zoom `z`. */
export function tileFraction({ lat, lng }: LatLng, z: number) {
  const n = 2 ** z;
  const rad = (lat * Math.PI) / 180;
  return {
    fx: ((lng + 180) / 360) * n,
    fy: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
  };
}

/** Metres per tile at zoom `z` and this latitude. */
export const tileSizeMeters = (lat: number, z: number) =>
  (EARTH_CIRCUMFERENCE_M * Math.cos((lat * Math.PI) / 180)) / 2 ** z;

/** Every tile within `radiusM` of the point. */
export function tilesAround(point: LatLng, z: number, radiusM: number): TileXY[] {
  const { fx, fy } = tileFraction(point, z);
  const r = radiusM / tileSizeMeters(point.lat, z);
  const tiles: TileXY[] = [];
  for (let x = Math.floor(fx - r); x <= Math.floor(fx + r); x++) {
    for (let y = Math.floor(fy - r); y <= Math.floor(fy + r); y++) tiles.push({ z, x, y });
  }
  return tiles;
}

// ---------------------------------------------------------------------------
// Decoding (https://github.com/mapbox/vector-tile-spec, version 2)
// ---------------------------------------------------------------------------

class Reader {
  pos = 0;
  constructor(readonly buf: Uint8Array) {}
  varint() {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      if (this.pos >= this.buf.length) throw new Error("Truncated vector tile");
      byte = this.buf[this.pos++];
      result += (byte & 0x7f) * 2 ** shift;
      shift += 7;
    } while (byte & 0x80);
    return result;
  }
  /** Calls `onField(field, wireType, end)` for each field up to `end`; skips what it doesn't read. */
  fields(end: number, onField: (field: number, wire: number, value: number) => void) {
    while (this.pos < end) {
      const key = this.varint();
      const field = Math.floor(key / 8);
      const wire = key & 7;
      if (wire === 0) onField(field, wire, this.varint());
      else if (wire === 2) {
        const len = this.varint();
        const stop = this.pos + len;
        onField(field, wire, stop);
        this.pos = stop;
      } else if (wire === 1) this.pos += 8;
      else if (wire === 5) this.pos += 4;
      else throw new Error(`Unsupported wire type ${wire}`);
    }
  }
  packed(end: number) {
    const out: number[] = [];
    while (this.pos < end) out.push(this.varint());
    return out;
  }
}

const zigzag = (n: number) => (n % 2 === 0 ? n / 2 : -(n + 1) / 2);

/** Turns a polygon's command list into closed rings (tile coordinates). */
export function decodeRings(geometry: number[]): [number, number][][] {
  const rings: [number, number][][] = [];
  let ring: [number, number][] | null = null;
  let x = 0;
  let y = 0;
  let i = 0;
  while (i < geometry.length) {
    const command = geometry[i++];
    const id = command & 7;
    const count = Math.floor(command / 8);
    if (id === 7) {
      if (ring?.length) rings.push([...ring, ring[0]]);
      ring = null;
      continue;
    }
    for (let k = 0; k < count && i + 1 < geometry.length; k++) {
      x += zigzag(geometry[i++]);
      y += zigzag(geometry[i++]);
      if (id === 1) {
        if (ring?.length) rings.push(ring);
        ring = [[x, y]];
      } else ring?.push([x, y]);
    }
  }
  if (ring?.length) rings.push(ring);
  return rings;
}

/** The polygon layers of a (possibly gzipped) vector tile. */
export function decodeTile(bytes: Uint8Array): TileLayer[] {
  const buf = bytes[0] === 0x1f && bytes[1] === 0x8b ? new Uint8Array(gunzipSync(bytes)) : bytes;
  const r = new Reader(buf);
  const layers: TileLayer[] = [];
  r.fields(buf.length, (field, wire, end) => {
    if (field !== 3 || wire !== 2) return;
    const layer: TileLayer = { name: "", extent: 4096, polygons: [] };
    r.fields(end, (lf, lw, lend) => {
      if (lf === 1 && lw === 2) layer.name = new TextDecoder().decode(buf.subarray(r.pos, lend));
      else if (lf === 5 && lw === 0) layer.extent = lend;
      else if (lf === 2 && lw === 2) {
        let type = 0;
        let geometry: number[] = [];
        r.fields(lend, (ff, fw, fend) => {
          if (ff === 3 && fw === 0) type = fend;
          else if (ff === 4 && fw === 2) geometry = r.packed(fend);
        });
        if (type === POLYGON) layer.polygons.push({ rings: decodeRings(geometry) });
      }
    });
    layers.push(layer);
  });
  return layers;
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

function inRing(px: number, py: number, ring: [number, number][]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Even-odd over all rings, so holes and multipolygons work. */
export const pointInPolygon = (px: number, py: number, polygon: TilePolygon) =>
  polygon.rings.filter((ring) => inRing(px, py, ring)).length % 2 === 1;

function segmentDistance(px: number, py: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/**
 * Distance from (px, py) to the polygon's edges, in tile units. Edges lying
 * wholly outside the tile are the clipping seams of the tile buffer, not real
 * boundaries; the neighbouring tile holds the real edges there.
 */
export function distanceToEdges(px: number, py: number, polygon: TilePolygon, extent: number) {
  let best = Infinity;
  for (const ring of polygon.rings) {
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = [ring[i - 1], ring[i]];
      const outside =
        (a[0] < 0 && b[0] < 0) ||
        (a[0] > extent && b[0] > extent) ||
        (a[1] < 0 && b[1] < 0) ||
        (a[1] > extent && b[1] > extent);
      if (!outside) best = Math.min(best, segmentDistance(px, py, a, b));
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

/**
 * Whether the point is inside, or within `nearM` of, a polygon of an ArcGIS
 * VectorTileServer. Uses zoom 14, where ArcGIS stores full-detail tiles; a
 * missing tile (404) has no data.
 */
export async function polygonsAt(
  serviceUrl: string,
  point: LatLng,
  nearM: number,
  { z = 14, timeoutMs = 20_000 }: { z?: number; timeoutMs?: number } = {},
): Promise<{ inside: boolean; near: boolean }> {
  const { fx, fy } = tileFraction(point, z);
  const tiles = await Promise.all(
    tilesAround(point, z, nearM).map(async (t) => {
      const res = await fetch(`${serviceUrl}/tile/${t.z}/${t.y}/${t.x}.pbf`, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 404) return { t, layers: [] as TileLayer[] };
      if (!res.ok) throw new Error(`${serviceUrl}: HTTP ${res.status}`);
      return { t, layers: decodeTile(new Uint8Array(await res.arrayBuffer())) };
    }),
  );
  const metresPerTile = tileSizeMeters(point.lat, z);
  let inside = false;
  let nearest = Infinity;
  for (const { t, layers } of tiles) {
    const home = t.x === Math.floor(fx) && t.y === Math.floor(fy);
    for (const layer of layers) {
      const px = (fx - t.x) * layer.extent;
      const py = (fy - t.y) * layer.extent;
      const toMetres = metresPerTile / layer.extent;
      for (const polygon of layer.polygons) {
        if (home && pointInPolygon(px, py, polygon)) inside = true;
        nearest = Math.min(nearest, distanceToEdges(px, py, polygon, layer.extent) * toMetres);
      }
    }
  }
  return { inside, near: inside || nearest <= nearM };
}
