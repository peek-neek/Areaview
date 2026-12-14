// Flood hazard mapping for Manitoba, Saskatchewan, the Atlantic provinces and
// Yukon. Each publishes one or more polygon layers; a classifier turns a
// feature into a labelled, ranked hit, and one routine turns the hits at,
// near and around the address into a status. Shared by Next.js and
// Trigger.dev tasks (no "server-only" import).
import type { SafetyData } from "../lib/report-sections";
import { atPoint, queryLayer } from "./arcgis";
import { FLOOD_NEARBY_M } from "./flood-provincial";
import type { LatLng } from "./geo";
import { polygonsAt } from "./vector-tile";

type Flood = SafetyData["flood"];
type Attrs = Record<string, unknown>;

/** A mapped area the address is in or near. Lower rank is more severe. */
export type FloodHit = { label: string; rank: number; place?: string | null };

export type FloodLayer = {
  url: string;
  outFields: string;
  classify: (a: Attrs) => FloodHit | null;
  /** Layers with very large polygons need longer. */
  timeoutMs?: number;
};

/** A layer of map sheets: where a flood map exists only as a PDF. */
export type MapSheetLayer = { url: string; outFields: string; describe: (a: Attrs) => string | null };

export type RegionalFloodSource = {
  authority: string;
  layers: FloodLayer[];
  /** Hits from maps published only as vector tiles (Halifax's). */
  tiles?: (point: LatLng) => Promise<{ inside: FloodHit[]; near: FloodHit[] }>;
  /** What the address is in, from its most severe hit. */
  insideNote: (worst: FloodHit, hits: FloodHit[]) => string;
  /** Used when nothing is mapped within STUDIED_WITHIN_M. */
  unmappedNote: string;
  /**
   * Where the mapping covers a whole area for its hazard (PEI's coastline,
   * all of Halifax), so an address in it away from every flood area is clear.
   */
  coverage?: { covers: (point: LatLng) => Promise<boolean>; clearNote: string };
  /** Places mapped only in PDF map sheets: say where to look. */
  mapSheets?: { layers: MapSheetLayer[]; note: (sheet: string) => string };
};

/** Within this of a mapped area, the study covered the address. */
const STUDIED_WITHIN_M = 2000;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));
const paren = (place: string | null | undefined) => (place ? ` (${place})` : "");

const byRank = (a: FloodHit, b: FloodHit) => a.rank - b.rank;
const labels = (hits: FloodHit[]) => [...new Set([...hits].sort(byRank).map((h) => h.label))];

/**
 * The address's status from the hits at its point (`inside`), within
 * FLOOD_NEARBY_M (`near`) and within STUDIED_WITHIN_M (`studied`), whether
 * it's in an area the mapping fully covers (`covered`), and the PDF map
 * sheet covering it (`sheet`).
 */
export function regionalFlood(
  source: RegionalFloodSource,
  {
    inside = [],
    near = [],
    studied = [],
    covered = false,
    sheet = null,
  }: { inside?: FloodHit[]; near?: FloodHit[]; studied?: FloodHit[]; covered?: boolean; sheet?: string | null },
): Flood {
  const base = { authority: source.authority };
  if (inside.length > 0) {
    const worst = [...inside].sort(byRank)[0];
    return {
      ...base,
      status: "inside",
      criteria: labels(inside),
      note: `${source.insideNote(worst, inside)} Confirm with the municipality and your insurer.`,
    };
  }
  if (near.length > 0) {
    const worst = [...near].sort(byRank)[0];
    return {
      ...base,
      status: "nearby",
      criteria: labels(near),
      note: `Within ${FLOOD_NEARBY_M} m of a mapped flood hazard area${paren(worst.place)}. Check whether any part of the lot is in it.`,
    };
  }
  if (covered && source.coverage) {
    return { ...base, status: "clear", criteria: [], note: source.coverage.clearNote };
  }
  if (studied.length > 0) {
    const place = studied.find((h) => h.place)?.place;
    return {
      ...base,
      status: "clear",
      criteria: [],
      note: `Outside the mapped flood hazard areas${paren(place)}.`,
    };
  }
  if (sheet && source.mapSheets) {
    return { ...base, status: "unknown", criteria: [], note: source.mapSheets.note(sheet) };
  }
  return { authority: null, status: "unknown", criteria: [], note: source.unmappedNote };
}

