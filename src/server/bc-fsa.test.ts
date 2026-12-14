import { describe, expect, it } from "vitest";
import { FSA_PROVINCIAL_AVERAGE, FSA_YEAR, fsaForSchool } from "./bc-fsa";
import raw from "./datasets/bc-fsa.json";

describe("FSA lookup", () => {
  it("has the latest year and BC averages on the usual scale", () => {
    expect(FSA_YEAR).toMatch(/^\d{4}\/\d{2}$/);
    for (const v of Object.values(FSA_PROVINCIAL_AVERAGE)) {
      expect(v).toBeGreaterThan(350);
      expect(v).toBeLessThan(600);
    }
    expect(Object.keys(raw.schools).length).toBeGreaterThan(900);
  });

  it("returns a school's scores and participation by record id", () => {
    const id = Object.keys(raw.schools)[0];
    const found = fsaForSchool(id)!;
    expect(Object.keys(found.results).length).toBeGreaterThan(0);
    expect(fsaForSchool("not-a-school")).toBeNull();
  });
});
