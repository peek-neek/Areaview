// School catchments: which schools a home is assigned to.
//
// Two layers of help, both free:
//   1. Boards that publish their attendance boundaries as open map layers
//      (CATCHMENT_SOURCES): we ask the layer which polygon the home is in and
//      show the assigned schools.
//   2. Everywhere else (and to confirm): the board's own "find your school"
//      tool (BOARD_LOCATORS), matched to the boards in the report's schools.
//
// Pure data and parsing: the fetch lives in src/server/school-catchments.ts.

export type CatchmentLevel = "Elementary" | "Middle" | "Secondary";

export const CATCHMENT_LEVELS: CatchmentLevel[] = ["Elementary", "Middle", "Secondary"];

/** What each level is called on screen. "Middle" covers junior high too. */
export const LEVEL_LABEL: Record<CatchmentLevel, string> = {
  Elementary: "Elementary",
  Middle: "Middle / junior high",
  Secondary: "Secondary",
};

export type CatchmentSchool = {
  name: string;
  level: CatchmentLevel;
  /** "JK–5", "9–12". Null when the board doesn't say. */
  grades: string | null;
  website: string | null;
  /** The board's own note, e.g. "Temporary attendance area". */
  note: string | null;
};

export type BoardLocator = {
  id: string;
  /** Full name, as families know it. */
  name: string;
  /** "TDSB". */
  short: string;
  province: string;
  /** City or region served, for the public directory. */
  area: string;
  kind: "Public" | "Catholic";
  /** The board's "find your school by address" page. */
  url: string;
  /** Board names as our school lists spell them (lowercase). */
  boards?: string[];
  /** Municipalities served, for lists without board names (BC). */
  cities?: string[];
};

/**
 * Official school-finder pages, largest boards first within each province.
 * Board names match the Ontario ministry list (School.boardName) and
 * Statistics Canada's list (CanadaSchool.boardName); BC's list has no board
 * names, so BC boards match by municipality.
 */
