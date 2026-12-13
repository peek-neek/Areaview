import { describe, expect, it } from "vitest";
import {
  BOARD_LOCATORS,
  boardOf,
  CATCHMENT_SOURCES,
  catchmentSourcesAt,
  collectSchools,
  formatGrades,
  levelFromGrades,
  locatorForBoard,
  locatorsFor,
  locatorsForCity,
  mergeGrades,
  parseHoldingSchools,
  splitNote,
  titleCase,
} from "./school-catchments";

const source = (board: string) => CATCHMENT_SOURCES.find((s) => s.board === board)!;

describe("school catchments", () => {
  it("formats grade ranges from each board's spelling", () => {
    expect(formatGrades("JK - 8")).toBe("JK–8");
    expect(formatGrades("JK-5")).toBe("JK–5");
    expect(formatGrades("Pre-Primary to Grade 5")).toBe("Pre-primary–5");
    expect(formatGrades("Grade 7 to Grade 9")).toBe("7–9");
    expect(formatGrades("Grade 6")).toBe("6");
    expect(formatGrades(" ")).toBeNull();
    expect(formatGrades(null)).toBeNull();
  });

  it("reads the level from grades", () => {
    expect(levelFromGrades("JK–6", "Elementary")).toBe("Elementary");
    expect(levelFromGrades("6", "Elementary")).toBe("Middle");
    expect(levelFromGrades("7–8", "Elementary")).toBe("Middle");
    expect(levelFromGrades("9–12", "Elementary")).toBe("Secondary");
    expect(levelFromGrades(null, "Secondary")).toBe("Secondary");
  });

  it("cleans names: caps, notes and map labels", () => {
    expect(titleCase("OLD YALE ROAD")).toBe("Old Yale Road");
    expect(titleCase("Kwantlen Park")).toBe("Kwantlen Park");
    expect(splitNote("Empire P.S. (Temporary Attendance Area for ELZ)")).toEqual({
      name: "Empire P.S.",
      note: "Temporary Attendance Area for ELZ",
    });
    expect(splitNote("Centennial P.S. (W)")).toEqual({ name: "Centennial P.S.", note: null });
    expect(splitNote("Westdale")).toEqual({ name: "Westdale", note: null });
  });

  it("reads WRDSB holding schools for development areas", () => {
    expect(parseHoldingSchools("Preston PS (JK-6); William G Davis PS (7-8)")).toEqual([
      { name: "Preston Public School", level: "Elementary", grades: "JK–6", website: null, note: "Holding school for a new development area" },
      { name: "William G Davis Public School", level: "Middle", grades: "7–8", website: null, note: "Holding school for a new development area" },
    ]);
  });

  it("joins adjoining grade bands of one school", () => {
    expect(mergeGrades("9", "10–12")).toBe("9–12");
    expect(mergeGrades("JK–5", "JK–5")).toBe("JK–5");
    expect(mergeGrades(null, "7–8")).toBe("7–8");
    expect(mergeGrades("JK–3", "7–8")).toBe("JK–3, 7–8");
    expect(mergeGrades("10–12", "9")).toBe("9–12");
  });

  it("collects one row per school and level, a development area overriding its base boundary", () => {
    const wsd = source("wsd");
    const churchill = { full_name: "Collège Churchill High School", website: "https://www.winnipegsd.ca/churchill" };
    const rows = collectSchools([
      { layer: wsd.layers[3], attributes: [churchill] },
      { layer: wsd.layers[0], attributes: [{ full_name: "Gladstone School", website: null }] },
      { layer: wsd.layers[2], attributes: [churchill] },
    ]);
    expect(rows.map((r) => [r.name, r.level, r.grades])).toEqual([
      ["Gladstone School", "Elementary", "N–6"],
      ["Collège Churchill High School", "Secondary", "9–12"],
    ]);

    const wrdsb = source("wrdsb");
    const dev = collectSchools([
      {
        layer: wrdsb.layers[0],
        attributes: [
          { NAME: "Breslau P.S.", BoundaryTy: "Composite Boundary", BdyGr: "JK-8" },
          { NAME: "Breslau (Walden Lands)", BoundaryTy: "Development Area", BdyGr: "JK-8", Notes: "Crestview PS (JK-6); Stanley Park PS (7-8)" },
        ],
      },
    ]);
    expect(dev.map((r) => r.name)).toEqual(["Crestview Public School", "Stanley Park Public School"]);
  });

  it("reads Edmonton's three levels from one neighbourhood", () => {
    const rows = collectSchools([
      {
        layer: source("epsb").layers[0],
        attributes: [{ el_aa_school_name: "Garneau", jh_aa_school_name: "Allendale / McKernan", sh_aa_school_name: "Victoria" }],
      },
    ]);
    expect(rows.map((r) => `${r.level}: ${r.name} (${r.grades})`)).toEqual([
      "Elementary: Garneau (K–6)",
      "Middle: Allendale / McKernan (7–9)",
      "Secondary: Victoria (10–12)",
    ]);
  });

  it("finds sources by location", () => {
    expect(catchmentSourcesAt(43.2557, -79.8711).map((s) => s.board)).toEqual(["hwdsb"]);
    expect(catchmentSourcesAt(44.6488, -63.5752).map((s) => s.board)).toEqual(["hrce"]);
    expect(catchmentSourcesAt(43.6532, -79.3832)).toEqual([]);
  });

  it("matches locators by board name, and by city in BC", () => {
    expect(locatorForBoard("Toronto DSB")?.short).toBe("TDSB");
    expect(locatorForBoard("  toronto  cdsb ")?.short).toBe("TCDSB");
    expect(locatorForBoard("Upper Grand DSB")).toBeUndefined();
    expect(
      locatorsFor({ boards: ["Toronto DSB", "Toronto CDSB", "CS Viamonde"], city: "Toronto", province: "ON" }).map((l) => l.short),
    ).toEqual(["TDSB", "TCDSB"]);
    expect(locatorsFor({ boards: [], city: "Burnaby", province: "BC" }).map((l) => l.short)).toEqual(["SD41"]);
    // Near the city line: the home's own city, not the neighbour's board.
    expect(
      locatorsFor({ boards: ["Toronto DSB", "Peel DSB"], city: "Mississauga", province: "ON" }).map((l) => l.short),
    ).toEqual(["PDSB", "DPCDSB"]);
    // A city we don't list: the nearby schools' boards.
    expect(locatorsFor({ boards: ["WINNIPEG SCHOOL DIVISION"], city: "Winnipeg", province: "MB" }).map((l) => l.short)).toEqual(["WSD"]);
    expect(locatorsForCity("Markham").map((l) => l.short)).toEqual(["YRDSB", "YCDSB"]);
    expect(locatorsFor({ boards: [], city: "Burnaby", province: "ON" })).toEqual([]);
  });

  it("has a locator for every source, and unique ids", () => {
    for (const s of CATCHMENT_SOURCES) expect(boardOf(s)).toBeDefined();
    expect(new Set(BOARD_LOCATORS.map((l) => l.id)).size).toBe(BOARD_LOCATORS.length);
  });
});
