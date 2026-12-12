import { afterEach, describe, expect, it, vi } from "vitest";
import { findOsmPlaces } from "./osm-places";

const origin = { lat: 43.65, lng: -79.38 };
const categories = [
  { id: "parks", radius: 1500 },
  { id: "libraries", radius: 2000 },
] as const;

function answer(body: unknown, status = 200) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  vi.stubGlobal("fetch", vi.fn(async () => new Response(text, { status })));
}

afterEach(() => vi.unstubAllGlobals());

describe("findOsmPlaces", () => {
  it("sorts places into categories, nearest first, with fallback names", async () => {
    answer({
      elements: [
        { type: "way", id: 2, center: { lat: 43.66, lon: -79.38 }, tags: { leisure: "park" } },
        { type: "node", id: 1, lat: 43.651, lon: -79.38, tags: { leisure: "park", name: "Close Park" } },
        {
          type: "node",
          id: 3,
          lat: 43.652,
          lon: -79.381,
          tags: { amenity: "library", operator: "City Library", "addr:housenumber": "5", "addr:street": "Main St" },
        },
        { type: "node", id: 4, lat: 43.65, lon: -79.38, tags: { amenity: "bench" } },
        { type: "relation", id: 5, tags: { leisure: "park" } },
      ],
    });
    const found = await findOsmPlaces(origin, categories);
    expect(found.get("parks")!.map((p) => [p.id, p.name])).toEqual([
      ["osm:node/1", "Close Park"],
      ["osm:way/2", "Park"],
    ]);
    expect(found.get("libraries")).toEqual([
      expect.objectContaining({ id: "osm:node/3", name: "City Library", address: "5 Main St", source: "osm" }),
    ]);
  });

  it("keeps categories with nothing nearby as empty lists", async () => {
    answer({ elements: [] });
    const found = await findOsmPlaces(origin, categories);
    expect(found.get("parks")).toEqual([]);
    expect(found.get("libraries")).toEqual([]);
  });

  it.each([
    ["an HTTP error", "busy", 429],
    ["a page that isn't JSON", "<html>rate limited</html>", 200],
    ["an error field", { error: "access denied" }, 200],
    ["a runtime error remark", { elements: [], remark: "runtime error: timeout" }, 200],
    ["no elements", { version: 0.6 }, 200],
  ])("throws on %s instead of reporting nothing nearby", async (_, body, status) => {
    answer(body, status);
    await expect(findOsmPlaces(origin, categories)).rejects.toThrow(/Overpass failed/);
  });
});
