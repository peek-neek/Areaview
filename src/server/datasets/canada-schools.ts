// Public and Catholic K–12 schools outside Ontario into CanadaSchool.
//
// Source: Statistics Canada, Open Database of Educational Facilities v3.0.1
// (updated November 2025; Open Government Licence – Canada). A snapshot:
// schools opened since aren't in it. Ontario uses the ministry's file
// instead (datasets/ontario-schools.ts, with EQAO).
//
// About 1,400 records outside Ontario (mostly AB) come without
// coordinates. They're skipped: geocoding their addresses would use the
// paid Google Geocoding API, which this app no longer calls.
//
// Shared by `npm run data:canada-schools` and the Trigger.dev task (no
// "server-only" import).
import { unzipSync } from "fflate";
import type { Prisma } from "../../generated/prisma/client";
import { parseCsvRecords } from "../csv";
import { db } from "../db";
import { BULK_TRANSACTION, chunks } from "./bulk";

export const SOURCE_URL =
  "https://www150.statcan.gc.ca/n1/en/pub/37-26-0001/2022001/ODEF_v3.0.zip";
export const DATA_YEAR = "ODEF 3.0.1 (2025)";
export const CSV_NAME = /odef_v3_0_1\.csv$/i;
/**
 * v3 leaves some schools without coordinates (every one in the Northwest
 * Territories, many in Alberta); v2.1 placed most of them.
 */
const FALLBACK_URL =
  "https://www150.statcan.gc.ca/n1/en/pub/37-26-0001/2022001/ODEF_v2.1.zip";
const FALLBACK_CSV_NAME = /ODEF_v2_1\.csv$/;

/** A record in the shape the rules below read (v2.1's column names). */
type Row = Record<string, string>;

/** "POINT (-53.98 47.76)" → [lng, lat]. */
function pointOf(wkt: string | undefined): [string, string] {
  const m = /POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/i.exec(wkt ?? "");
  return m ? [m[1], m[2]] : ["", ""];
}

/** A v3 record under v2.1's column names, so the rules read either. */
export function fromV3(r: Row): Row {
  const [lng, lat] = pointOf(r.geometry);
  return {
    Index: r.unique_id,
    Facility_Name: r.facility_name,
    Facility_Type: r.facility_type,
    Authority_Name: r.authority_name,
    ISCED010: r.ISCED010,
    ISCED020: r.ISCED020,
    ISCED1: r.ISCED1,
    ISCED2: r.ISCED2,
    ISCED3: r.ISCED3,
    ISCED4Plus: r.ISCED4Plus,
    OLMS_Status: r.is_OLMS,
    Unit: "",
    Street_No: "",
    Street_Name: r.streetAddress,
    City: r.addressLocality,
    Prov_Terr: r.province_code,
    Postal_Code: r.postalCode,
    Longitude: lng,
    Latitude: lat,
  };
}

/** ".." is the source's "not available". */
const value = (v: string | undefined) => {
  const s = (v ?? "").trim();
  return s === "" || s === ".." ? null : s;
};
const coordinate = (v: string | undefined) => {
  const n = Number(value(v));
  return value(v) != null && Number.isFinite(n) && n !== 0 ? n : null;
};

// --- which records are public K–12 schools ----------------------------------

/**
 * Not a public or Catholic school: private and independent schools (as for
 * Ontario), post-secondary, pre-school programs, Québec building records
 * ("Installation"), government and alternative centres, and federally run
 * First Nations schools (which serve their communities, not a catchment).
 */
const EXCLUDED_TYPE =
  /private|privé|independent|ECS Private|installation|gouvernemental|Alternative Learning|^alternate$|First Nations|^band$|StrongStart|Universit|grades universitaires|College|Collège|Cégep|Post-Secondary|Technical|Nursing|Theological|Miscellaneous|day-care|Constituante|Regroupement|Siège social|distance ed|continuing ed|long term|youth custody|hospital/i;
const EXCLUDED_AUTHORITY = /INDEPENDENT SCHOOLS|NON-FUNDED|FIRST NATIONS|Private|Native/i;
/**
 * Programs listed as public schools that don't serve a catchment: online and
 * distance learning, outreach, hospital and treatment programs, adult and
 * continuing education (e.g. Vancouver's "Peak House", a youth program).
 * Not a bare "House": towns like 100 Mile House name real schools.
 */