export const BOARD_LOCATORS: BoardLocator[] = [
  // Ontario
  { id: "tdsb", name: "Toronto District School Board", short: "TDSB", province: "ON", area: "Toronto", kind: "Public", url: "https://www.tdsb.on.ca/Find-your/School/By-Home-Address", boards: ["toronto dsb"], cities: ["toronto", "north york", "scarborough", "etobicoke", "east york", "york"] },
  { id: "tcdsb", name: "Toronto Catholic District School Board", short: "TCDSB", province: "ON", area: "Toronto", kind: "Catholic", url: "https://www.tcdsb.org/page/school-locator/", boards: ["toronto cdsb"], cities: ["toronto", "north york", "scarborough", "etobicoke", "east york", "york"] },
  { id: "pdsb", name: "Peel District School Board", short: "PDSB", province: "ON", area: "Mississauga, Brampton and Caledon", kind: "Public", url: "https://www.peelschools.org/school-finder", boards: ["peel dsb"], cities: ["mississauga", "brampton", "caledon"] },
  { id: "dpcdsb", name: "Dufferin-Peel Catholic District School Board", short: "DPCDSB", province: "ON", area: "Mississauga, Brampton, Caledon and Dufferin", kind: "Catholic", url: "https://www.dpcdsb.org/schools/school-directory", boards: ["dufferin-peel cdsb"], cities: ["mississauga", "brampton", "caledon", "orangeville"] },
  { id: "yrdsb", name: "York Region District School Board", short: "YRDSB", province: "ON", area: "York Region", kind: "Public", url: "https://schoollocator.yrdsb.ca/", boards: ["york region dsb"], cities: ["markham", "vaughan", "richmond hill", "newmarket", "aurora", "king", "east gwillimbury", "georgina", "whitchurch-stouffville", "stouffville"] },
  { id: "ycdsb", name: "York Catholic District School Board", short: "YCDSB", province: "ON", area: "York Region", kind: "Catholic", url: "https://locator.ycdsb.ca/", boards: ["york cdsb"], cities: ["markham", "vaughan", "richmond hill", "newmarket", "aurora", "king", "east gwillimbury", "georgina", "whitchurch-stouffville", "stouffville"] },
  { id: "ocdsb", name: "Ottawa-Carleton District School Board", short: "OCDSB", province: "ON", area: "Ottawa", kind: "Public", url: "https://www.ocdsb.ca/our-schools/school-locator", boards: ["ottawa-carleton dsb"], cities: ["ottawa", "nepean", "kanata", "orleans"] },
  { id: "ocsb", name: "Ottawa Catholic School Board", short: "OCSB", province: "ON", area: "Ottawa", kind: "Catholic", url: "https://www.ocsb.ca/our-schools/", boards: ["ottawa csb"], cities: ["ottawa", "nepean", "kanata", "orleans"] },
  { id: "ddsb", name: "Durham District School Board", short: "DDSB", province: "ON", area: "Durham Region", kind: "Public", url: "https://www.ddsb.ca/schools/find-my-school/", boards: ["durham dsb"], cities: ["oshawa", "whitby", "ajax", "pickering", "clarington", "courtice", "bowmanville", "uxbridge", "scugog", "brock"] },
  { id: "dcdsb", name: "Durham Catholic District School Board", short: "DCDSB", province: "ON", area: "Durham Region", kind: "Catholic", url: "https://www.dcdsb.ca/our-schools/find-my-local-catholic-school/", boards: ["durham cdsb"], cities: ["oshawa", "whitby", "ajax", "pickering", "clarington", "courtice", "bowmanville", "uxbridge", "scugog", "brock"] },
  { id: "hdsb", name: "Halton District School Board", short: "HDSB", province: "ON", area: "Halton Region", kind: "Public", url: "https://www.hdsb.ca/schools/find-local-school/", boards: ["halton dsb"], cities: ["oakville", "burlington", "milton", "halton hills", "georgetown", "acton"] },
  { id: "hcdsb", name: "Halton Catholic District School Board", short: "HCDSB", province: "ON", area: "Halton Region", kind: "Catholic", url: "https://schoolplanning.hcdsb.org/find-your-school/", boards: ["halton cdsb"], cities: ["oakville", "burlington", "milton", "halton hills", "georgetown", "acton"] },
  { id: "hwdsb", name: "Hamilton-Wentworth District School Board", short: "HWDSB", province: "ON", area: "Hamilton", kind: "Public", url: "https://www.hwdsb.on.ca/find-school", boards: ["hamilton-wentworth dsb"], cities: ["hamilton", "stoney creek", "ancaster", "dundas", "waterdown", "flamborough", "glanbrook"] },
  { id: "hwcdsb", name: "Hamilton-Wentworth Catholic District School Board", short: "HWCDSB", province: "ON", area: "Hamilton", kind: "Catholic", url: "https://www.hwcdsb.ca/school_life/school/school_locator_boundaries", boards: ["hamilton-wentworth cdsb"], cities: ["hamilton", "stoney creek", "ancaster", "dundas", "waterdown", "flamborough", "glanbrook"] },
  { id: "wrdsb", name: "Waterloo Region District School Board", short: "WRDSB", province: "ON", area: "Kitchener, Waterloo and Cambridge", kind: "Public", url: "https://www.wrdsb.ca/planning/school-boundary-and-location-maps/", boards: ["waterloo region dsb"], cities: ["kitchener", "waterloo", "cambridge", "woolwich", "elmira", "wilmot", "wellesley", "north dumfries"] },
  { id: "tvdsb", name: "Thames Valley District School Board", short: "TVDSB", province: "ON", area: "London and area", kind: "Public", url: "https://www.tvdsb.ca/schools/find-my-local-school/", boards: ["thames valley dsb"], cities: ["london", "st. thomas", "woodstock", "strathroy"] },
  { id: "ldcsb", name: "London District Catholic School Board", short: "LDCSB", province: "ON", area: "London and area", kind: "Catholic", url: "https://www.ldcsb.ca/apps/pages/index.jsp?uREC_ID=1076461&type=d&pREC_ID=1360078", boards: ["london district catholic school board"], cities: ["london", "st. thomas", "woodstock", "strathroy"] },
  // Alberta
  { id: "cbe", name: "Calgary Board of Education", short: "CBE", province: "AB", area: "Calgary", kind: "Public", url: "https://www.cbe.ab.ca/find-a-school", boards: ["the calgary school division"], cities: ["calgary"] },
  { id: "ccsd", name: "Calgary Catholic School District", short: "CCSD", province: "AB", area: "Calgary", kind: "Catholic", url: "https://www.cssd.ab.ca/schools", boards: ["the calgary roman catholic separate school division"], cities: ["calgary"] },
  { id: "epsb", name: "Edmonton Public Schools", short: "EPSB", province: "AB", area: "Edmonton", kind: "Public", url: "https://www.epsb.ca/schools/findaschool/", boards: ["the edmonton school division"], cities: ["edmonton"] },
  { id: "ecsd", name: "Edmonton Catholic Schools", short: "ECSD", province: "AB", area: "Edmonton", kind: "Catholic", url: "https://schoolmap.ecsd.net/", boards: ["the edmonton catholic separate school division"], cities: ["edmonton"] },
  // British Columbia
  { id: "vsb", name: "Vancouver School Board", short: "VSB", province: "BC", area: "Vancouver", kind: "Public", url: "https://www.vsb.bc.ca/your-school-catchment", cities: ["vancouver"] },
  { id: "sd41", name: "Burnaby School District", short: "SD41", province: "BC", area: "Burnaby", kind: "Public", url: "https://mybaragar.com/index.cfm?event=page.SchoolLocatorPublic&DistrictCode=BC41", cities: ["burnaby"] },
  { id: "sd36", name: "Surrey School District", short: "SD36", province: "BC", area: "Surrey and White Rock", kind: "Public", url: "https://www.surreyschools.ca/school-locator", cities: ["surrey", "white rock"] },
  { id: "sd44", name: "North Vancouver School District", short: "SD44", province: "BC", area: "North Vancouver", kind: "Public", url: "https://www.sd44.ca/schools/school-locator/", cities: ["north vancouver"] },
  // Manitoba
  { id: "wsd", name: "Winnipeg School Division", short: "WSD", province: "MB", area: "Winnipeg (central)", kind: "Public", url: "https://wpgschooldiv.maps.arcgis.com/apps/instant/lookup/index.html?appid=838ce247ac25483fbc5ed55a5b20c3fa", boards: ["winnipeg school division"] },
  // Nova Scotia
  { id: "hrce", name: "Halifax Regional Centre for Education", short: "HRCE", province: "NS", area: "Halifax", kind: "Public", url: "https://www.hrce.ca/families/school-finder", boards: ["halifax regional centre for education"], cities: ["halifax", "dartmouth", "bedford", "sackville", "lower sackville", "cole harbour"] },
];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** The locator for one board name from a school list, if we know it. */
export function locatorForBoard(board: string): BoardLocator | undefined {
  const n = norm(board);
  return n ? BOARD_LOCATORS.find((l) => l.boards?.includes(n)) : undefined;
}

