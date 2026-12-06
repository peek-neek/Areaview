import { describe, expect, it } from "vitest";
import { readableProof } from "./proof-text";

describe("readableProof", () => {
  it("leaves a plain sentence alone", () => {
    expect(readableProof("Bismillah Grocers is an 8-minute walk.")).toBe(
      "Bismillah Grocers is an 8-minute walk.",
    );
  });

  it("turns a fact-sheet fragment into labelled values, keeping every value", () => {
    const raw =
      '"calculatedFor": "Weekday, 8:00 a.m."; {"to":"Downtown Toronto (Union Station)","drive":"55 min","transit":"83 min","walk":"378 min"}';
    expect(readableProof(raw)).toBe(
      "Calculated for: Weekday, 8:00 a.m. · To: Downtown Toronto (Union Station) · Drive: 55 min · Transit: 83 min · Walk: 378 min",
    );
  });

  it("handles numbers and booleans as values", () => {
    expect(readableProof('{"walkMinutes": 8, "estimated": false}')).toBe(
      "Walk minutes: 8 · Estimated: false",
    );
  });

  it("keeps text around a fragment", () => {
    expect(readableProof('Fact sheet: {"name":"Town Park","walkMinutes":6}')).toBe(
      "Fact sheet: Name: Town Park · Walk minutes: 6",
    );
  });
});