export async function regionalFloodAt(source: RegionalFloodSource, point: LatLng): Promise<Flood> {
  const query = (url: string, outFields: string, distance?: number, timeoutMs = 20_000) =>
    queryLayer<Attrs>(url, { ...atPoint(point, distance), outFields, returnGeometry: false }, { timeoutMs }).then(
      (features) => features.map((f) => f.attributes),
    );
  const hits = async (distance?: number) => {
    const perLayer = await Promise.all(
      source.layers.map((layer) =>
        query(layer.url, layer.outFields, distance, layer.timeoutMs).then((rows) => rows.map(layer.classify)),
      ),
    );
    return perLayer.flat().filter((h): h is FloodHit => h != null);
  };

  const [layerInside, tiles] = await Promise.all([
    hits(),
    source.tiles?.(point) ?? Promise.resolve({ inside: [], near: [] }),
  ]);
  const inside = [...layerInside, ...tiles.inside];
  if (inside.length) return regionalFlood(source, { inside });
  const near = [...(await hits(FLOOD_NEARBY_M)), ...tiles.near];
  if (near.length) return regionalFlood(source, { near });
  if (source.coverage && (await source.coverage.covers(point))) return regionalFlood(source, { covered: true });
  const studied = source.layers.length ? await hits(STUDIED_WITHIN_M) : [];
  if (studied.length || !source.mapSheets) return regionalFlood(source, { studied });
  const sheets = await Promise.all(
    source.mapSheets.layers.map((l) => query(l.url, l.outFields).then((rows) => rows.map(l.describe))),
  );
  return regionalFlood(source, { sheet: sheets.flat().find(Boolean) ?? null });
}

// ---------------------------------------------------------------------------
// Manitoba: the two Designated Flood Areas (Red River Valley south of
// Winnipeg, Lower Red River north of it) and the 1997 Red River flood.
// ---------------------------------------------------------------------------

const MB = "https://services.arcgis.com/mMUesHYPkXjaFGfS/arcgis/rest/services";

export const MANITOBA: RegionalFloodSource = {
  authority: "Manitoba designated flood areas",
  layers: [
    {
      url: `${MB}/DFA_final/FeatureServer/0`,
      outFields: "Designated_Flood_Area_Zone",
      classify: (a) => {
        const zone = text(a.Designated_Flood_Area_Zone) || "Red River";
        return { label: `${zone} Designated Flood Area`, rank: 0, place: zone };
      },
    },
    {
      url: `${MB}/img_red_river_flood_1997/FeatureServer/0`,
      outFields: "*",
      classify: () => ({ label: "Flooded in 1997", rank: 1, place: "Red River" }),
      timeoutMs: 30_000,
    },
  ],
  insideNote: (worst, hits) => {
    const flooded = hits.some((h) => h.rank === 1);
    const area =
      worst.rank === 0
        ? `Inside Manitoba's ${worst.place} Designated Flood Area. New buildings here need a provincial permit and must be built above the flood protection level.`
        : "";
    return `${area}${flooded ? `${area ? " " : ""}This land flooded in the 1997 Red River flood.` : ""}`;
  },
  unmappedNote:
    "Manitoba publishes designated flood areas for the Red River Valley only. Check with the municipality for local flood maps.",
};

// ---------------------------------------------------------------------------
// Saskatchewan: Water Security Agency flood hazard areas (floodway, flood
// fringe and dike-protected land in about 14 communities) and the 1:500
// flood extents it mapped for about 23.
// ---------------------------------------------------------------------------

const SK = "https://services1.arcgis.com/7MBdlVpjqbfBhQer/arcgis/rest/services";

