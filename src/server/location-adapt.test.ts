import { describe, expect, it } from "vitest";
import type { AmenitiesData, CommuteData } from "../lib/report-sections";
import { adaptSection } from "./location-adapt";

const place = (id: string, lat: number, lng: number) => ({
  id,
  name: id,
  lat,
  lng,
  address: null,
  rating: null,
  ratingCount: null,
  distanceMeters: 999,
  walkMinutes: 99,
  walkEstimated: false,
  driveMinutes: 9,
  driveEstimated: false,
});

const shared = { distanceMeters: 250, address: null };

describe("adaptSection", () => {
  // ~111 m per 0.001° of latitude.
  const origin = { lat: 43.65, lng: -79.38 };

  it("re-measures amenities from the new home, estimates times and re-sorts", () => {
    const data: AmenitiesData = {
      fetchedAt: "2026-12-01T00:00:00.000Z",
      categories: {
        cafes: [place("near-old", 43.653, -79.38), place("near-new", 43.6505, -79.38)],
      },
    };
    const out = adaptSection("amenities", data, origin, shared) as AmenitiesData;
    const [first, second] = out.categories.cafes;
    expect(first.id).toBe("near-new");
    expect(first.distanceMeters).toBeGreaterThan(40);
    expect(first.distanceMeters).toBeLessThan(70);
    expect(second.distanceMeters).toBeGreaterThan(300);
    expect(first.walkEstimated).toBe(true);
    expect(first.driveEstimated).toBe(true);
    expect(out.sharedFrom).toEqual(shared);
    expect(out.fetchedAt).toBe(data.fetchedAt);
  });

  it("keeps commute drive and transit times, but estimates walks", () => {
    const data: CommuteData = {
      destinations: [
        {
          id: "downtown",
          label: "Downtown",
          driveMinutes: 25,
          driveKm: 12,
          transitMinutes: 40,
          walkMinutes: 150,
          walkKm: 11,
        },
      ],
      stations: [{ ...place("stop", 43.651, -79.38), kind: "bus" }],
      departureLabel: "Weekday, 8:00 a.m. departure",
      routesAvailable: true,
      fetchedAt: "2026-12-01T00:00:00.000Z",
    };
    const out = adaptSection("commute", data, origin, shared) as CommuteData;
    expect(out.destinations[0]).toMatchObject({
      driveMinutes: 25,
      transitMinutes: 40,
      walkMinutes: null,
      walkKm: null,
    });
    expect(out.stations[0].walkEstimated).toBe(true);
    expect(out.stations[0].kind).toBe("bus");
  });
});
