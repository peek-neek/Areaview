import { describe, expect, it } from "vitest";
import { downPaymentOptions, minimumBreakdown, monthsToSave } from "./down-payment";

const base = {
  rate: 0.05,
  amortization: 25,
  firstTimeBuyer: false,
  newBuild: false,
  province: "ON" as const,
  saved: 0,
  monthlySaving: 0,
};

describe("down payment planning", () => {
  it("breaks the minimum into its tiers", () => {
    expect(minimumBreakdown(400_000)).toMatchObject({ min: 20_000, kind: "flat" });
    expect(minimumBreakdown(800_000)).toMatchObject({ min: 55_000, kind: "tiered", first: 25_000, rest: 30_000 });
    expect(minimumBreakdown(1_500_000)).toMatchObject({ min: 300_000, kind: "uninsured" });
  });

  it("counts the months to save", () => {
    expect(monthsToSave(50_000, 60_000, 1_000)).toBe(0);
    expect(monthsToSave(50_000, 20_000, 0)).toBeNull();
    expect(monthsToSave(50_000, 20_000, 1_000)).toBe(30);
    expect(monthsToSave(50_000, 20_000, 1_100)).toBe(28);
  });

  it("lists the minimum, 10%, 15% and 20%, with insurance under 20%", () => {
    const rows = downPaymentOptions({ ...base, price: 800_000 });
    expect(rows.map((r) => r.label)).toEqual(["Minimum", "10%", "15%", "20%"]);
    const [min, , fifteen, twenty] = rows;
    expect(min.down).toBe(55_000);
    // 93.1% loan-to-value: the 4% tier.
    expect(min.premium).toBeCloseTo(745_000 * 0.04, 0);
    // Ontario's 8% sales tax on the premium, paid at closing.
    expect(min.premiumTax).toBeCloseTo(min.premium * 0.08, 2);
    expect(fifteen.premium).toBeCloseTo(680_000 * 0.028, 0);
    expect(twenty.premium).toBe(0);
    expect(twenty.loan).toBe(640_000);
    // More down: a smaller payment.
    expect(min.monthly).toBeGreaterThan(twenty.monthly);
  });

  it("drops shares at or under the minimum", () => {
    // $400,000: the minimum is 5%, so 10% is still listed.
    expect(downPaymentOptions({ ...base, price: 400_000 }).map((r) => r.label)).toEqual([
      "Minimum",
      "10%",
      "15%",
      "20%",
    ]);
  });

  it("starts at 20% from $1.5M, where insurance isn't available", () => {
    const rows = downPaymentOptions({ ...base, price: 2_000_000 });
    expect(rows.map((r) => r.label)).toEqual(["20%", "25%", "30%", "35%"]);
    expect(rows.every((r) => r.premium === 0)).toBe(true);
  });

  it("caps insured amortization at 25 years unless first-time or new build", () => {
    const thirty = { ...base, price: 600_000, amortization: 30 };
    expect(downPaymentOptions(thirty)[0].amortization).toBe(25);
    expect(downPaymentOptions({ ...thirty, firstTimeBuyer: true })[0].amortization).toBe(30);
    // 20% down isn't insured: 30 years for anyone.
    expect(downPaymentOptions(thirty).at(-1)!.amortization).toBe(30);
  });
});
