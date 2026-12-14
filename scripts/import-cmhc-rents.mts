// Refreshes the bundled CMHC average rents (Rental Market Survey, through
// Statistics Canada; Open Government Licence – Canada). CMHC runs the survey
// in October and publishes in December; StatCan's table follows a week or
// so later.
//
//   npm run data:rents
//
// Writes src/lib/finance/cmhc-rents.ts from table 34-10-0133-01: average rent
// of occupied units in purpose-built rental buildings (row and apartment,
// 3+ units), latest survey year, every centre StatCan lists. Needs the
// `unzip` command (macOS/Linux).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseCsvRecords } from "../src/server/csv";

const PID = "34100133";
const OUT = new URL("../src/lib/finance/cmhc-rents.ts", import.meta.url);
const STRUCTURE = "Row and apartment structures of three units and over";
const UNITS = [
  "Bachelor units",
  "One bedroom units",
  "Two bedroom units",
  "Three bedroom units",
] as const;

const PROVINCES: Record<string, string> = {
  "Newfoundland and Labrador": "NL",
  "Prince Edward Island": "PE",
  "Nova Scotia": "NS",
  "New Brunswick": "NB",
  "New-Brunswick": "NB",
  Quebec: "QC",
  Ontario: "ON",
  Manitoba: "MB",
  Saskatchewan: "SK",
  Alberta: "AB",
  "British Columbia": "BC",
  Yukon: "YT",
  "Northwest Territories": "NT",
  Nunavut: "NU",
};

async function readTable() {
  const dir = mkdtempSync(join(tmpdir(), "statcan-"));
  try {
    const res = await fetch(`https://www150.statcan.gc.ca/n1/tbl/csv/${PID}-eng.zip`);
    if (!res.ok) throw new Error(`StatCan ${PID}: HTTP ${res.status}`);
    const zip = join(dir, `${PID}.zip`);
    writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
    const csv = execFileSync("unzip", ["-p", zip, `${PID}.csv`], {
      maxBuffer: 512 * 1024 * 1024,
    }).toString("utf8");
    return parseCsvRecords(csv);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The file's key for a StatCan DGUID: "c" + CMA/CA code, "p" + province and
 * CMA/CA code for one province's part of a two-province area, "s" + census
 * subdivision code for a town surveyed on its own. `metro`: a census
 * metropolitan area (S0503), not an agglomeration (S0504).
 */
function keyOf(dguid: string): { key: string; metro: boolean } | null {
  const m = /^\d{4}(S050[3-6]|A0005)(\d+)$/.exec(dguid);
  if (m) {
    const [, schema, code] = m;
    if (schema === "S0503" || schema === "S0504") {
      return { key: `c${code}`, metro: schema === "S0503" };
    }
    if (schema === "S0505" || schema === "S0506") return { key: `p${code}`, metro: false };
    return { key: `s${code}`, metro: false };
  }
  // A few towns come with a bare subdivision code.
  if (/^\d{7}$/.test(dguid)) return { key: `s${dguid}`, metro: false };
  return null;
}

/**
 * "Calgary, Alberta" → Calgary, AB. "Ottawa-Gatineau, Quebec part,
 * Ontario/Quebec" → Ottawa-Gatineau (Quebec part), QC. A two-province
 * area as a whole takes its first province.
 */
function placeOf(geo: string): { name: string; province: string } {
  const parts = geo.split(", ");
  const region = parts.at(-1)!;
  const part = parts.length > 2 && / part$/.test(parts[1]) ? parts[1] : null;
  const provinceName = part ? part.replace(/ part$/, "") : region.split("/")[0];
  const province = PROVINCES[provinceName];
  if (!province) throw new Error(`Unknown province in "${geo}"`);
  // The source spells one town "Sainte- Sophie".
  const base = parts[0].replace(/-\s+/g, "-");
  return { name: part ? `${base} (${part})` : base, province };
}

const rows = (await readTable()).filter(
  (r) => r["Type of structure"] === STRUCTURE,
);
const year = Math.max(...rows.map((r) => Number(r.REF_DATE)));
const latest = rows.filter((r) => Number(r.REF_DATE) === year);

type Entry = {
  key: string;
  name: string;
  province: string;
  rents: (number | null)[];
  metro: boolean;
};
const byKey = new Map<string, Entry>();
for (const r of latest) {
  const id = keyOf(r.DGUID);
  if (!id) throw new Error(`Unrecognised DGUID ${r.DGUID} (${r.GEO})`);
  const unit = UNITS.indexOf(r["Type of unit"] as (typeof UNITS)[number]);
  if (unit < 0) continue;
  let entry = byKey.get(id.key);
  if (!entry) {
    entry = { ...id, ...placeOf(r.GEO), rents: [null, null, null, null] };
    byKey.set(id.key, entry);
  }
  // "F": too unreliable to publish; blank or 0: not available.
  const value = Math.round(Number(r.VALUE || 0));
  entry.rents[unit] =
    r.STATUS !== "F" && Number.isFinite(value) && value > 0 ? value : null;
}

// Centres with no published rent at all are left out.
const entries = [...byKey.values()]
  .filter((e) => e.rents.some((v) => v !== null))
  .sort(
    (a, b) =>
      a.province.localeCompare(b.province) || a.name.localeCompare(b.name, "en"),
  );

const line = (e: Entry) =>
  `  [${JSON.stringify(e.key)}, ${JSON.stringify(e.name)}, ${JSON.stringify(e.province)}, ${e.rents
    .map((v) => (v === null ? "null" : String(v)))
    .join(", ")}, ${e.metro}],`;

writeFileSync(
  OUT,
  `// Generated from Statistics Canada table 34-10-0133-01 (CMHC Rental Market
// Survey, October ${year}): average rent of occupied units in purpose-built
// rental buildings (row and apartment, 3+ units). Values CMHC marked
// unreliable or suppressed are null. Do not edit by hand: run
// \`npm run data:rents\`.
//
// Key: "c" + census metropolitan area / agglomeration code (CMAUID),
// "p" + the provincial part of a two-province area (CMAPUID),
// "s" + census subdivision (CSDUID) for towns surveyed on their own.
// Values: [key, name, province, bachelor, 1 bed, 2 bed, 3+ bed, metro], where
// metro marks census metropolitan areas (100,000+ people).

export const CMHC_RENT_YEAR = ${year};

export const CMHC_RENTS: ReadonlyArray<
  readonly [string, string, string, number | null, number | null, number | null, number | null, boolean]
> = [
${entries.map(line).join("\n")}
];
`,
);
console.log(`Wrote ${entries.length} centres for ${year}.`);
