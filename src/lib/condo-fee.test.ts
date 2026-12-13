import { describe, expect, it } from "vitest";
import { condoDocument, condoFeeCheck, isCondoType } from "./condo-fee";

describe("condoFeeCheck", () => {
  it("works out the fee per square foot and its band", () => {
    const c = condoFeeCheck({ fee: 650, squareFeet: 750, covers: ["heat", "water", "parking"] })!;
    expect(c.perSqFt).toBe(0.87);
    expect(c.band?.label).toBe("High");
    expect(c.annual).toBe(7800);
    expect(c.included).toEqual(["Heat", "Water", "Parking"]);
    expect(c.notIncluded).toEqual(["Hydro", "Internet / cable"]);
    expect(c.utilitiesIncluded).toBe(false);
  });

  it("puts each fee in the right band", () => {
    const band = (fee: number) => condoFeeCheck({ fee, squareFeet: 1000 })!.band!.label;
    expect(band(400)).toBe("Low");
    expect(band(500)).toBe("Typical");
    expect(band(849)).toBe("Typical");
    expect(band(1000)).toBe("High");
    expect(band(1200)).toBe("Very high");
  });

  it("skips per square foot without a size, and the gaps without a list", () => {
    const c = condoFeeCheck({ fee: 500 })!;
    expect(c.perSqFt).toBeNull();
    expect(c.band).toBeNull();
    expect(c.notIncluded).toEqual([]);
  });

  it("is nothing without a fee", () => {
    expect(condoFeeCheck({ fee: null })).toBeNull();
    expect(condoFeeCheck({ fee: 0, squareFeet: 700 })).toBeNull();
  });
});

describe("condo helpers", () => {
  it("knows condo types and each province's document", () => {
    expect(isCondoType("Condo townhouse")).toBe(true);
    expect(isCondoType("Detached")).toBe(false);
    expect(condoDocument("ON")).toBe("the status certificate");
    expect(condoDocument("BC")).toContain("Form B");
    expect(condoDocument("AB")).toBe("the estoppel certificate");
  });
});
