import { describe, expect, it } from "vitest";
import { ACTIVITY_RANGES, ACTIVITY_RANGE_IDS, bucketDates, rangeWindow } from "./activity-range";

// 10:30 a.m. in Toronto (EST, UTC−5).
const now = new Date("2026-12-04T15:30:00Z");
const iso = (d: Date) => d.toISOString();

describe("rangeWindow (Toronto time)", () => {
  it("has one bucket per step, ending with the current one", () => {
    for (const id of ACTIVITY_RANGE_IDS) {
      const { starts } = rangeWindow(id, now);
      expect(starts).toHaveLength(ACTIVITY_RANGES[id].count);
      expect(starts.at(-1)!.getTime()).toBeLessThanOrEqual(now.getTime());
    }
  });

  it("uses hours for 24h", () => {
    const { starts, since, previousSince } = rangeWindow("24h", now);
    expect(iso(starts.at(-1)!)).toBe("2026-12-04T15:00:00.000Z");
    expect(iso(since)).toBe("2026-12-03T16:00:00.000Z");
    expect(iso(previousSince)).toBe("2026-12-02T16:00:00.000Z");
  });

  it("starts days at midnight Toronto time", () => {
    const { starts } = rangeWindow("7d", now);
    expect(iso(starts.at(-1)!)).toBe("2026-12-04T05:00:00.000Z");
    expect(iso(starts[0])).toBe("2026-11-28T05:00:00.000Z");
  });

  it("follows daylight saving (it ended on Nov 1, 2026)", () => {
    const { starts } = rangeWindow("7d", new Date("2026-11-03T12:00:00Z"));
    expect(starts.map(iso)).toContain("2026-11-01T04:00:00.000Z"); // midnight EDT
    expect(starts.map(iso)).toContain("2026-11-02T05:00:00.000Z"); // midnight EST
  });

  it("starts weeks on Monday, across the clock change", () => {
    const { starts } = rangeWindow("3m", now);
    expect(iso(starts.at(-1)!)).toBe("2026-11-30T05:00:00.000Z");
    expect(iso(starts[0])).toBe("2026-09-07T04:00:00.000Z");
  });

  it("uses calendar months for a year, across the year boundary", () => {
    const { starts, previousSince } = rangeWindow("1y", now);
    expect(iso(starts[0])).toBe("2026-01-01T05:00:00.000Z");
    expect(iso(starts.at(-1)!)).toBe("2026-12-01T05:00:00.000Z");
    expect(iso(previousSince)).toBe("2025-01-01T05:00:00.000Z");
  });
});

describe("bucketDates (Toronto time)", () => {
  it("counts an evening report on the day it was made", () => {
    const days = bucketDates(
      [
        new Date("2026-12-04T09:00:00Z"), // Dec 4, 4 a.m.
        new Date("2026-12-04T01:00:00Z"), // Dec 3, 8 p.m.
        new Date("2026-12-02T23:59:00Z"), // Dec 2, 6:59 p.m.
        new Date("2026-11-20T09:00:00Z"), // before the range
        new Date("2026-12-04T20:00:00Z"), // in the future
      ],
      "7d",
      now,
    );
    expect(days.map((d) => d.count)).toEqual([0, 0, 0, 0, 1, 1, 1]);
  });

  it("counts months by Toronto date", () => {
    const months = bucketDates(
      [
        new Date("2026-02-14T00:00:00Z"),
        new Date("2026-03-01T03:00:00Z"), // still Feb 28 in Toronto
        new Date("2026-01-01T03:00:00Z"), // still Dec 31, 2025: outside
      ],
      "1y",
      now,
    );
    expect(months[1].count).toBe(2);
    expect(months.reduce((n, m) => n + m.count, 0)).toBe(2);
  });
});
