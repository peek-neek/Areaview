import { describe, expect, it } from "vitest";
import {
  buyerPrograms,
  federalNewHomeRelief,
  newHousingRebate,
  ontarioReliefOpen,
} from "./first-time-buyer";

const base = {
  province: "AB" as const,
  toronto: false,
  montreal: false,
  firstTimeBuyer: true,
  newBuild: true,
  buyers: 1 as const,
  signedOn: new Date("2026-12-14T12:00:00Z"),
};
const after = new Date("2027-06-01T12:00:00Z");

describe("federal GST/HST on a new home", () => {
  it("phases the new housing rebate out from $350K to $450K", () => {
    expect(newHousingRebate(300_000)).toBeCloseTo(5_400);
    expect(newHousingRebate(350_000)).toBeCloseTo(6_300);
    expect(newHousingRebate(400_000)).toBeCloseTo(3_150);
    expect(newHousingRebate(450_000)).toBe(0);
  });

  it("gives first-time buyers all the GST up to $1M, half at $1.25M, none at $1.5M", () => {
    expect(federalNewHomeRelief(800_000, true)).toBe(40_000);
    expect(federalNewHomeRelief(1_000_000, true)).toBe(50_000);
    expect(federalNewHomeRelief(1_250_000, true)).toBe(25_000);
    expect(federalNewHomeRelief(1_500_000, true)).toBe(0);
    expect(federalNewHomeRelief(800_000, false)).toBe(0);
  });
});

describe("Ontario new homes", () => {
  const on = { ...base, province: "ON" as const };

  it("knows when the temporary relief is open", () => {
    expect(ontarioReliefOpen(new Date("2026-03-31T12:00:00Z"))).toBe(false);
    expect(ontarioReliefOpen(base.signedOn)).toBe(true);
    expect(ontarioReliefOpen(after)).toBe(false);
  });

  it("returns the whole 13% up to $1M, $130K to $1.5M, $24K from $1.85M, for any buyer", () => {
    for (const firstTimeBuyer of [true, false]) {
      const hst = (price: number) => {
        const r = buyerPrograms({ ...on, price, firstTimeBuyer });
        return r.federalSalesTax + r.provincialSalesTax;
      };
      expect(hst(800_000)).toBe(104_000);
      expect(hst(1_200_000)).toBe(130_000);
      expect(hst(1_675_000)).toBe(77_000);
      expect(hst(2_000_000)).toBe(24_000);
    }
    const r = buyerPrograms({ ...on, price: 1_675_000 });
    expect(r.ontarioApproximate).toBe(true);
  });

  it("falls back to the first-time buyer and standard rebates after March 2027", () => {
    const ftb = buyerPrograms({ ...on, price: 800_000, signedOn: after });
    expect(ftb.ontarioTemporary).toBe(false);
    expect(ftb.federalSalesTax + ftb.provincialSalesTax).toBe(104_000);
    const other = buyerPrograms({ ...on, price: 800_000, firstTimeBuyer: false, signedOn: after });
    expect(other.federalSalesTax).toBe(0);
    expect(other.provincialSalesTax).toBe(24_000);
  });
});

describe("buyerPrograms", () => {
  it("adds Ontario and Toronto land transfer relief, the credit, FHSA and HBP", () => {
    const r = buyerPrograms({
      ...base,
      province: "ON",
      toronto: true,
      newBuild: false,
      price: 800_000,
      buyers: 2,
    });
    expect(r.landTransferRelief).toBe(8_475);
    expect(r.taxCredit).toBe(1_400);
    expect(r.federalSalesTax).toBe(0);
    expect(r.total).toBe(9_875);
    expect(r.fhsa).toBe(80_000);
    expect(r.hbp).toBe(120_000);
  });

  it("gives a repeat buyer of a resale home nothing", () => {
    const r = buyerPrograms({ ...base, price: 600_000, firstTimeBuyer: false, newBuild: false });
    expect(r.total).toBe(0);
    expect(r.fhsa).toBe(0);
  });

  it("flags provinces with HST whose own rebates aren't counted", () => {
    expect(buyerPrograms({ ...base, province: "NS", price: 500_000 }).otherHst).toBe(true);
    expect(buyerPrograms({ ...base, price: 500_000 }).otherHst).toBe(false);
  });
});
