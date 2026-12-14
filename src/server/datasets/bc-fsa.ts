// BC Foundation Skills Assessment (FSA) results by school, keyed by the
// school's record in CanadaSchool (Statistics Canada's ODEF), for
// datasets/bc-fsa.json (npm run data:bc-fsa).
//
// Source: BC Ministry of Education and Child Care, "BC Schools - Foundation
// Skills Assessment (FSA)", 2021/22 onward, residents only (Open Government
// Licence – British Columbia). Grades 4 and 7 write literacy and numeracy.
// ODEF carries each BC
// school's ministry number (MINCODE, without its leading zero), so the
// join is exact: no matching by name.
//
// Pure functions (no network, no database), so they're testable.
import type { FsaFieldId } from "../../lib/report-sections";

export const FSA_SOURCE_URL =
  "https://catalogue.data.gov.bc.ca/dataset/5554165d-e365-422f-bf85-4f6e4c9167dc/resource/d9377320-2c9e-4a3a-ba4a-af84ae3e344c/download/foundational_skills_assessment_2021-22_to_2025-26_residents_only.csv";
export const FSA_PAGE_URL =
  "https://catalogue.data.gov.bc.ca/dataset/bc-schools-foundation-skills-assessment-fsa-";
/** The file is Windows-1252, not UTF-8 (school names with accents). */
export const FSA_ENCODING = "windows-1252";

type Row = Record<string, string>;

/**
 * Why average scores and not "% on track or extending": BC masks small
 * counts and then masks a second band too, so the share can be worked out
 * exactly for only about a third of schools. The average score is
 * published wherever 10 or more students were expected to write, and
 * across districts it tracks the on-track share closely (r ≈ 0.98).
 */

/** A whole number, or null for "Msk" (masked) and blanks. */
const count = (v: string | undefined) => {
  const s = (v ?? "").trim();
  return /^\d+$/.test(s) ? Number(s) : null;
};

/** The published average score, rounded; null when masked. */
export function averageScore(row: Row): number | null {
  const s = (row.AVG_SCORE ?? "").trim();
  const n = Number(s);
  return s === "" || s === "Msk" || !Number.isFinite(n) ? null : Math.round(n);
}

const FIELD: Record<string, FsaFieldId> = {
  "04|Literacy": "fsa4Literacy",
  "04|Numeracy": "fsa4Numeracy",
  "07|Literacy": "fsa7Literacy",
  "07|Numeracy": "fsa7Numeracy",
};
const fieldOf = (r: Row) => FIELD[`${r.GRADE?.padStart(2, "0")}|${r.FSA_SKILL_CODE}`];

/** "2025/2026" → "2025/26". */
export const shortYear = (y: string) => y.replace(/^(\d{4})\/\d{2}(\d{2})$/, "$1/$2");

/** Average scores by test, and participation. */
export type FsaSchool = Partial<Record<FsaFieldId, number>> & {
  /** % of the students expected to write who did (literacy, both grades). */
  participation?: number;
};

export type FsaDataset = {
  source: string;
  /** "2025/26" */
  year: string;
  /** BC public school students overall: average score per test. */
  provincialAverage: Partial<Record<FsaFieldId, number>>;
  /** BC public schools overall. */
  participation: number | null;
  /** By ODEF record id (CanadaSchool.id). */
  schools: Record<string, FsaSchool>;
};

/** Writers ÷ expected writers over a set of rows, when both are known. */
function participationOf(rows: Row[]) {
  let expected = 0;
  let writers = 0;
  for (const r of rows) {
    const e = count(r.NUMBER_EXPECTED_WRITERS);
    const w = count(r.NUMBER_WRITERS);
    if (e == null || w == null || e === 0) continue;
    expected += e;
    writers += w;
  }
  return expected ? Math.round((writers / expected) * 100) : null;
}

/**
 * The latest year's public school results, by ODEF record. `odef` rows
 * are ODEF v3 records (any province; only BC's are used).
 */
export function buildFsa(fsa: Row[], odef: Row[]) {
  const schoolRows = fsa.filter(
    (r) =>
      r.DATA_LEVEL === "School Level" &&
      r.PUBLIC_OR_INDEPENDENT === "Public School" &&
      r.SUB_POPULATION === "All Students" &&
      fieldOf(r),
  );
  const year = schoolRows.map((r) => r.SCHOOL_YEAR).sort().at(-1);
  if (!year) throw new Error("FSA: no school results in the file.");
  const latest = schoolRows.filter((r) => r.SCHOOL_YEAR === year);

  const province = fsa.filter(
    (r) =>
      r.SCHOOL_YEAR === year &&
      r.DATA_LEVEL === "Province Level" &&
      r.PUBLIC_OR_INDEPENDENT === "Public School" &&
      r.SUB_POPULATION === "All Students" &&
      fieldOf(r),
  );
  const provincialAverage: FsaDataset["provincialAverage"] = {};
  for (const r of province) {
    const score = averageScore(r);
    if (score != null) provincialAverage[fieldOf(r)] = score;
  }

  // ODEF records by ministry number (ODEF drops the leading zero).
  const byMincode = new Map<string, string[]>();
  for (const r of odef) {
    const id = (r.school_id ?? "").trim();
    if (r.province_code !== "BC" || !/^\d+$/.test(id)) continue;
    const key = id.padStart(8, "0");
    byMincode.set(key, [...(byMincode.get(key) ?? []), r.unique_id]);
  }

  const bySchool = new Map<string, Row[]>();
  for (const r of latest) {
    bySchool.set(r.SCHOOL_NUMBER, [...(bySchool.get(r.SCHOOL_NUMBER) ?? []), r]);
  }
  const schools: FsaDataset["schools"] = {};
  let unmatched = 0;
  let withoutResults = 0;
  for (const [mincode, rows] of bySchool) {
    const entry: FsaSchool = {};
    for (const r of rows) {
      const score = averageScore(r);
      if (score != null) entry[fieldOf(r)] = score;
    }
    if (Object.keys(entry).length === 0) {
      withoutResults++;
      continue;
    }
    const participation = participationOf(rows.filter((r) => r.FSA_SKILL_CODE === "Literacy"));
    if (participation != null) entry.participation = participation;
    const ids = byMincode.get(mincode.padStart(8, "0"));
    if (!ids) {
      unmatched++;
      continue;
    }
    for (const id of ids) schools[id] = entry;
  }

  const dataset: FsaDataset = {
    source: FSA_PAGE_URL,
    year: shortYear(year),
    provincialAverage,
    participation: participationOf(province.filter((r) => r.FSA_SKILL_CODE === "Literacy")),
    schools,
  };
  return { dataset, schoolsInFile: bySchool.size, withoutResults, unmatched };
}