const SASKATCHEWAN_ZONES: [RegExp, Omit<FloodHit, "place">][] = [
  [/floodway/i, { label: "Floodway", rank: 0 }],
  [/fringe/i, { label: "Flood fringe", rank: 1 }],
  [/500/, { label: "1:500 flood area", rank: 2 }],
  [/protected/i, { label: "Dike-protected area", rank: 3 }],
  [/1978/, { label: "Flooded in 1978", rank: 4 }],
];

export function saskatchewanZone(lineType: unknown, place: string | null): FloodHit | null {
  const zone = SASKATCHEWAN_ZONES.find(([re]) => re.test(text(lineType)))?.[1];
  return zone ? { ...zone, place } : null;
}

export const SASKATCHEWAN: RegionalFloodSource = {
  authority: "Saskatchewan Water Security Agency",
  layers: [
    {
      url: `${SK}/Flood_Hazard_All/FeatureServer/33`,
      outFields: "Line_Type,Community,Water_body",
      classify: (a) => saskatchewanZone(a.Line_Type, text(a.Water_body) || text(a.Community) || null),
    },
    {
      url: `${SK}/1_500yr_Flood/FeatureServer/2`,
      outFields: "Line_Type,Location",
      classify: (a) => saskatchewanZone(a.Line_Type, text(a.Location) || null),
    },
  ],
  insideNote: (worst) => {
    const where = paren(worst.place);
    switch (worst.rank) {
      case 0:
        return `In the floodway${where}, where floodwater runs deepest and fastest. New buildings generally aren't allowed here.`;
      case 1:
        return `In the flood fringe${where}. New buildings must be flood-proofed above the 1:500 flood level.`;
      case 2:
        return `Inside the 1:500 flood area${where}, the flood Saskatchewan plans for. New buildings must be flood-proofed.`;
      case 3:
        return `In an area protected by dikes${where}. It would flood if the dikes failed or were overtopped.`;
      default:
        return `This land flooded in 1978${where}.`;
    }
  },
  unmappedNote:
    "Saskatchewan's Water Security Agency has mapped flood hazards for about 25 communities, not including this address. Check with the municipality.",
};

// ---------------------------------------------------------------------------
// New Brunswick: GeoNB flood hazard areas (1:20 and 1:100 flood lines and
// ice-jam flood zones) and the 2008 and 2018 Saint John River floods.
// ---------------------------------------------------------------------------

const NB = "https://geonb.snb.ca/arcgis/rest/services/GeoNB_ENV_Flood/MapServer";

export function newBrunswickZone(descr: unknown): FloodHit | null {
  const d = text(descr);
  if (/1:20\b/.test(d)) return { label: "1:20 flood area", rank: 0 };
  if (/1:100\b/.test(d)) return { label: "1:100 flood area", rank: 1 };
  if (/ice-jam|envelope/i.test(d)) return { label: "Ice-jam flood area", rank: 2 };
  return null;
}

const flooded = (year: number): FloodHit => ({ label: `Flooded in ${year}`, rank: 3, place: "Saint John River" });

export const NEW_BRUNSWICK: RegionalFloodSource = {
  authority: "New Brunswick flood hazard mapping",
  layers: [
    { url: `${NB}/2`, outFields: "DESCR", classify: (a) => newBrunswickZone(a.DESCR) },
    { url: `${NB}/4`, outFields: "*", classify: () => flooded(2008), timeoutMs: 30_000 },
    { url: `${NB}/5`, outFields: "*", classify: () => flooded(2008), timeoutMs: 30_000 },
    { url: `${NB}/7`, outFields: "*", classify: () => flooded(2018), timeoutMs: 30_000 },
  ],
  insideNote: (worst, hits) => {
    const years = [...new Set(hits.filter((h) => h.rank === 3).map((h) => h.label.slice(-4)))].sort();
    const floodedNote = years.length ? `This land flooded in ${years.join(" and ")}.` : "";
    const zoneNote =
      worst.rank === 0
        ? "In the 1:20 flood area, where a flood is expected about once every 20 years."
        : worst.rank === 1
          ? "In the 1:100 flood area."
          : worst.rank === 2
            ? "In an area flooded by river ice jams."
            : "";
    return [zoneNote, floodedNote].filter(Boolean).join(" ");
  },
  unmappedNote:
    "New Brunswick's published flood maps cover the Saint John River and some other rivers, not this address. Check with the municipality.",
};