const EXCLUDED_NAME =
  /\b(Online|Virtual|Distance|e-?Learning|Home ?School|Homeschool|Outreach|Alternate|Alternative|Hospital|Treatment|Custody|Peak House|Grimmon House|Adult|Continuing Education|Learning Centre|Learning Center|Correspondence)\b|à distance|éducation des adultes|formation professionnelle/i;

/** Levels from the name, for provinces that publish none (PEI, Nunavut). */
const SECONDARY_NAME = /\b(High|Secondary|Senior|Collegiate|Intermediate|Middle|Regional)\b|\bpolyvalente\b|\bsecondaire\b/i;
const ELEMENTARY_NAME = /\b(Elementary|Primary|Consolidated|Kindergarten)\b|\bprimaire\b|\bélémentaire\b/i;

function levels(r: Row) {
  const flags = ["ISCED1", "ISCED2", "ISCED3"].map((k) => value(r[k]));
  if (flags.some((f) => f != null)) {
    const elementary = r.ISCED1 === "1";
    // Junior highs (lower secondary only) count as secondary.
    const secondary = r.ISCED3 === "1" || (r.ISCED2 === "1" && !elementary);
    return { elementary, secondary };
  }
  // No levels published: infer from the name; a plain "School" is often a
  // small community's only (K–12) school, so it counts as both.
  const name = r.Facility_Name ?? "";
  const secondary = SECONDARY_NAME.test(name);
  const elementary = ELEMENTARY_NAME.test(name);
  if (!secondary && !elementary) return { elementary: true, secondary: true };
  return { elementary, secondary };
}

// --- language and type -------------------------------------------------------

const FRENCH_AUTHORITY =
  /francophone|Conseil scolaire|Commission scolaire|scolaire acadien|^DSF\b|District scolaire|\bCSF\b|Centre de services scolaire/i;
const CATHOLIC = /Catholic|Separate|RCSSD|catholique|\bYCS\b/i;
const ENGLISH_NAME =
  /\b(School|Elementary|High|Intermediate|Academy|Collegiate|Primary|Secondary|Community|Junior|Senior)\b/i;

/**
 * OLMS_Status flags official-language-minority schools: French outside
 * Québec, English inside it. Board names fill gaps (BC rarely has them).
 */
function language(r: Row): "English" | "French" {
  const authority = r.Authority_Name ?? "";
  const minority = r.OLMS_Status === "1";
  if (r.Prov_Terr === "QC") {
    // A few French boards' schools carry the minority flag by mistake.
    const english =
      (minority && !/Centre de services scolaire/i.test(authority)) ||
      /School Board/i.test(authority) ||
      (value(authority) == null &&
        ENGLISH_NAME.test(r.Facility_Name ?? "") &&
        !/^[ÉE]cole/i.test(r.Facility_Name ?? ""));
    return english ? "English" : "French";
  }
  return minority ||
    r.Facility_Type === "Francophone" ||
    FRENCH_AUTHORITY.test(authority)
    ? "French"
    : "English";
}

const schoolType = (r: Row): "Public" | "Catholic" =>
  CATHOLIC.test(r.Authority_Name ?? "") ||
  r.Facility_Type === "Separate" ||
  r.Facility_Type === "Catholic"
    ? "Catholic"
    : "Public";

// --- import ----------------------------------------------------------------------

export async function downloadCsv(url: string, csvName: RegExp, encoding: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`School data download failed: HTTP ${res.status}`);
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
  const name = Object.keys(files).find((f) => csvName.test(f));
  if (!name) throw new Error("School data: CSV not found in the ZIP");
  return new TextDecoder(encoding).decode(files[name]);
}

const placeKey = (province: string, name: string) =>
  `${province}|${name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")}`;

/**
 * Coordinates by province and school name from v2.1 records (Windows-1252
 * CSV), for v3 records without them. A name used twice in a province is
 * left out: it can't say which school is which.
 */
