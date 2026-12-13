import { describe, expect, it } from "vitest";
import { apartmentLike, marketRent, rentAreaFor, rentUnitFor } from "./market-rent";

describe("rentAreaFor", () => {
  it("matches a metro area by its code", () => {
    expect(rentAreaFor({ place: { cmaUid: "535" } })?.name).toBe("Toronto");
  });
  it("prefers the province's part of a two-province area", () => {
    const area = rentAreaFor({ place: { cmaUid: "505", cmaPuid: "24505" } });
    expect(area?.name).toBe("Ottawa-Gatineau (Quebec part)");
  });
  it("prefers a town surveyed on its own", () => {
    expect(rentAreaFor({ place: { csdUid: "1006009", cmaUid: "999" } })?.name).toBe("Gander");
  });
  it("falls back to the city name, accents ignored", () => {
    expect(rentAreaFor({ city: "Montreal", province: "QC" })?.name).toBe("Montréal");
    expect(rentAreaFor({ city: "Toronto", province: "BC" })).toBeNull();
    expect(rentAreaFor({ city: "Mississauga", province: "ON" })).toBeNull();
  });
});

describe("marketRent", () => {
  it("uses the home's bedroom count", () => {
    expect(marketRent({ place: { cmaUid: "535" }, bedrooms: 1 })).toMatchObject({
      rent: 1761,
      unit: "one",
      bedroomsKnown: true,
    });
    expect(marketRent({ place: { cmaUid: "535" }, bedrooms: 5 })?.unit).toBe("three");
  });
  it("assumes two bedrooms when unknown", () => {
    expect(marketRent({ place: { cmaUid: "535" } })).toMatchObject({ rent: 2045, bedroomsKnown: false });
  });
  it("steps to the nearest size CMHC published", () => {
    // Gander has no bachelor figure.
    expect(marketRent({ place: { csdUid: "1006009" }, bedrooms: 0 })?.unit).toBe("one");
  });
});

describe("helpers", () => {
  it("maps bedrooms to survey sizes", () => {
    expect([0, 1, 2, 3, 4].map(rentUnitFor)).toEqual(["bachelor", "one", "two", "three", "three"]);
  });
  it("treats houses differently from apartments", () => {
    expect(apartmentLike("Condo apartment")).toBe(true);
    expect(apartmentLike("Townhouse")).toBe(true);
    expect(apartmentLike(null)).toBe(true);
    expect(apartmentLike("Detached")).toBe(false);
    expect(apartmentLike("Semi-detached")).toBe(false);
    expect(apartmentLike("Multiplex")).toBe(false);
  });
});
