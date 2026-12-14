// Refreshes the bundled neighbourhood crime counts for cities whose police
// publish incident-level open data (Toronto's rates are read live instead):
//
//   npm run data:neighbourhood-crime
//
// Writes src/server/datasets/neighbourhood-crime.json: for each city, the
// complete years (up to six), the crime categories, and per neighbourhood
// its boundary (simplified to ~5 m), population and yearly counts.
//
// Sources (all open data):
//   Vancouver  VPD GeoDASH crime data (CSV), City of Vancouver local areas
//   Edmonton   EPS Community Safety Data Portal (incident points), City of
//              Edmonton neighbourhoods with 2019 municipal census population
//   Winnipeg   WPS crime map data (CSV), City of Winnipeg neighbourhoods
//   Ottawa     OPS criminal offences, Ottawa Neighbourhood Study (Gen 3)
// Populations other than Edmonton's sum the 2021 census dissemination areas
// (Statistics Canada, via Esri Canada) whose centres fall in each area.
// Needs the `unzip` command (macOS/Linux).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseCsvRecords } from "../src/server/csv";
import {
  type CityCrime,
  type CrimeCategory,
  type CrimeNeighbourhood,
  inRings,
} from "../src/server/neighbourhood-crime";

const OUT = new URL(
  "../src/server/datasets/neighbourhood-crime.json",
  import.meta.url,
);
const YEARS = 6;
/** Douglas–Peucker tolerance for boundaries, in degrees (~5 m). */
const SIMPLIFY = 0.00005;
const THIS_YEAR = new Date().getFullYear();

const DA_LAYER =
  "https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/Canadian_Population_and_Dwelling_Counts_2021/FeatureServer/3";
const CENSUS_POPULATION = "Statistics Canada, 2021 Census (dissemination areas)";

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