/** Boards serving a municipality ("Markham" → YRDSB and YCDSB). */
export function locatorsForCity(city: string, province?: string | null): BoardLocator[] {
  const town = norm(city);
  return BOARD_LOCATORS.filter(
    (l) => (!province || l.province === province) && l.cities?.includes(town),
  );
}

/**
 * Locators for a home: the boards serving its municipality where we know
 * them; otherwise the boards of its nearby schools (which, near a city
 * line, can include a neighbouring city's board).
 */
export function locatorsFor({
  boards,
  city,
  province,
}: {
  boards: string[];
  city?: string | null;
  province?: string | null;
}): BoardLocator[] {
  const byCity = city && province ? locatorsForCity(city, province) : [];
  if (byCity.length) return byCity;
  const names = new Set(boards.map(norm).filter(Boolean));
  return BOARD_LOCATORS.filter((l) => l.boards?.some((b) => names.has(b)));
}

// ---------------------------------------------------------------------------
// Open boundary layers
// ---------------------------------------------------------------------------

type Attributes = Record<string, unknown>;

export type CatchmentLayer = {
  /** An ArcGIS feature layer (…/FeatureServer/<id>). */
  url: string;
  /** Turns one boundary the home falls in into its school(s). */
  parse: (a: Attributes) => CatchmentSchool[];
  /**
   * Keep only these boundaries when the home is in several, e.g. a board's
   * development area, which overrides the regular boundary underneath.
   */
  prefer?: (a: Attributes) => boolean;
};

