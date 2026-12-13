import { describe, expect, it } from "vitest";
import { compareBySize, formatPerSqFt, formatSqFt, pricePerSqFt } from "./size";

describe("size", () => {
  it("works out price per square foot", () => {
    expect(pricePerSqFt(900_000, 1_500)).toBe(600);
    expect(pricePerSqFt(900_000, 0)).toBeNull();
    expect(pricePerSqFt(null, 1_500)).toBeNull();
    expect(formatSqFt(1450)).toBe("1,450 sq ft");
    expect(formatPerSqFt(895.6)).toBe("$896/sq ft");
  });

  it("compares with nearby homes, skipping incomplete ones", () => {
    const r = compareBySize({
      price: 900_000,
      squareFeet: 1_500,
      comps: [
        { label: "A", price: 1_000_000, squareFeet: 2_000 }, // 500
        { label: "B", price: 700_000, squareFeet: 1_000 }, // 700
        { label: "C", price: 0, squareFeet: 1_200 },
      ],
    });
    expect(r.counted).toBe(2);
    expect(r.average).toBe(600);
    expect(r.low).toBe(500);
    expect(r.high).toBe(700);
    expect(r.vsAverage).toBeCloseTo(0);
    expect(r.valueAtAverage).toBe(900_000);
  });

  it("has no comparison without comparables", () => {
    const r = compareBySize({ price: 900_000, squareFeet: 1_500, comps: [] });
    expect(r.average).toBeNull();
    expect(r.vsAverage).toBeNull();
  });
});