export function fallbackCoordinates(rows: Row[]) {
  const found = new Map<string, [number, number] | null>();
  for (const r of rows) {
    const lat = coordinate(r.Latitude);
    const lng = coordinate(r.Longitude);
    if (lat == null || lng == null || !value(r.Facility_Name)) continue;
    const key = placeKey(r.Prov_Terr, r.Facility_Name);
    found.set(key, found.has(key) ? null : [lat, lng]);
  }
  return found;
}

/** The public K–12 schools outside Ontario among the source's records. */
export function canadaSchoolsFrom(
  rows: Row[],
  fallback: Map<string, [number, number] | null> = new Map(),
) {
  const seen = new Set<string>();
  const skipped = { notSchool: 0, notLocated: 0, duplicate: 0 };
  const candidates: { row: Row; lat: number | null; lng: number | null }[] = [];
  for (const row of rows) {
    if (row.Prov_Terr === "ON" || !value(row.Prov_Terr)) continue;
    const { elementary, secondary } = levels(row);
    if (
      (!elementary && !secondary) ||
      EXCLUDED_TYPE.test(row.Facility_Type ?? "") ||
      EXCLUDED_AUTHORITY.test(row.Authority_Name ?? "") ||
      EXCLUDED_NAME.test(row.Facility_Name ?? "")
    ) {
      skipped.notSchool++;
      continue;
    }
    let lat = coordinate(row.Latitude);
    let lng = coordinate(row.Longitude);
    if (lat == null || lng == null) {
      const borrowed = fallback.get(placeKey(row.Prov_Terr, row.Facility_Name ?? ""));
      if (borrowed) [lat, lng] = borrowed;
    }
    candidates.push({ row, lat, lng });
  }

  const schools: Prisma.CanadaSchoolCreateManyInput[] = [];
  // Only schools the source places itself: addresses aren't geocoded (a
  // paid Google API), so rows without coordinates are skipped.
  for (const { row, lat: latitude, lng: longitude } of candidates) {
    if (latitude == null || longitude == null) {
      skipped.notLocated++;
      continue;
    }
    const name = value(row.Facility_Name);
    const dedupe = `${name?.toLowerCase()}|${latitude.toFixed(3)}|${longitude.toFixed(3)}`;
    if (!name || seen.has(dedupe)) {
      skipped.duplicate++;
      continue;
    }
    seen.add(dedupe);
    const street = [value(row.Unit), value(row.Street_No), value(row.Street_Name)]
      .filter(Boolean)
      .join(" ");
    schools.push({
      id: row.Index,
      name,
      boardName: value(row.Authority_Name),
      type: schoolType(row),
      language: language(row),
      ...levels(row),
      street: street || null,
      city: value(row.City),
      province: row.Prov_Terr,
      postalCode: value(row.Postal_Code),
      latitude,
      longitude,
      geocoded: false,
      approximate: false,
      dataYear: DATA_YEAR,
    });
  }
  return { schools, skipped };
}

/**
 * Replaces CanadaSchool with the source's public K–12 schools outside
 * Ontario (given CSV text, or downloaded). All or nothing.
 */
export async function importCanadaSchools(csvText?: string) {
  const [current, older] = await Promise.all([
    csvText ?? downloadCsv(SOURCE_URL, CSV_NAME, "utf-8"),
    downloadCsv(FALLBACK_URL, FALLBACK_CSV_NAME, "windows-1252"),
  ]);
  const rows = parseCsvRecords(current).map(fromV3);
  const fallback = fallbackCoordinates(parseCsvRecords(older));
  const { schools, skipped } = canadaSchoolsFrom(rows, fallback);
  if (schools.length === 0) {
    throw new Error("The school file had no usable rows; kept the existing data.");
  }

  await db.$transaction(
    async (tx) => {
      await tx.canadaSchool.deleteMany();
      // In slices: one huge INSERT needs too much memory on a small machine.
      for (const slice of chunks(schools)) {
        await tx.canadaSchool.createMany({ data: slice });
      }
    },
    BULK_TRANSACTION,
  );
  return {
    imported: schools.length,
    skipped,
    dataYear: DATA_YEAR,
  };
}
