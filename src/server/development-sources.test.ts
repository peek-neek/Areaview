import { describe, expect, it } from "vitest";
import { parseUnits } from "./datasets/parse-development";
import { developmentSourceFor, surreyYear } from "./development-sources";

describe("development sources", () => {
  it("finds a city whatever its accents, within its province", () => {
    expect(developmentSourceFor("Montréal", "QC")?.label).toBe("Ville de Montréal");
    expect(developmentSourceFor("Québec", "QC")?.label).toBe("Ville de Québec");
    expect(developmentSourceFor("Surrey", "BC")?.label).toBe("City of Surrey");
    expect(developmentSourceFor("Surrey", "NB")).toBeNull();
    expect(developmentSourceFor("Montréal", null)).toBeNull();
  });

  it("reads Surrey's year from its file number", () => {
    expect(surreyYear("24-0015-00")).toBe("2024-01-01T00:00:00.000Z");
    expect(surreyYear("7925-0087-00")).toBe("2025-01-01T00:00:00.000Z");
    expect(surreyYear("99-0107-00")).toBe("1999-01-01T00:00:00.000Z");
    expect(surreyYear("Q-123")).toBeNull();
  });

  it("counts units written in the singular", () => {
    expect(parseUnits("Detailed development permit for a 518 unit residential tower")).toBe(518);
    expect(parseUnits("a 12-unit townhouse project")).toBe(12);
    expect(parseUnits("120 residential units")).toBe(120);
  });
});
