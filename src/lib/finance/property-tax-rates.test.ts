import { describe, expect, it } from "vitest";
import {
  CANADA_TAX_RATES,
  fallbackTaxRate,
  municipalitiesFor,
  municipalTaxRate,
  ONTARIO_MEDIAN_TAX_RATE,
  taxRateFor,
} from "./property-tax-rates";
import { TYPICAL_PROPERTY_TAX } from "./provinces";

describe("property tax rates outside Ontario", () => {
  it("keeps every city rate in a believable range", () => {
    for (const [province, cities] of Object.entries(CANADA_TAX_RATES)) {
      for (const [name, { rate }] of Object.entries(cities ?? {})) {
        expect(rate, `${province} ${name}`).toBeGreaterThan(0.002);
        expect(rate, `${province} ${name}`).toBeLessThan(0.02);
      }
    }
  });

  it("finds a city whatever its accents, case or prefix", () => {
    expect(taxRateFor("QC", "Montreal")?.name).toBe("Montréal");
    expect(taxRateFor("QC", "Ville de Montréal")?.name).toBe("Montréal");
    expect(taxRateFor("QC", "Quebec")?.name).toBe("Québec City");
    expect(taxRateFor("QC", "québec city")?.name).toBe("Québec City");
    expect(taxRateFor("NL", "St John's")?.name).toBe("St. John's");
    expect(taxRateFor("NB", "St. John")?.name).toBe("Saint John");
    expect(taxRateFor("BC", "City of Vancouver")?.name).toBe("Vancouver");
  });

  it("maps Dartmouth to Halifax", () => {
    expect(taxRateFor("NS", "Dartmouth")?.name).toBe("Halifax");
  });

  it("never matches a same-named place in another province", () => {
    expect(taxRateFor("ON", "Richmond")).toBeNull();
    expect(taxRateFor("NS", "Vancouver")).toBeNull();
    expect(taxRateFor("BC", "Kanata")).toBeNull();
    expect(taxRateFor("AB", null)).toBeNull();
  });

  it("still uses the Ontario table for Ontario", () => {
    expect(taxRateFor("ON", "Toronto")?.year).toBe(2025);
    expect(municipalTaxRate("ON", "Toronto")?.rate).toBeGreaterThan(0);
  });

  it("carries the year and note with exact lookups", () => {
    const surrey = municipalTaxRate("BC", "Surrey");
    expect(surrey?.year).toBe(2026);
    expect(surrey?.note).toMatch(/parcel tax/);
    expect(municipalTaxRate("BC", "surrey")).toBeNull();
  });

  it("lists the municipalities of a province in name order", () => {
    const names = municipalitiesFor("AB").map((m) => m.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(names).toContain("Calgary");
    expect(municipalitiesFor("YT")).toEqual([]);
  });

  it("falls back to the Ontario median or the provincial typical rate", () => {
    expect(fallbackTaxRate("ON")).toBe(ONTARIO_MEDIAN_TAX_RATE);
    expect(fallbackTaxRate("MB")).toBe(TYPICAL_PROPERTY_TAX.MB);
  });
});
