import { describe, expect, it } from "vitest";
import { fitScore } from "./fit-score";
import type { MarketFactor } from "./market-score";

const f = (id: string, score: number): MarketFactor => ({ id, label: id, score, weight: 1, detail: `${id} detail` });
const factors = [f("errands", 1), f("transit", 0.2), f("schools", 0.9), f("safety", 0.6)];

describe("fitScore", () => {
  it("weights what matters to the buyer", () => {
    const transitFirst = fitScore(factors, { transit: 3, errands: 0, schools: 0, safety: 0 })!;
    expect(transitFirst.percent).toBe(20);
    expect(transitFirst.missed.map((r) => r.id)).toEqual(["transit"]);
    const schoolsFirst = fitScore(factors, { schools: 3, transit: 1, errands: 1, safety: 1 })!;
    expect(schoolsFirst.percent).toBe(77); // (0.9×4 + 1 + 0.2 + 0.6) / 7
    expect(schoolsFirst.rows[0]!.id).toBe("schools");
    expect(schoolsFirst.label).toBe("Good fit");
  });

  it("lists priorities it has no data for, and needs something to score", () => {
    const fit = fitScore(factors, { price: 3 })!;
    expect(fit.unscored).toEqual(["commute", "environment", "upside", "price"]);
    expect(fitScore([], {})).toBeNull();
  });
});
