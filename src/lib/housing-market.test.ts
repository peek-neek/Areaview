import { describe, expect, it } from "vitest";
import {
  formatChange,
  formatMonth,
  MARKET_AREAS,
  marketAreaFor,
  monthsBefore,
  pointsOf,
  priceRead,
  priceTrend,
  startsRead,
  startsSummary,
  type Point,
} from "./housing-market";

const months = (from: string, values: number[]): Point[] =>
  values.map((value, i) => ({ month: monthsBefore(from, -i), value }));

describe("housing market", () => {
  it("counts months back across years", () => {
    expect(monthsBefore("2026-10", 12)).toBe("2025-10");
    expect(monthsBefore("2026-01", 1)).toBe("2025-12");
    expect(monthsBefore("2026-10", -3)).toBe("2027-01");
  });

  it("reads Web Data Service points, oldest first, skipping blanks and failures", () => {
    const res = {
      status: "SUCCESS",
      object: {
        coordinate: "20.1.0.0.0.0.0.0.0.0",
        vectorDataPoint: [
          { refPer: "2026-10-01", value: 104.7 },
          { refPer: "2026-08-01", value: 106 },
          { refPer: "2026-09-01", value: null },
        ],
      },
    };
    expect(pointsOf(res)).toEqual([
      { month: "2026-08", value: 106 },
      { month: "2026-10", value: 104.7 },
    ]);
    expect(pointsOf({ status: "FAILED" })).toEqual([]);
    expect(pointsOf(undefined)).toEqual([]);
  });

  it("works out the year's change and the distance from the peak", () => {
    // 13 months: 110, then a peak of 115, falling to 100.
    const series = months("2025-10", [110, 115, 114, 113, 112, 111, 110, 109, 108, 106, 104, 102, 100]);
    const t = priceTrend(series, "Toronto")!;
    expect(t.latest).toEqual({ month: "2026-10", value: 100 });
    expect(t.yearChange).toBe(-9.1);
    expect(t.monthChange).toBe(-2);
    expect(t.peak).toEqual({ month: "2025-11", value: 115 });
    expect(t.fromPeak).toBe(-13);
    expect(priceTrend([], "x")).toBeNull();
  });

  it("sums starts over the last 12 months against the 12 before", () => {
    const starts = months("2024-11", [...Array(12).fill(100), ...Array(12).fill(80)]);
    const s = startsSummary(starts, months("2026-10", [5000]), months("2025-11", Array(12).fill(50)))!;
    expect(s.latestMonth).toBe("2026-10");
    expect(s.last12).toBe(960);
    expect(s.prior12).toBe(1200);
    expect(s.change).toBe(-20);
    expect(s.underConstruction).toBe(5000);
    expect(s.completions12).toBe(600);
    expect(s.series).toHaveLength(24);
  });

  it("needs a full year of starts, and leaves the comparison out without the year before", () => {
    expect(startsSummary(months("2026-01", Array(10).fill(5)), [], [])).toBeNull();
    const s = startsSummary(months("2025-11", Array(12).fill(5)), [], [])!;
    expect(s.last12).toBe(60);
    expect(s.change).toBeNull();
    expect(s.completions12).toBeNull();
  });

  it("finds a home's metro by its Statistics Canada code", () => {
    expect(marketAreaFor({ cmaUid: "535" })?.slug).toBe("toronto");
    // A provincial part wins over the whole metro.
    expect(marketAreaFor({ cmaUid: "505", cmaPuid: "24505" })?.slug).toBe("gatineau");
    expect(marketAreaFor({ cmaUid: "505", cmaPuid: null })?.slug).toBe("ottawa");
    expect(marketAreaFor({ cmaUid: "001" })?.slug).toBe("st-johns");
    expect(marketAreaFor({ cmaUid: "999" })).toBeNull();
    expect(marketAreaFor(null)).toBeNull();
  });

  it("has unique slugs and codes", () => {
    const slugs = MARKET_AREAS.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const codes = MARKET_AREAS.flatMap((a) => a.codes);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("formats and explains changes", () => {
    expect(formatMonth("2026-10")).toBe("October 2026");
    expect(formatMonth("2026-10", { short: true })).toBe("Oct 2026");
    expect(formatChange(-4.3)).toBe("−4.3%");
    expect(formatChange(1.25, 0)).toBe("+1%");
    expect(formatChange(0)).toBe("0.0%");
    expect(priceRead(-4.3)?.tone).toBe("down");
    expect(priceRead(0.2)?.tone).toBe("flat");
    expect(priceRead(null)).toBeNull();
    expect(startsRead(29.3)?.tone).toBe("up");
    expect(startsRead(-4.2)?.tone).toBe("down");
  });
});
