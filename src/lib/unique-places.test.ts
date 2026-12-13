import { describe, expect, it } from "vitest";
import { amenitiesSchema, uniqueById } from "./report-sections";

describe("amenity lists", () => {
  it("keeps each place once, first occurrence first", () => {
    expect(uniqueById([{ id: "a" }, { id: "b" }, { id: "a" }]).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("drops a repeated place when reading a stored list", () => {
    const place = {
      id: "ChIJx",
      name: "Grocer",
      lat: 43.6,
      lng: -79.4,
      address: null,
      rating: null,
      ratingCount: null,
      distanceMeters: 300,
      walkMinutes: 4,
      walkEstimated: false,
    };
    const parsed = amenitiesSchema.safeParse({
      categories: { grocery: [place, place] },
      fetchedAt: "2026-12-12T00:00:00Z",
    });
    expect(parsed.success, JSON.stringify(parsed.error?.issues[0])).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.categories.grocery).toHaveLength(1);
  });
});
