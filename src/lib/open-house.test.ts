import { describe, expect, it } from "vitest";
import {
  formatOpenHouse,
  formatTimeRange,
  googleCalendarUrl,
  openHouseIcs,
  openHouseSchema,
  upcomingOpenHouses,
} from "./open-house";

const slot = { date: "2026-12-20", start: "14:00", end: "16:00" };

describe("open houses", () => {
  it("formats a slot as people say it", () => {
    expect(formatOpenHouse(slot)).toBe("Sun, Dec 20, 2 – 4 PM");
    expect(formatTimeRange({ start: "10:00", end: "11:30" })).toBe("10 – 11:30 AM");
    expect(formatTimeRange({ start: "11:30", end: "13:00" })).toBe("11:30 AM – 1 PM");
  });

  it("keeps only today's and later ones, soonest first", () => {
    const list = [
      { date: "2026-12-27", start: "13:00", end: "15:00" },
      { date: "2026-12-01", start: "13:00", end: "15:00" },
      { date: "2026-12-12", start: "10:00", end: "12:00" },
    ];
    expect(upcomingOpenHouses(list, "2026-12-12").map((s) => s.date)).toEqual([
      "2026-12-12",
      "2026-12-27",
    ]);
  });

  it("rejects an end before the start", () => {
    expect(openHouseSchema.safeParse({ ...slot, end: "13:00" }).success).toBe(false);
    expect(openHouseSchema.safeParse(slot).success).toBe(true);
  });

  it("builds a calendar file in the home's local time", () => {
    const ics = openHouseIcs({ slot, address: "12 Main St, Toronto, ON", url: "https://x.test/s" });
    expect(ics).toContain("DTSTART:20261220T140000\r\n");
    expect(ics).toContain("DTEND:20261220T160000\r\n");
    expect(ics).toContain("SUMMARY:Open house: 12 Main St\r\n");
    expect(ics).toContain("LOCATION:12 Main St\\, Toronto\\, ON\r\n");
  });

  it("prefills Google Calendar", () => {
    const url = new URL(googleCalendarUrl({ slot, address: "12 Main St, Toronto" }));
    expect(url.searchParams.get("dates")).toBe("20261220T140000/20261220T160000");
    expect(url.searchParams.get("text")).toBe("Open house: 12 Main St");
  });
});