async function fetchOk(url: string, init?: RequestInit, tries = 4): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(180_000) });
      if (res.ok) return res;
      if (attempt >= tries || res.status < 500) {
        throw new Error(`${url}: HTTP ${res.status}`);
      }
    } catch (error) {
      if (attempt >= tries) throw error;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

type Attrs = Record<string, string | number | null>;
type EsriFeature = {
  attributes: Attrs;
  geometry?: { rings?: number[][][]; x?: number; y?: number };
};

async function arcgisQuery(layer: string, params: Record<string, string>) {
  const res = await fetchOk(`${layer}/query`, {
    method: "POST",
    body: new URLSearchParams({ f: "json", ...params }),
  });
  const json = (await res.json()) as {
    features?: EsriFeature[];
    exceededTransferLimit?: boolean;
    error?: { message: string };
  };
  if (json.error) throw new Error(`${layer}: ${json.error.message}`);
  return json;
}

/** Every feature matching `params`, page by page. */
async function arcgisAll(layer: string, params: Record<string, string>, pageSize = 2000) {
  const all: EsriFeature[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const page = await arcgisQuery(layer, {
      outSR: "4326",
      orderByFields: "OBJECTID",
      ...params,
      resultOffset: String(offset),
      resultRecordCount: String(pageSize),
    });
    all.push(...(page.features ?? []));
    if (!page.exceededTransferLimit && (page.features?.length ?? 0) < pageSize) {
      return all;
    }
  }
}

async function readZippedCsv(url: string, entry: string) {
  const dir = mkdtempSync(join(tmpdir(), "crime-"));
  try {
    const zip = join(dir, "data.zip");
    writeFileSync(zip, Buffer.from(await (await fetchOk(url)).arrayBuffer()));
    const csv = execFileSync("unzip", ["-p", zip, entry], {
      maxBuffer: 1024 * 1024 * 1024,
    }).toString("utf8");
    return parseCsvRecords(csv);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

type Ring = [number, number][];

function simplify(ring: Ring, tolerance: number): Ring {
  if (ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack: [number, number][] = [[0, ring.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = ring[a];
    const [bx, by] = ring[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = ring[i];
      const d = len === 0
        ? Math.hypot(px - ax, py - ay)
        : Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (worst > tolerance) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  const out = ring.filter((_, i) => keep[i]);
  return out.length >= 4 ? out : ring;
}

const round5 = (n: number) => Math.round(n * 1e5) / 1e5;
const flatRing = (ring: Ring) =>
  simplify(ring, SIMPLIFY).flatMap(([x, y]) => [round5(x), round5(y)]);

/** GeoJSON Polygon / MultiPolygon → rings. */
function geojsonRings(geometry: { type: string; coordinates: unknown }): Ring[] {
  if (geometry.type === "Polygon") return geometry.coordinates as Ring[];
  if (geometry.type === "MultiPolygon") {
    return (geometry.coordinates as Ring[][]).flat();
  }
  return [];
}

/** Centre of a polygon's largest ring (vertex average: fine for small DAs). */
function centre(rings: Ring[]): [number, number] | null {
  const ring = rings.reduce<Ring | null>(
    (best, r) => (!best || r.length > best.length ? r : best),
    null,
  );
  if (!ring?.length) return null;
  const pts = ring.slice(0, -1);
  return [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
  ];
}

type Area = { name: string; rings: number[][]; box: [number, number, number, number] };

/** "BEACON HILL SOUTH - MCARTHUR" → "Beacon Hill South - McArthur"; mixed case is kept. */
function titleCase(name: string) {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s\-/(.])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\bMc([a-z])/g, (_, a: string) => `Mc${a.toUpperCase()}`)
    .replace(/\b(Ii|Iii|Iv)\b/g, (r) => r.toUpperCase());
}

function area(name: string, rings: Ring[]): Area {
  const flat = rings.map(flatRing).filter((r) => r.length >= 8);
  let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of flat) {
    for (let i = 0; i < r.length; i += 2) {
      w = Math.min(w, r[i]);
      e = Math.max(e, r[i]);
      s = Math.min(s, r[i + 1]);
      n = Math.max(n, r[i + 1]);
    }
  }
  return { name, rings: flat, box: [w, s, e, n] };
}

function areaAt(areas: Area[], x: number, y: number) {
  return areas.find(
    (a) =>
      x >= a.box[0] && x <= a.box[2] && y >= a.box[1] && y <= a.box[3] &&
      inRings(a.rings, x, y),
  );
}

function bboxOf(areas: Area[]): CityCrime["bbox"] {
  return [
    Math.min(...areas.map((a) => a.box[0])),
    Math.min(...areas.map((a) => a.box[1])),
    Math.max(...areas.map((a) => a.box[2])),
    Math.max(...areas.map((a) => a.box[3])),
  ];
}

/** 2021 census population per area: dissemination areas by their centre. */
async function censusPopulation(areas: Area[]) {
  const [w, s, e, n] = bboxOf(areas);
  const das = await arcgisAll(DA_LAYER, {
    where: "1=1",
    geometry: `${w},${s},${e},${n}`,
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "OBJECTID,Population2021",
    returnGeometry: "true",
    maxAllowableOffset: "0.0005",
  });
  const totals = new Map<string, number>();
  for (const da of das) {
    const pop = Number(da.attributes.Population2021);
    const c = da.geometry?.rings && centre(da.geometry.rings as Ring[]);
    if (!pop || !c) continue;
    const hit = areaAt(areas, c[0], c[1]);
    if (hit) totals.set(hit.name, (totals.get(hit.name) ?? 0) + pop);
  }
  return totals;
}

// ---------------------------------------------------------------------------
// Counting
// ---------------------------------------------------------------------------

/** "St. Vital" / "Byward Market" → "st vital" / "byward market". */
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

class Tally {
  /** area name → category → year → count */
  private counts = new Map<string, Map<string, Map<number, number>>>();
  /** year → months seen */
  readonly months = new Map<number, Set<number>>();

  add(name: string, category: string, year: number, n = 1, month?: number) {
    const byCat = this.counts.get(name) ?? new Map();
    this.counts.set(name, byCat);
    const byYear = byCat.get(category) ?? new Map();
    byCat.set(category, byYear);
    byYear.set(year, (byYear.get(year) ?? 0) + n);
    if (month != null) {
      const seen = this.months.get(year) ?? new Set();
      this.months.set(year, seen);
      seen.add(month);
    }
  }

  get(name: string, category: string, year: number) {
    return this.counts.get(name)?.get(category)?.get(year) ?? 0;
  }

  get yearsWithData() {
    const years = new Set<number>();
    for (const byCat of this.counts.values()) {
      for (const byYear of byCat.values()) for (const y of byYear.keys()) years.add(y);
    }
    return years;
  }
}

/**
 * The last YEARS calendar years up to the latest complete one. A year with
 * no data at all inside that span (VPD skipped 2022) gets nulls.
 */
function pickYears(tally: Tally, complete: (year: number) => boolean) {
  const present = [...tally.yearsWithData].filter((y) => y < THIS_YEAR && complete(y));
  const latest = Math.max(...present);
  return Array.from({ length: YEARS }, (_, i) => latest - YEARS + 1 + i).filter(
    (y) => y >= Math.min(...tally.yearsWithData),
  );
}

function build(
  meta: Omit<CityCrime, "years" | "categories" | "bbox" | "neighbourhoods">,
  categories: CrimeCategory[],
  areas: Area[],
  populations: Map<string, number>,
  tally: Tally,
  years: number[],
): CityCrime {
  const present = tally.yearsWithData;
  const neighbourhoods: CrimeNeighbourhood[] = areas.map((a) => ({
    name: a.name,
    population: populations.get(a.name) ?? null,
    rings: a.rings,
    counts: Object.fromEntries(
      categories.map((c) => [
        c.id,
        years.map((y) => (present.has(y) ? tally.get(a.name, c.id, y) : null)),
      ]),
    ),
  }));
  return {
    ...meta,
    years,
    categories,
    bbox: bboxOf(areas),
    neighbourhoods: neighbourhoods.sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** Counts incident points per area, category and year. */
async function countPoints(
  city: string,
  layer: string,
  areas: Area[],
  types: Record<string, CrimeCategory>,
  { where, typeField, yearField }: { where: string; typeField: string; yearField: string },
) {
  const points = await arcgisAll(layer, {
    where,
    outFields: `${typeField},${yearField}`,
    returnGeometry: "true",
  });
  const tally = new Tally();
  let outside = 0;
  for (const p of points) {
    const cat = types[String(p.attributes[typeField])];
    const { x, y } = p.geometry ?? {};
    if (!cat || x == null || y == null) continue;
    const hit = areaAt(areas, x, y);
    if (hit) tally.add(hit.name, cat.id, Number(p.attributes[yearField]));
    else outside++;
  }
  console.log(`  ${city}: ${points.length} incidents, ${outside} outside neighbourhoods`);
  return tally;
}

/** Matches crime-data area names to boundary names; reports misses. */
function matcher(city: string, areas: Area[], aliases: Record<string, string> = {}) {
  const byNorm = new Map(areas.map((a) => [norm(a.name), a.name]));
  const missed = new Map<string, number>();
  return {
    match(name: string, n = 1) {
      const key = norm(aliases[name] ?? name);
      const hit = byNorm.get(key);
      if (!hit) missed.set(name, (missed.get(name) ?? 0) + n);
      return hit;
    },
    report() {
      const top = [...missed].sort((a, b) => b[1] - a[1]).slice(0, 12);
      if (top.length) {
        console.log(`  ${city}: unmatched names`, Object.fromEntries(top));
      }
    },
  };
}

const C = {
  breakEnter: { id: "breakEnter", label: "Break and enter" },
  vehicleTheft: { id: "vehicleTheft", label: "Vehicle theft" },
  theftFromVehicle: { id: "theftFromVehicle", label: "Theft from vehicles" },
  theftOver: { id: "theftOver", label: "Theft over $5,000" },
  bikeTheft: { id: "bikeTheft", label: "Bike theft" },
  assault: { id: "assault", label: "Assault" },
  personOffences: { id: "personOffences", label: "Offences against a person" },
  robbery: { id: "robbery", label: "Robbery" },
  sexualAssault: { id: "sexualAssault", label: "Sexual offences" },
  firearms: { id: "firearms", label: "Firearm offences" },
  homicide: { id: "homicide", label: "Homicide" },
} satisfies Record<string, CrimeCategory>;

// ---------------------------------------------------------------------------
// Vancouver
// ---------------------------------------------------------------------------

async function vancouver(): Promise<CityCrime> {
  const res = await fetchOk(
    "https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/local-area-boundary/exports/geojson",
  );
  const geo = (await res.json()) as {
    features: { properties: { name: string }; geometry: { type: string; coordinates: unknown } }[];
  };
  const areas = geo.features.map((f) => area(f.properties.name, geojsonRings(f.geometry)));

  // VPD groups some incidents outside the 22 local areas (Stanley Park,
  // Musqueam); they're left out, as is the City's own "Downtown" naming.
  const types: Record<string, CrimeCategory> = {
    "Break and Enter Commercial": C.breakEnter,
    "Break and Enter Residential/Other": C.breakEnter,
    "Theft of Vehicle": C.vehicleTheft,
    "Theft from Vehicle": C.theftFromVehicle,
    "Theft of Bicycle": C.bikeTheft,
    "Offence Against a Person": C.personOffences,
    Homicide: C.homicide,
  };
  const rows = await readZippedCsv(
    "https://geodash.vpd.ca/opendata/crimedata_download/AllNeighbourhoods_AllYears/crimedata_csv_AllNeighbourhoods_AllYears.zip",
    "crimedata_csv_AllNeighbourhoods_AllYears.csv",
  );
  const names = matcher("Vancouver", areas, { "Central Business District": "Downtown" });
  const tally = new Tally();
  for (const r of rows) {
    const cat = types[r.TYPE];
    if (!cat || !r.NEIGHBOURHOOD) continue;
    const name = names.match(r.NEIGHBOURHOOD);
    if (name) tally.add(name, cat.id, Number(r.YEAR), 1, Number(r.MONTH));
  }
  names.report();
  const years = pickYears(tally, (y) => tally.months.get(y)?.has(12) ?? false);
  return build(
    {
      city: "Vancouver",
      province: "BC",
      source: "Vancouver Police Department",
      populationSource: CENSUS_POPULATION,
    },
    [C.breakEnter, C.vehicleTheft, C.theftFromVehicle, C.bikeTheft, C.personOffences, C.homicide],
    areas,
    await censusPopulation(areas),
    tally,
    years,
  );
}

// ---------------------------------------------------------------------------
// Edmonton
// ---------------------------------------------------------------------------

async function edmonton(): Promise<CityCrime> {
  const hoods = await arcgisAll(
    "https://services9.arcgis.com/pkzvt2xlZJnPgk1Z/arcgis/rest/services/Neighbourhoods_Population/FeatureServer/0",
    { where: "1=1", outFields: "NAME,F2019_Pop", returnGeometry: "true", orderByFields: "FID" },
  );
  const areas: Area[] = [];
  const populations = new Map<string, number>();
  for (const h of hoods) {
    const name = String(h.attributes.NAME ?? "").trim();
    if (!name || !h.geometry?.rings) continue;
    const pretty = titleCase(name);
    areas.push(area(pretty, h.geometry.rings as Ring[]));
    const pop = Number(h.attributes.F2019_Pop);
    if (Number.isFinite(pop)) populations.set(pretty, pop);
  }

  const types: Record<string, CrimeCategory> = {
    "Break and Enter Commercial": C.breakEnter,
    "Break and Enter Residential": C.breakEnter,
    "Theft of Motor Vehicle": C.vehicleTheft,
    "Theft Over $5000": C.theftOver,
    Assault: C.assault,
    "Robbery Commercial": C.robbery,
    "Robbery Personal": C.robbery,
    Homicide: C.homicide,
  };
  const layer =
    "https://services9.arcgis.com/pkzvt2xlZJnPgk1Z/arcgis/rest/services/Historic_Occurrences_CSDP/FeatureServer/0";
  const inList = Object.keys(types).map((t) => `'${t.replace(/'/g, "''")}'`).join(",");
  // Which years run to December (the portal keeps a rolling window).
  const decembers = await arcgisQuery(layer, {
    where: "Reported_Month=12",
    groupByFieldsForStatistics: "Reported_Year",
    outStatistics: JSON.stringify([
      { statisticType: "count", onStatisticField: "OBJECTID", outStatisticFieldName: "n" },
    ]),
  });
  const complete = new Set(
    (decembers.features ?? []).map((f) => Number(f.attributes.Reported_Year)),
  );
  const tally = await countPoints("Edmonton", layer, areas, types, {
    where: `Occurrence_Type_Group IN (${inList})`,
    typeField: "Occurrence_Type_Group",
    yearField: "Reported_Year",
  });
  const years = pickYears(tally, (y) => complete.has(y));
  return build(
    {
      city: "Edmonton",
      province: "AB",
      source: "Edmonton Police Service",
      populationSource: "City of Edmonton, 2019 municipal census",
    },
    [C.breakEnter, C.vehicleTheft, C.theftOver, C.assault, C.robbery, C.homicide],
    areas,
    populations,
    tally,
    years,
  );
}

// ---------------------------------------------------------------------------
// Winnipeg
// ---------------------------------------------------------------------------

async function winnipeg(): Promise<CityCrime> {
  const res = await fetchOk(
    "https://data.winnipeg.ca/resource/8k6x-xxsy.geojson?$limit=5000",
  );
  const geo = (await res.json()) as {
    features: { properties: { name: string }; geometry: { type: string; coordinates: unknown } }[];
  };
  const areas = geo.features.map((f) => area(f.properties.name.trim(), geojsonRings(f.geometry)));

  const types: Record<string, CrimeCategory> = {
    "Break & Enter": C.breakEnter,
    "Motor Vehicle Thefts": C.vehicleTheft,
    "Theft $5,000 or under from Motor Vehicle": C.theftFromVehicle,
    "Theft over $5,000 from Motor Vehicle": C.theftFromVehicle,
    "Theft over $5,000 (non-motor vehicle)": C.theftOver,
    "Assault - Level 1": C.assault,
    "Assault - Level 2": C.assault,
    "Assault - Level 3": C.assault,
    "All Other Assaults": C.assault,
    Robbery: C.robbery,
    "Sexual Assault - Level 1": C.sexualAssault,
    "Sexual Assault - Level 2": C.sexualAssault,
    "Sexual Assault - Level 3": C.sexualAssault,
    "Firearms Offences (use, discharge, point)": C.firearms,
    Homicide: C.homicide,
  };
  const csv = await (
    await fetchOk(
      "https://www.arcgis.com/sharing/rest/content/items/d920a305d0024913a64e61ee1ef1d2a3/data",
    )
  ).text();
  const names = matcher("Winnipeg", areas);
  const tally = new Tally();
  for (const r of parseCsvRecords(csv)) {
    const cat = types[r.wpsrepcat_inc];
    if (!cat || !r.Neighbourhood) continue;
    const n = Number(r.count_stats) || 1;
    const name = names.match(r.Neighbourhood, n);
    if (name) tally.add(name, cat.id, Number(r.year), n, Number(r.month));
  }
  names.report();
  const years = pickYears(tally, (y) => tally.months.get(y)?.has(12) ?? false);
  return build(
    {
      city: "Winnipeg",
      province: "MB",
      source: "Winnipeg Police Service",
      populationSource: CENSUS_POPULATION,
    },
    [
      C.breakEnter,
      C.vehicleTheft,
      C.theftFromVehicle,
      C.theftOver,
      C.assault,
      C.robbery,
      C.sexualAssault,
      C.firearms,
      C.homicide,
    ],
    areas,
    await censusPopulation(areas),
    tally,
    years,
  );
}

// ---------------------------------------------------------------------------
// Ottawa
// ---------------------------------------------------------------------------

async function ottawa(): Promise<CityCrime> {
  const hoods = await arcgisAll(
    "https://services.arcgis.com/G6F8XLCl5KtAlZ2G/arcgis/rest/services/GEN3_OTT_1_3_3/FeatureServer/0",
    { where: "1=1", outFields: "ONS_Name", returnGeometry: "true", orderByFields: "FID" },
  );
  const areas = hoods
    .filter((h) => h.attributes.ONS_Name && h.geometry?.rings)
    .map((h) => area(titleCase(String(h.attributes.ONS_Name).trim()), h.geometry!.rings as Ring[]));

  const types: Record<string, CrimeCategory> = {
    "Break and Enter": C.breakEnter,
    "Theft - Motor Vehicle": C.vehicleTheft,
    "Theft Over $5000": C.theftOver,
    Assaults: C.assault,
    "Violations Causing Death": C.homicide,
  };
  const layer =
    "https://services7.arcgis.com/2vhcNzw0NfUwAD3d/arcgis/rest/services/Criminal_Offences_Open_Data/FeatureServer/0";
  // The offences carry the older (Gen 2) neighbourhood names, so they're
  // placed in today's Gen 3 neighbourhoods by location instead. OPS
  // publishes whole years once a year, and sexual offences without a
  // location (so they can't be counted by neighbourhood).
  const first = THIS_YEAR - 1 - YEARS;
  const inList = Object.keys(types).map((t) => `'${t}'`).join(",");
  const tally = await countPoints("Ottawa", layer, areas, types, {
    where: `YEAR>${first} AND OFF_CATEG IN (${inList})`,
    typeField: "OFF_CATEG",
    yearField: "YEAR",
  });
  const years = pickYears(tally, () => true);
  return build(
    {
      city: "Ottawa",
      province: "ON",
      source: "Ottawa Police Service",
      populationSource: CENSUS_POPULATION,
    },
    [C.breakEnter, C.vehicleTheft, C.theftOver, C.assault, C.homicide],
    areas,
    await censusPopulation(areas),
    tally,
    years,
  );
}

// ---------------------------------------------------------------------------

const cities: CityCrime[] = [];
for (const [name, load] of [
  ["Vancouver", vancouver],
  ["Edmonton", edmonton],
  ["Winnipeg", winnipeg],
  ["Ottawa", ottawa],
] as const) {
  console.log(`${name}…`);
  const city = await load();
  const counted = city.neighbourhoods.filter((n) =>
    Object.values(n.counts).some((c) => c.some((v) => v)),
  ).length;
  const withPop = city.neighbourhoods.filter((n) => n.population).length;
  console.log(
    `  ${city.neighbourhoods.length} neighbourhoods (${counted} with incidents, ${withPop} with population), ${city.years[0]}–${city.years.at(-1)}`,
  );
  cities.push(city);
}

writeFileSync(
  OUT,
  `${JSON.stringify({ fetchedAt: new Date().toISOString().slice(0, 10), cities })}\n`,
);
console.log(`Wrote ${OUT.pathname}`);
