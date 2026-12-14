import { describe, expect, it } from "vitest";
import {
  bocHistory,
  formatRateChange,
  formatRateDate,
  parseBocRates,
  postedFor,
  primeAfterPolicy,
  type ValetResponse,
} from "./boc-rates";

const weekly = (d: string, prime: string, f1: string, f3: string, f5: string) => ({
  d,
  V80691311: { v: prime },
  V80691333: { v: f1 },
  V80691334: { v: f3 },
  V80691335: { v: f5 },
});
const daily = (d: string, policy: string, bond: string) => ({
  d,
  V39079: { v: policy },
  "BD.CDN.5YR.DQ.YLD": { v: bond },
});

// Shaped like the Valet API: weekly and daily series interleaved, unsorted.
const sample: ValetResponse = {
  observations: [
    weekly("2026-12-09", "4.70", "5.49", "6.05", "6.19"),
    weekly("2026-11-25", "4.45", "5.49", "6.05", "6.29"),
    weekly("2026-12-02", "4.70", "5.49", "6.05", "6.19"),
    daily("2026-11-24", "2.25", "3.30"),
    daily("2026-11-26", "2.50", "3.31"),
    daily("2026-12-10", "2.75", "3.33"),
    daily("2026-12-08", "2.50", "3.48"),
  ],
};

describe("Bank of Canada rates", () => {
  const r = parseBocRates(sample)!;

  it("reads the latest value of every series", () => {
    expect(r.rates.policy.value).toBe(2.75);
    // The policy step on Dec 10 came after the Dec 9 weekly prime.
    expect(r.rates.prime.value).toBe(4.95);
    expect(r.rates.fixed5.value).toBe(6.19);
    expect(r.rates.bond5.value).toBe(3.33);
    expect(r.asOf).toBe("2026-12-10");
  });

  it("finds the last step change, not the previous observation", () => {
    expect(r.rates.policy).toMatchObject({ previous: 2.5, changedOn: "2026-12-10" });
    expect(r.rates.prime).toMatchObject({
      previous: 4.7,
      changedOn: "2026-12-10",
      followsPolicy: true,
    });
    expect(r.rates.fixed1).toMatchObject({ previous: null, changedOn: null });
    // The bond yield compares with the prior close.
    expect(r.rates.bond5).toMatchObject({ previous: 3.48, changedOn: "2026-12-10" });
  });

  it("returns null when a series is missing", () => {
    expect(parseBocRates({ observations: [weekly("2026-12-09", "4.70", "5.49", "6.05", "6.19")] })).toBeNull();
    expect(parseBocRates({})).toBeNull();
  });

  it("skips blank values", () => {
    const blank = { observations: [...sample.observations!, { d: "2026-12-11", V39079: { v: "" } }] };
    expect(parseBocRates(blank)!.rates.policy.value).toBe(2.75);
  });

  it("builds weekly history with the policy rate carried forward", () => {
    expect(bocHistory(sample)).toEqual([
      { date: "2026-11-25", policy: 2.25, prime: 4.45, fixed5: 6.29 },
      { date: "2026-12-02", policy: 2.5, prime: 4.7, fixed5: 6.19 },
      { date: "2026-12-09", policy: 2.5, prime: 4.7, fixed5: 6.19 },
    ]);
  });

  it("matches a term to the nearest posted rate", () => {
    expect(postedFor(r, 1).term).toBe(1);
    expect(postedFor(r, 2).term).toBe(3);
    expect(postedFor(r, 4).term).toBe(5);
    expect(postedFor(r, 10).term).toBe(5);
  });

  it("formats dates and changes", () => {
    expect(formatRateDate("2026-12-10")).toBe("Dec 10, 2026");
    expect(formatRateDate("2026-12-10", { year: false })).toBe("Dec 10");
    expect(formatRateChange(2.75, 2.5)).toBe("+0.25 pts");
    expect(formatRateChange(2.5, 2.75)).toBe("−0.25 pts");
    expect(formatRateChange(2.5, 2.5)).toBe("no change");
  });
});

describe("primeAfterPolicy", () => {
  const policy: [string, number][] = [
    ["2026-10-27", 2.25],
    ["2026-10-29", 2.5],
    ["2026-12-09", 2.5],
    ["2026-12-10", 2.75],
  ];
  const primePoints: [string, number][] = [
    ["2026-10-28", 4.45],
    ["2026-11-04", 4.7],
    ["2026-12-09", 4.7],
  ];
  const weekly = { value: 4.7, date: "2026-12-09", previous: 4.45, changedOn: "2026-11-04" };

  it("carries a policy step made after the latest weekly prime", () => {
    expect(primeAfterPolicy(weekly, primePoints, policy)).toEqual({
      value: 4.95,
      date: "2026-12-10",
      previous: 4.7,
      changedOn: "2026-12-10",
      followsPolicy: true,
    });
  });

  it("dates a prime step to the policy step it followed", () => {
    const caughtUp = policy.slice(0, 3);
    expect(primeAfterPolicy(weekly, primePoints, caughtUp)).toEqual({
      ...weekly,
      changedOn: "2026-10-29",
    });
  });
});
