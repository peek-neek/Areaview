import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodeRings, decodeTile, distanceToEdges, pointInPolygon, tileFraction, tilesAround } from "./vector-tile";

// Minimal protobuf writer for building test tiles.
const varint = (n: number): number[] => {
  const out: number[] = [];
  while (n > 127) {
    out.push((n % 128) | 128);
    n = Math.floor(n / 128);
  }
  out.push(n);
  return out;
};
const field = (num: number, wire: number) => varint(num * 8 + wire);
const bytes = (num: number, payload: number[]) => [...field(num, 2), ...varint(payload.length), ...payload];
const zz = (n: number) => (n >= 0 ? n * 2 : -n * 2 - 1);
const command = (id: number, count: number) => id + count * 8;

/** A square ring from (x0, y0) to (x1, y1) as MVT geometry. */
const square = (x0: number, y0: number, x1: number, y1: number, from: [number, number] = [0, 0]) => [
  command(1, 1), zz(x0 - from[0]), zz(y0 - from[1]),
  command(2, 3), zz(x1 - x0), 0, 0, zz(y1 - y0), zz(x0 - x1), 0,
  command(7, 1),
];

describe("decodeRings", () => {
  it("decodes a square and closes it", () => {
    expect(decodeRings(square(10, 10, 20, 20))).toEqual([
      [[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]],
    ]);
  });

  it("keeps cursor positions across rings (a hole)", () => {
    const geometry = [...square(0, 0, 100, 100), ...square(40, 40, 60, 60, [0, 100])];
    const rings = decodeRings(geometry);
    expect(rings[1][0]).toEqual([40, 40]);
    const polygon = { rings };
    expect(pointInPolygon(20, 20, polygon)).toBe(true);
    expect(pointInPolygon(50, 50, polygon)).toBe(false);
    expect(pointInPolygon(150, 50, polygon)).toBe(false);
  });
});

describe("decodeTile", () => {
  const name = [...new TextEncoder().encode("flood")];
  const packed = (values: number[]) => values.flatMap(varint);
  const feature = [...field(3, 0), 3, ...bytes(4, packed(square(0, 0, 50, 50)))];
  const layer = [...bytes(1, name), ...bytes(2, feature), ...field(5, 0), ...varint(4096), ...field(15, 0), 2];
  const tile = new Uint8Array(bytes(3, layer));

  it("reads polygon layers, plain or gzipped", () => {
    for (const buf of [tile, new Uint8Array(gzipSync(tile))]) {
      const [l] = decodeTile(buf);
      expect(l).toMatchObject({ name: "flood", extent: 4096 });
      expect(l.polygons[0].rings[0]).toHaveLength(5);
    }
  });
});

describe("distanceToEdges", () => {
  it("ignores the clipping seams outside the tile", () => {
    // A polygon clipped at the tile buffer: its right edge (x = 4200) is a seam.
    const polygon = { rings: [[[4000, 0], [4200, 0], [4200, 4096], [4000, 4096], [4000, 0]] as [number, number][]] };
    expect(distanceToEdges(4050, 2000, polygon, 4096)).toBe(50);
    // From inside the tile the real left edge is the nearest; the seam at 4200 is never counted.
    expect(distanceToEdges(4090, 2000, polygon, 4096)).toBe(90);
  });
});

describe("tile maths", () => {
  it("puts Halifax in the expected zoom-14 tile", () => {
    const { fx, fy } = tileFraction({ lat: 44.6468, lng: -63.5703 }, 14);
    expect([Math.floor(fx), Math.floor(fy)]).toEqual([5298, 5916]);
  });

  it("returns one tile for a point mid-tile and more near an edge", () => {
    expect(tilesAround({ lat: 44.6468, lng: -63.5703 }, 14, 0)).toHaveLength(1);
    expect(tilesAround({ lat: 44.6468, lng: -63.5703 }, 14, 2000).length).toBeGreaterThan(1);
  });
});