export type CatchmentSource = {
  /** A BOARD_LOCATORS id. */
  board: string;
  /** "2025–26 boundaries". */
  edition: string;
  /** Where people can see the data themselves. */
  sourceUrl: string;
  /** [west, south, east, north]: only query homes inside. */
  bbox: [number, number, number, number];
  layers: CatchmentLayer[];
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** "JK - 8" → "JK–8"; "Pre-Primary to Grade 5" → "Pre-primary–5"; "Grade 6" → "6". */
export function formatGrades(raw: unknown): string | null {
  const s = str(raw);
  if (!s) return null;
  return s
    .replace(/pre-primary/i, "Pre-primary")
    .replace(/\s+to\s+/gi, "–")
    .replace(/grade\s*/gi, "")
    // Only ranges: "Pre-primary" keeps its hyphen.
    .replace(/(\w)\s*-\s*(\d)/g, "$1–$2");
}

/** "OLD YALE ROAD" → "Old Yale Road" (some layers are all caps). */
export function titleCase(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s\-/(.'])([a-zà-ÿ])/g, (_, p: string, c: string) => p + c.toUpperCase());
}

/** "Empire P.S. (Temporary Attendance Area for ELZ)" → name and note. */
export function splitNote(raw: string): { name: string; note: string | null } {
  const m = raw.match(/^(.*?)\s*\((.+)\)\s*$/);
  if (!m) return { name: raw, note: null };
  const note = m[2].trim();
  // "(W)", "(C)": the board's own map label, not useful to a family.
  if (note.length <= 2) return { name: m[1], note: null };
  return { name: m[1], note: note.charAt(0).toUpperCase() + note.slice(1) };
}

const expandPs = (name: string) => name.replace(/\bP\.?S\.?$/, "Public School");

/** The level a grade range belongs to: "JK–6" elementary, "7–8" middle, "9–12" secondary. */
export function levelFromGrades(grades: string | null, fallback: CatchmentLevel): CatchmentLevel {
  const first = grades?.match(/^(\d+)/);
  if (!first) return fallback;
  const n = Number(first[1]);
  if (n >= 9) return "Secondary";
  if (n >= 6) return "Middle";
  return "Elementary";
}

/**
 * "Preston PS (JK-6); William G Davis PS (7-8)": WRDSB's holding schools
 * for a development area.
 */
export function parseHoldingSchools(notes: string): CatchmentSchool[] {
  return notes
    .split(";")
    .map((part) => part.trim().match(/^(.+?)\s*\(([^)]+)\)$/))
    .filter((m): m is RegExpMatchArray => m != null)
    .map((m) => {
      const grades = formatGrades(m[2]);
      return {
        name: expandPs(m[1].trim()),
        level: levelFromGrades(grades, "Elementary"),
        grades,
        website: null,
        note: "Holding school for a new development area",
      };
    });
}

/** "9" and "10–12" from the same school → "9–12". */
export function mergeGrades(x: string | null, y: string | null): string | null {
  if (!x || !y || x === y) return x ?? y;
  // Lower band first ("JK", "N" and "K" start below grade 1).
  const start = (g: string) => Number(g.split("–")[0]) || 0;
  const [a, b] = start(x) <= start(y) ? [x, y] : [y, x];
  const lo = a.split("–")[0];
  const hi = b.split("–").at(-1)!;
  const aHi = Number(a.split("–").at(-1));
  const bLo = Number(b.split("–")[0]);
  // Only join bands that meet; otherwise list both.
  return Number.isFinite(aHi) && Number.isFinite(bLo) && bLo === aHi + 1 ? `${lo}–${hi}` : `${a}, ${b}`;
}

const one = (s: CatchmentSchool | null): CatchmentSchool[] => (s ? [s] : []);

const school = (
  name: string | null,
  level: CatchmentLevel,
  extra: Partial<Omit<CatchmentSchool, "name" | "level">> = {},
): CatchmentSchool | null =>
  name ? { name, level, grades: null, website: null, note: null, ...extra } : null;

const WSD = (layer: string, level: CatchmentLevel, grades: string): CatchmentLayer => ({
  url: `https://services.arcgis.com/ldGr6IYaEcugI0JW/arcgis/rest/services/${layer}/FeatureServer/0`,
  parse: (a) =>
    one(
      school(str(a.full_name) ?? (str(a.Name) && titleCase(str(a.Name)!)), level, {
        grades,
        website: str(a.website),
      }),
    ),
});

const HRCE = (layer: string, level: CatchmentLevel): CatchmentLayer => ({
  url: `https://services2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services/${layer}/FeatureServer/0`,
  parse: (a) => {
    const grades = formatGrades(a.GRADES);
    // An elementary boundary can hold a grade-6-only school (Oxford School).
    return one(school(str(a.SCH_NAME), levelFromGrades(grades, level), { grades, website: str(a.WEBSITE) }));
  },
});

const WRDSB_LAYER = (layer: string, fallback: CatchmentLevel): CatchmentLayer => ({
  url: `https://services1.arcgis.com/xKY66Gy3crN5ZX2F/arcgis/rest/services/${layer}/FeatureServer/0`,
  prefer: (a) => a.BoundaryTy === "Development Area",
  parse: (a) => {
    if (a.BoundaryTy === "Development Area" && str(a.Notes)) return parseHoldingSchools(str(a.Notes)!);
    const raw = str(a.NAME);
    if (!raw) return [];
    const { name, note } = splitNote(raw);
    const grades = formatGrades(a.BdyGr);
    return one(school(expandPs(name), levelFromGrades(grades, fallback), { grades, note }));
  },
});

const HWDSB = (layer: string, level: CatchmentLevel, grades?: string): CatchmentLayer => ({
  url: `https://services3.arcgis.com/xa1UBgwOXoenQ2Ob/arcgis/rest/services/${layer}/FeatureServer/0`,
  parse: (a) => one(school(str(a.SchoolName), level, { grades: formatGrades(a.Grades) ?? grades ?? null })),
});

const SURREY = (layer: string, level: CatchmentLevel): CatchmentLayer => ({
  url: `https://services5.arcgis.com/YRpe0VKTJytZSSIB/arcgis/rest/services/${layer}/FeatureServer/0`,
  parse: (a) => {
    const name = str(a.SCHOOL_NAME);
    return one(school(name && titleCase(name), level));
  },
});

/** Boards whose attendance boundaries are published as open map layers. */
export const CATCHMENT_SOURCES: CatchmentSource[] = [
  {
    board: "hwdsb",
    edition: "2025–26 boundaries",
    sourceUrl: "https://experience.arcgis.com/experience/5f50a858142f4d9d8e27561aa8d8658d",
    bbox: [-80.25, 43.05, -79.62, 43.48],
    layers: [
      HWDSB("2024_Elementary_Boundaries", "Elementary"),
      HWDSB("2025_Middle_School_Boundaries", "Middle", "6–8"),
      HWDSB("2025_HWDSB_Secondary_Boundaries", "Secondary", "9–12"),
    ],
  },
  {
    board: "wrdsb",
    edition: "2025–26 boundaries",
    sourceUrl: "https://www.wrdsb.ca/planning/school-boundary-and-location-maps/",
    bbox: [-80.88, 43.22, -80.06, 43.76],
    layers: [WRDSB_LAYER("Boundaries_Elementary_2025", "Elementary"), WRDSB_LAYER("Boundaries_Secondary_2025", "Secondary")],
  },
  {
    board: "ocsb",
    edition: "2024 boundaries",
    sourceUrl: "https://www.ocsb.ca/our-schools/",
    bbox: [-76.36, 44.95, -75.24, 45.54],
    layers: [
      {
        url: "https://services3.arcgis.com/lSzSjpgX3twwfvFB/arcgis/rest/services/OCSB_Boundaries/FeatureServer/0",
        parse: (a) =>
          one(school(str(a.NAME), a.CATEGORY === "Secondary" ? "Secondary" : "Elementary")),
      },
    ],
  },
  {
    board: "epsb",
    edition: "2024–25 attendance areas",
    sourceUrl: "https://www.epsb.ca/schools/findaschool/",
    bbox: [-113.72, 53.33, -113.27, 53.72],
    layers: [
      {
        url: "https://services3.arcgis.com/ExKzFjtGCmTXLlFV/arcgis/rest/services/EPSB_Nbhd_2024_WGS84_v01/FeatureServer/179",
        parse: (a) => [
          ...one(school(str(a.el_aa_school_name), "Elementary", { grades: "K–6" })),
          ...one(school(str(a.jh_aa_school_name), "Middle", { grades: "7–9" })),
          ...one(school(str(a.sh_aa_school_name), "Secondary", { grades: "10–12" })),
        ],
      },
    ],
  },
  {
    board: "wsd",
    edition: "current boundaries",
    sourceUrl: "https://wpgschooldiv.maps.arcgis.com/apps/instant/lookup/index.html?appid=838ce247ac25483fbc5ed55a5b20c3fa",
    bbox: [-97.24, 49.84, -97.06, 49.98],
    layers: [
      WSD("GradeK_6_English", "Elementary", "N–6"),
      WSD("Grade7_8_English", "Middle", "7–8"),
      WSD("Grade9_English", "Secondary", "9"),
      WSD("Grade10_12_English", "Secondary", "10–12"),
    ],
  },
  {
    board: "hrce",
    edition: "current boundaries",
    sourceUrl: "https://catalogue-hrm.opendata.arcgis.com/search?q=HRCE%20school%20boundary",
    bbox: [-64.25, 44.43, -62.09, 45.28],
    layers: [
      HRCE("HRCE_English_Program_Elementary", "Elementary"),
      HRCE("HRCE_English_Program_Junior_High", "Middle"),
      HRCE("HRCE_English_Program_High", "Secondary"),
    ],
  },
  {
    board: "sd36",
    edition: "current catchments",
    sourceUrl: "https://data.surrey.ca/",
    bbox: [-122.93, 49.0, -122.66, 49.22],
    layers: [SURREY("Elementary%20School%20Catchments", "Elementary"), SURREY("Secondary%20School%20Catchments", "Secondary")],
  },
];

/** Sources whose area covers a point (a cheap box check before any request). */
export function catchmentSourcesAt(lat: number, lng: number): CatchmentSource[] {
  return CATCHMENT_SOURCES.filter(
    ({ bbox: [w, s, e, n] }) => lng >= w && lng <= e && lat >= s && lat <= n,
  );
}

/**
 * The schools from every boundary a home falls in, for one source: one per
 * name and level (grade bands of the same school joined), in level order.
 */
export function collectSchools(
  hits: { layer: CatchmentLayer; attributes: Attributes[] }[],
): CatchmentSchool[] {
  const out: CatchmentSchool[] = [];
  for (const { layer, attributes } of hits) {
    const preferred = layer.prefer ? attributes.filter(layer.prefer) : [];
    for (const a of preferred.length ? preferred : attributes) {
      for (const s of layer.parse(a)) {
        const same = out.find((x) => x.name === s.name && x.level === s.level);
        if (same) same.grades = mergeGrades(same.grades, s.grades);
        else out.push({ ...s });
      }
    }
  }
  return out.sort((a, b) => CATCHMENT_LEVELS.indexOf(a.level) - CATCHMENT_LEVELS.indexOf(b.level));
}

/** One board's assigned schools for a home (src/server/school-catchments.ts). */
export type Catchment = {
  /** A BOARD_LOCATORS id. */
  board: string;
  edition: string;
  sourceUrl: string;
  schools: CatchmentSchool[];
};

/** Locator for a source's board (every source has one). */
export const boardOf = (source: Pick<CatchmentSource, "board">) =>
  BOARD_LOCATORS.find((l) => l.id === source.board)!;
