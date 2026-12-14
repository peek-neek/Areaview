import { describe, expect, it } from "vitest";
import { type SchoolsData, schoolTest, sharedSchoolTest } from "./report-sections";
import { schoolsScore } from "./section-scores";

const school = (results: Record<string, number>, walkMinutes = 8) => ({
  id: "x",
  name: "School",
  board: "",
  boardWebsite: null,
  website: null,
  level: "Elementary" as const,
  gradeRange: null,
  enrolment: null,
  address: null,
  lat: 49,
  lng: -123,
  distanceMeters: walkMinutes * 80,
  walkMinutes,
  walkEstimated: false,
  results,
});

const data = (over: Partial<SchoolsData>): SchoolsData => ({
  systems: [],
  provincialAverage: {},
  dataYear: "2024-25",
  fetchedAt: "2026-12-01T00:00:00Z",
  ...over,
});

const ontario = data({ coverage: "ontario" });
const bc = data({ coverage: "canada", test: "FSA", testYear: "2025/26" });
const alberta = data({ coverage: "canada" });

describe("school tests", () => {
  it("names the test by province", () => {
    expect(schoolTest(ontario)?.id).toBe("EQAO");
    expect(schoolTest(data({}))?.id).toBe("EQAO");
    expect(schoolTest(bc)?.place).toBe("BC");
    expect(schoolTest(bc)?.format(471.4)).toBe("471");
    expect(schoolTest(ontario)?.format(71.6)).toBe("72%");
    expect(schoolTest(alberta)).toBeNull();
    expect(schoolTest(data({ coverage: "nearby" }))).toBeNull();
  });

  it("compares homes only on one test", () => {
    expect(sharedSchoolTest([ontario, ontario])?.id).toBe("EQAO");
    expect(sharedSchoolTest([bc, alberta, null])?.id).toBe("FSA");
    expect(sharedSchoolTest([ontario, bc])).toBeNull();
    expect(sharedSchoolTest([alberta])).toBeNull();
  });

  it("scores FSA gaps on the FSA scale", () => {
    const withSchool = (d: SchoolsData, results: Record<string, number>) => ({
      ...d,
      systems: [{ id: "english-public" as const, elementary: [school(results)], secondary: [] }],
    });
    // 15 points above the average is a big gap in EQAO %, a small one in FSA.
    const eqao = schoolsScore(
      withSchool({ ...ontario, provincialAverage: { g3Math: 60 } }, { g3Math: 75 }),
      "walk",
    )!;
    const fsa = schoolsScore(
      withSchool({ ...bc, provincialAverage: { fsa4Numeracy: 460 } }, { fsa4Numeracy: 475 }),
      "walk",
    )!;
    const level = schoolsScore(
      withSchool({ ...bc, provincialAverage: { fsa4Numeracy: 460 } }, { fsa4Numeracy: 460 }),
      "walk",
    )!;
    expect(eqao.ease).toBeGreaterThan(fsa.ease);
    expect(fsa.ease).toBeGreaterThan(level.ease);
  });
});
