// BC Foundation Skills Assessment results for BC schools in CanadaSchool,
// by record id. Built by `npm run data:bc-fsa` (datasets/bc-fsa.ts).
import { FSA_FIELDS, type FsaFieldId } from "../lib/report-sections";
import type { FsaDataset } from "./datasets/bc-fsa";
import raw from "./datasets/bc-fsa.json";

const data = raw as FsaDataset;

export const FSA_YEAR = data.year;
export const FSA_PROVINCIAL_AVERAGE = data.provincialAverage;

/** A school's FSA average scores and participation, or null if it has none. */
export function fsaForSchool(id: string): {
  results: Partial<Record<FsaFieldId, number>>;
  participation: number | null;
} | null {
  const school = data.schools[id];
  if (!school) return null;
  const results = Object.fromEntries(
    FSA_FIELDS.filter((f) => school[f.id] != null).map((f) => [f.id, school[f.id]!]),
  ) as Partial<Record<FsaFieldId, number>>;
  return { results, participation: school.participation ?? null };
}