// ---------------------------------------------------------------------------
// Nova Scotia: the province's new flood maps aren't open data yet. Halifax
// publishes its land use by-law floodplain overlays, two floodplain studies,
// and municipality-wide coastal and river/rainfall flood extents for 2100
// (as vector tiles only), which cover all of Halifax.
// ---------------------------------------------------------------------------

const HRM = "https://services2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services";
const HRM_TILES = "https://vectortileservices2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services";

export function halifaxOverlay(code: unknown): FloodHit | null {
  switch (text(code)) {
    case "FWO":
      return { label: "Floodway overlay zone", rank: 0 };
    case "FFO":
      return { label: "Flood fringe overlay zone", rank: 2 };
    case "MFP":
      return { label: "Modified flood-proofing area", rank: 4 };
    default:
      return null;
  }
}

export function halifaxStudy(returnPeriod: unknown, study: unknown): FloodHit | null {
  const period = text(returnPeriod);
  const place = text(study) || null;
  if (/\b20\b/.test(period)) return { label: "1:20 flood (2100 projection)", rank: 1, place };
  if (/\b100\b/.test(period)) return { label: "1:100 flood (2100 projection)", rank: 3, place };
  return null;
}

const halifaxStudyLayer = (name: string): FloodLayer => ({
  url: `${HRM}/${name}/FeatureServer/0`,
  outFields: "RTN_PRD,CASE_STUDY",
  classify: (a) => halifaxStudy(a.RTN_PRD, a.CASE_STUDY),
});

/** Halifax's municipality-wide 2100 flood extents (vector tiles). */
export const HALIFAX_EXTENTS: { service: string; hit: FloodHit }[] = [
  { service: "Coastal_Flood_Extent_1_in_20_year_2100", hit: { label: "Coastal 1:20 flood (2100 projection)", rank: 1 } },
  {
    service: "Pluvial_Fluvial_Flood_Extent_1_in_20_year_2100",
    hit: { label: "River and rainfall 1:20 flood (2100 projection)", rank: 1 },
  },
  { service: "Coastal_Flood_Extent_1_in_100_year_2100", hit: { label: "Coastal 1:100 flood (2100 projection)", rank: 3 } },
  {
    service: "Pluvial_Fluvial_Flood_Extent_1_in_100_year_2100",
    hit: { label: "River and rainfall 1:100 flood (2100 projection)", rank: 3 },
  },
];

async function halifaxExtentsAt(point: LatLng) {
  const results = await Promise.all(
    HALIFAX_EXTENTS.map(async ({ service, hit }) => ({
      hit,
      ...(await polygonsAt(`${HRM_TILES}/${service}/VectorTileServer`, point, FLOOD_NEARBY_M)),
    })),
  );
  return {
    inside: results.filter((r) => r.inside).map((r) => r.hit),
    near: results.filter((r) => r.near).map((r) => r.hit),
  };
}

export function halifaxNote(worst: FloodHit): string {
  switch (worst.rank) {
    case 0:
      return "In Halifax's floodway overlay zone, where the land use by-law generally doesn't allow new buildings.";
    case 2:
      return "In Halifax's flood fringe overlay zone. New buildings must be flood-proofed.";
    case 4:
      return "In an area where Halifax's by-law sets modified flood-proofing rules.";
  }
  const period = worst.rank === 1 ? "1:20" : "1:100";
  if (worst.place) return `Inside the ${period} flood extent projected for 2100 in the ${worst.place} floodplain study.`;
  const kind = /^coastal/i.test(worst.label) ? "coastal" : "river or rainfall";
  return `Inside the area Halifax expects a ${period} ${kind} flood to reach by 2100.`;
}

