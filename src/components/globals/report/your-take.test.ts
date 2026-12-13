import { describe, expect, it } from "vitest";
import { formatTouredDay, touredDay } from "./your-take";

describe("tour day", () => {
  it("reads the saved day the same anywhere (stored at noon UTC)", () => {
    expect(touredDay("2026-12-12T12:00:00.000Z")).toBe("2026-12-12");
    expect(formatTouredDay("2026-12-12T12:00:00.000Z")).toBe("Dec 12");
    expect(touredDay(null)).toBeNull();
  });
});
