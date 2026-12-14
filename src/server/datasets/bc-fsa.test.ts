import { describe, expect, it } from "vitest";
import { averageScore, buildFsa, shortYear } from "./bc-fsa";

const row = (over: Record<string, string>): Record<string, string> => ({
  SCHOOL_YEAR: "2025/2026",
  DATA_LEVEL: "School Level",
  PUBLIC_OR_INDEPENDENT: "Public School",
  SCHOOL_NUMBER: "03939001",
  SUB_POPULATION: "All Students",
  GRADE: "04",
  FSA_SKILL_CODE: "Literacy",
  NUMBER_EXPECTED_WRITERS: "50",
  NUMBER_WRITERS: "40",
  AVG_SCORE: "471.6",
  ...over,
});

const odef = [
  { province_code: "BC", school_id: "3939001", unique_id: "odef-a" },
  { province_code: "BC", school_id: "..", unique_id: "odef-b" },
  { province_code: "ON", school_id: "3939001", unique_id: "odef-on" },
];

describe("BC FSA", () => {
  it("reads the published average score, and nothing when masked", () => {
    expect(averageScore(row({}))).toBe(472);
    expect(averageScore(row({ AVG_SCORE: "Msk" }))).toBeNull();
    expect(averageScore(row({ AVG_SCORE: "" }))).toBeNull();
  });

  it("shortens the school year", () => {
    expect(shortYear("2025/2026")).toBe("2025/26");
  });

  it("keeps the latest year's public school results, joined by school number", () => {
    const { dataset, unmatched } = buildFsa(
      [
        row({}),
        row({ FSA_SKILL_CODE: "Numeracy", AVG_SCORE: "440.2" }),
        row({ GRADE: "07", AVG_SCORE: "Msk", NUMBER_WRITERS: "Msk", NUMBER_EXPECTED_WRITERS: "Msk" }),
        row({ SCHOOL_YEAR: "2024/2025", AVG_SCORE: "300" }),
        row({ PUBLIC_OR_INDEPENDENT: "Independent School", SCHOOL_NUMBER: "10399999" }),
        row({ SCHOOL_NUMBER: "09999999" }),
        row({ DATA_LEVEL: "Province Level", SCHOOL_NUMBER: "", AVG_SCORE: "461.5", NUMBER_EXPECTED_WRITERS: "44852", NUMBER_WRITERS: "37272" }),
      ],
      odef,
    );
    expect(dataset.year).toBe("2025/26");
    expect(dataset.schools["odef-a"]).toEqual({
      fsa4Literacy: 472,
      fsa4Numeracy: 440,
      participation: 80,
    });
    expect(dataset.schools["odef-on"]).toBeUndefined();
    expect(Object.keys(dataset.schools)).toEqual(["odef-a"]);
    expect(dataset.provincialAverage).toEqual({ fsa4Literacy: 462 });
    expect(dataset.participation).toBe(83);
    // The school missing from Statistics Canada's list.
    expect(unmatched).toBe(1);
  });
});