export const NOVA_SCOTIA: RegionalFloodSource = {
  authority: "Halifax flood mapping",
  layers: [
    {
      url: `${HRM}/Floodplain_Overlay_Zones_and_Modified_Floodproofing/FeatureServer/0`,
      outFields: "REG_CODE",
      classify: (a) => halifaxOverlay(a.REG_CODE),
    },
    halifaxStudyLayer("Sackville_Rivers_Floodplain_2024_Study_Update"),
    halifaxStudyLayer("Shubenacadie_Lakes_Floodplain_Study"),
  ],
  tiles: halifaxExtentsAt,
  insideNote: halifaxNote,
  coverage: {
    // Community council areas cover the whole municipality.
    covers: async (point) =>
      (
        await queryLayer(`${HRM}/CommunityCouncilBoundaries/FeatureServer/0`, {
          ...atPoint(point),
          outFields: "OBJECTID",
          returnGeometry: false,
        })
      ).length > 0,
    clearNote:
      "Outside the areas Halifax expects coastal, river or rainfall flooding to reach by 2100, and outside its regulated floodplains.",
  },
  unmappedNote:
    "Nova Scotia's provincial flood maps aren't published as open data yet; Halifax's are the only ones we can check. Check with the municipality.",
};

// ---------------------------------------------------------------------------
// Prince Edward Island: coastal flood hazard for today (2020), 2050 and 2100.
// The mapping covers the whole coastline.
// ---------------------------------------------------------------------------

const PE = "https://services9.arcgis.com/zow9Ot3ujGSyJI3C/arcgis/rest/services";

const peiLayer = (service: string, hit: Omit<FloodHit, "place">): FloodLayer => ({
  url: `${PE}/${service}/FeatureServer/0`,
  outFields: "Wtrshd_name",
  classify: (a) => ({ ...hit, place: text(a.Wtrshd_name) || null }),
});

export const PEI: RegionalFloodSource = {
  authority: "PEI coastal flood hazard mapping",
  layers: [
    peiLayer("2020_Floodplain_AC_2021_11_02", { label: "High hazard: today's coastal floodplain", rank: 0 }),
    peiLayer("2050_Floodplain_AC_2021_11_02", { label: "Moderate-high hazard: 2050 coastal floodplain", rank: 1 }),
    peiLayer("2100_Floodplain_AC", { label: "Moderate-low hazard: 2100 coastal floodplain", rank: 2 }),
  ],
  insideNote: (worst) =>
    worst.rank === 0
      ? "In PEI's current coastal floodplain, reached by a storm surge with a 1% chance each year."
      : `In the coastal floodplain PEI projects for ${worst.rank === 1 ? "2050" : "2100"} as sea levels rise.`,
  unmappedNote: "",
  coverage: {
    covers: async () => true,
    clearNote:
      "Outside PEI's mapped coastal flood hazard areas. PEI's maps cover coastal flooding, not rivers or heavy rain.",
  },
};

// ---------------------------------------------------------------------------
// Newfoundland and Labrador: flood risk zones from the province's flood
// risk studies (1:20 and 1:100 floods, today and with climate change).
// ---------------------------------------------------------------------------

export function newfoundlandZone(returnPeriod: unknown, type: unknown, place: string | null): FloodHit | null {
  const twenty = /\b20\b/.test(text(returnPeriod));
  const hundred = /\b100\b/.test(text(returnPeriod));
  if (!twenty && !hundred) return null;
  const climate = /climate/i.test(text(type));
  if (climate) {
    return { label: `${twenty ? "1:20" : "1:100"} flood with climate change`, rank: twenty ? 2 : 3, place };
  }
  return twenty
    ? { label: "Floodway (1:20 flood)", rank: 0, place }
    : { label: "Floodway fringe (1:100 flood)", rank: 1, place };
}

