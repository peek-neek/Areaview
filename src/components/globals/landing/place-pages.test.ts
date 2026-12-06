import { describe, expect, it } from "vitest";
import { PROPERTY_TAX_RATES } from "@/lib/finance/property-tax-rates";
import {
  AFFORDABILITY_CITIES,
  affordabilityCopy,
  affordabilityFaqs,
  affordabilityNotes,
  cityIncomeNeeded,
  cityMaxPrice,
} from "./affordability-cities";
import {
  COMMISSION_PLACES,
  commissionCopy,
  commissionFaqs,
  commissionNotes,
  placeCommission,
} from "./commission-places";

const gap = /NaN|undefined|null|Infinity/;

describe("commission place pages", () => {
  it("covers the 13 provinces and territories, not the cities", () => {
    expect(COMMISSION_PLACES).toHaveLength(13);
    expect(COMMISSION_PLACES.some((p) => p.city)).toBe(false);
  });

  it("works out tax on commission with each province's rate", () => {
    const by = (s: string) => COMMISSION_PLACES.find((p) => p.slug === s)!;
    expect(placeCommission(by("ontario"), 800_000).hst).toBeCloseTo(20_000 * 0.13);
    expect(placeCommission(by("alberta"), 800_000).hst).toBeCloseTo(20_000 * 0.05);
    expect(placeCommission(by("quebec"), 800_000).hst).toBeCloseTo(20_000 * 0.14975);
  });

  it("has short titles and no gaps in the copy", () => {
    for (const p of COMMISSION_PLACES) {
      const c = commissionCopy(p);
      expect(c.metaTitle.length, p.slug).toBeLessThan(60);
      const text = [c.metaDescription, c.intro, ...commissionNotes(p), ...commissionFaqs(p, "x").map((f) => f.a)];
      for (const t of text) expect(t, p.slug).not.toMatch(gap);
    }
  });
});

describe("affordability city pages", () => {
  it("only lists cities with a property tax rate on file, with unique slugs", () => {
    for (const c of AFFORDABILITY_CITIES) expect(PROPERTY_TAX_RATES[c.municipality], c.name).toBeGreaterThan(0);
    const slugs = AFFORDABILITY_CITIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("st-catharines");
    expect(slugs).toContain("sudbury");
  });

  it("needs more income where property tax is higher", () => {
    const by = (s: string) => AFFORDABILITY_CITIES.find((c) => c.slug === s)!;
    // Windsor's rate is well above Toronto's.
    expect(cityIncomeNeeded(by("windsor"), 1_000_000)).toBeGreaterThan(
      cityIncomeNeeded(by("toronto"), 1_000_000),
    );
    expect(cityMaxPrice(by("toronto"), 150_000).price).toBeGreaterThan(
      cityMaxPrice(by("windsor"), 150_000).price,
    );
  });

  it("has short titles and no gaps in the copy", () => {
    for (const c of AFFORDABILITY_CITIES) {
      const copy = affordabilityCopy(c);
      expect(copy.metaTitle.length, c.slug).toBeLessThan(60);
      expect(copy.maxPrice, c.slug).toBeGreaterThan(400_000);
      const text = [copy.metaDescription, copy.intro, ...affordabilityNotes(c), ...affordabilityFaqs(c, "x").map((f) => f.a)];
      for (const t of text) expect(t, c.slug).not.toMatch(gap);
    }
  });
});
