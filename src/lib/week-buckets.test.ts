import { describe, expect, it } from "vitest";
import { bucketByWeek, weekStart } from "./week-buckets";

describe("weekStart", () => {
  it("goes back to Monday 00:00 UTC", () => {
    expect(weekStart(new Date("2026-12-04T15:30:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(weekStart(new Date("2026-11-30T00:00:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    // Sunday belongs to the week that started six days earlier.
    expect(weekStart(new Date("2026-12-06T23:59:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });
});

describe("bucketByWeek", () => {
  const now = new Date("2026-12-04T12:00:00Z");

  it("ends with this week and starts weeks - 1 earlier", () => {
    const weeks = bucketByWeek([], now, 3);
    expect(weeks.map((w) => w.weekStart.slice(0, 10))).toEqual(["2026-11-16", "2026-11-23", "2026-11-30"]);
  });

  it("counts dates into their week and drops ones outside", () => {
    const weeks = bucketByWeek(
      [
        new Date("2026-12-01T09:00:00Z"),
        new Date("2026-12-03T09:00:00Z"),
        new Date("2026-11-24T09:00:00Z"),
        new Date("2026-10-01T09:00:00Z"),
        new Date("2026-12-08T09:00:00Z"),
      ],
      now,
      3,
    );
    expect(weeks.map((w) => w.count)).toEqual([0, 1, 2]);
  });
});