export const NEWFOUNDLAND: RegionalFloodSource = {
  authority: "Newfoundland and Labrador flood risk mapping",
  layers: [
    {
      url: "https://services8.arcgis.com/aCyQID5qQcyrJMm2/arcgis/rest/services/Flood_Risk_Extents/FeatureServer/0",
      outFields: "ReturnPeriod,FRZ_Type,WaterBody",
      classify: (a) => newfoundlandZone(a.ReturnPeriod, a.FRZ_Type, text(a.WaterBody) || null),
    },
  ],
  insideNote: (worst) => {
    const where = paren(worst.place);
    switch (worst.rank) {
      case 0:
        return `In the floodway${where}, where a flood is expected about once every 20 years. New buildings generally aren't allowed here.`;
      case 1:
        return `In the floodway fringe${where}. New building needs provincial approval and flood-proofing.`;
      default:
        return `In the flood zone the province projects with climate change${where}.`;
    }
  },
  unmappedNote:
    "Newfoundland and Labrador has mapped flood risk for specific communities, not including this address. Check with the municipality.",
};

// ---------------------------------------------------------------------------
// Yukon: draft flood hazard data for Dawson City and the Klondike Valley.
// Carmacks, Old Crow, Teslin and the Southern Lakes have final maps as PDF
// map sheets only. The Northwest Territories and Nunavut publish nothing
// that can be checked by address (see the safety step).
// ---------------------------------------------------------------------------

const YT = "https://services.arcgis.com/bwohQix8s7zRvYC9/arcgis/rest/services";
const DAWSON = `${YT}/DawsonKlondikeDataV3_gdb/FeatureServer`;

const dawsonLayer = (layer: number, hit: FloodHit): FloodLayer => ({
  url: `${DAWSON}/${layer}`,
  outFields: "Mapped",
  classify: (a) => (text(a.Mapped).toLowerCase() === "no" ? null : hit),
});

const sheetLayer = (service: string, community: (a: Attrs) => string): MapSheetLayer => ({
  url: `${YT}/${service}/FeatureServer/0`,
  outFields: "*",
  describe: (a) => {
    const name = text(a.MapName);
    return name ? `${community(a)}, ${name.toLowerCase()}` : community(a);
  },
});

export const YUKON: RegionalFloodSource = {
  authority: "Yukon flood hazard mapping",
  layers: [
    dawsonLayer(12, { label: "1:20 flood (draft)", rank: 0, place: "Klondike and Yukon rivers" }),
    dawsonLayer(9, { label: "1:100 flood (draft)", rank: 1, place: "Klondike and Yukon rivers" }),
    dawsonLayer(11, { label: "1:200 flood (draft)", rank: 2, place: "Klondike and Yukon rivers" }),
    dawsonLayer(10, { label: "1:200 flood with climate change (draft)", rank: 3, place: "Klondike and Yukon rivers" }),
  ],
  insideNote: (worst) => {
    const flood = ["1:20", "1:100", "1:200", "1:200 climate-change"][worst.rank] ?? "mapped";
    return `Inside the ${flood} flood extent on Yukon's draft flood hazard maps for Dawson City and the Klondike Valley (open-water and ice-jam flooding).`;
  },
  mapSheets: {
    layers: [
      sheetLayer("Carmacks_Map_Sheet_Index", () => "Carmacks"),
      sheetLayer("Old_Crow_Mapsheets", () => "Old Crow"),
      sheetLayer("Teslin_Map_Sheets", (a) => text(a.Community) || "Teslin"),
      sheetLayer("FilesForAGOL", (a) => text(a.Community) || "Southern Lakes"),
    ],
    note: (sheet) =>
      `Yukon has a flood hazard map for this area (${sheet}), published as a PDF rather than data we can check by address. Look the address up on Yukon's flood maps site (floods.service.yukon.ca).`,
  },
  unmappedNote:
    "Yukon has flood hazard maps for Dawson City, Carmacks, Old Crow, Teslin, the Southern Lakes and the Upper Liard only, not including this address. Check with the community.",
};

/** Province or territory code → its flood source. */
export const REGIONAL_FLOOD: Record<string, RegionalFloodSource> = {
  MB: MANITOBA,
  SK: SASKATCHEWAN,
  NB: NEW_BRUNSWICK,
  NS: NOVA_SCOTIA,
  PE: PEI,
  NL: NEWFOUNDLAND,
  YT: YUKON,
};
