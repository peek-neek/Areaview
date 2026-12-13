import { describe, expect, it } from "vitest";
import { incomeToQualify } from "./affordability";
import { monthlyEstimate } from "./estimate";
import { defaultInputs } from "./scenario";

const inputs = (listPrice: number, propertyType = "House") =>
  defaultInputs({ listPrice, city: "Toronto", province: "ON", propertyType });

describe("monthly estimate", () => {
  it("adds the payment, property tax, condo fees and heating", () => {
    const e = monthlyEstimate(inputs(800_000))!;
    expect(e.total).toBeCloseTo(e.mortgage + e.propertyTax + e.condoFees + e.heating, 6);
    // Toronto's rate on file, on the price.
    expect(e.propertyTax).toBeCloseTo((800_000 * inputs(800_000).afford.taxRate) / 12, 6);
  });

  it("matches the affordability calculator's income at 20% down with no condo fees", () => {
    const i = inputs(800_000);
    const e = monthlyEstimate({ ...i, purchase: { ...i.purchase, downPayment: 160_000 }, afford: { ...i.afford, condoFees: 0 } })!;
    const expected = incomeToQualify({
      price: 800_000,
      annualRate: i.purchase.rate,
      amortizationYears: e.amortization,
      propertyTaxRate: i.afford.taxRate,
      heatingMonthly: i.afford.heating,
    });
    expect(e.incomeNeeded).toBeCloseTo(expected, 0);
  });

  it("never goes below the minimum down payment, and adds insurance under 20%", () => {
    const i = inputs(800_000);
    const e = monthlyEstimate({ ...i, purchase: { ...i.purchase, downPayment: 0 } })!;
    expect(e.down).toBe(55_000);
    expect(e.insurance).toBeGreaterThan(0);
  });

  it("has nothing to say without a price", () => {
    const i = inputs(800_000);
    expect(monthlyEstimate({ ...i, purchase: { ...i.purchase, price: 0 } })).toBeNull();
  });
});
