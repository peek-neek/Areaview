// Provincial flood hazard mapping for Alberta and BC, used by the safety
// step (TRCA covers the Toronto region separately). Shared by Next.js and
// Trigger.dev tasks (no "server-only" import).
import type { SafetyData } from "../lib/report-sections";
import { atPoint, queryLayer } from "./arcgis";
import type { LatLng } from "./geo";

type Flood = SafetyData["flood"];

export const FLOOD_SOURCES = {
  /**
   * Alberta Flood Hazard Identification Program: the flood hazard area
   * (floodway, flood fringe and their kinds) of every provincial flood
   * study, plus 1:200 and 1:500 flood extents where a study mapped them.
   */
  alberta:
    "https://geospatial.alberta.ca/mimas/rest/services/fama_data_distribution/fama_public_data_distribution/MapServer/1",
  /**
   * BC's Mapped Floodplains (historical): floodplains and alluvial fans
   * designated 1975–1998 along the rivers the province studied. "Nothing"
   * features are land inside a study that isn't floodplain.
   */
  bc: "https://delivery.maps.gov.bc.ca/arcgis/rest/services/mpcm/bcgwpub/MapServer/321",
} as const;

export const ALBERTA_AUTHORITY = "Alberta flood hazard mapping";
export const BC_AUTHORITY = "BC floodplain mapping (1975–1998)";

/** Within this of a mapped hazard area: "nearby". */
export const FLOOD_NEARBY_M = 100;
/**
 * Within this of any mapped area, the address is on a stretch a study
 * covered, so "not in it" means clear; farther out nobody mapped it.
 */
const STUDIED_WITHIN_M = 2000;

// ---------------------------------------------------------------------------
// Alberta
// ---------------------------------------------------------------------------

export type AlbertaZone = {
  Multi_Zone?: string | null;
  Two_Zone?: string | null;
  RiverName?: string | null;
  StudyName?: string | null;
};

/** Most to least severe. Zones not listed here rank below all of them. */
const ALBERTA_ZONES = [
  "Floodway",
  "High Hazard Flood Fringe",
  "Flood Fringe",
  "Overland Flow",
  "Protected Flood Fringe",
  "Under Review",
  "1:200 Flood",
  "1:500 Flood",
] as const;

const zoneOf = (z: AlbertaZone) => (z.Multi_Zone || z.Two_Zone || "").trim();
const rank = (z: AlbertaZone) => {
  const i = ALBERTA_ZONES.findIndex((name) => name.toLowerCase() === zoneOf(z).toLowerCase());
  return i === -1 ? ALBERTA_ZONES.length : i;
};

/** "High Hazard Flood Fringe" → "High hazard flood fringe" */
const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

function river(z: AlbertaZone) {
  const name = z.RiverName?.trim();
  return name ? `the ${name}` : "the river";
}

/**
 * The address's status from the zones at its point (`inside`), within
 * FLOOD_NEARBY_M (`near`) and within STUDIED_WITHIN_M (`studied`).
 */
export function albertaFlood(
  inside: AlbertaZone[],
  near: AlbertaZone[],
  studied: AlbertaZone[],
): Flood {
  const base = { authority: ALBERTA_AUTHORITY };
  if (inside.length > 0) {
    const worst = [...inside].sort((a, b) => rank(a) - rank(b))[0];
    const zone = zoneOf(worst);
    const criteria = [...new Set(inside.map(zoneOf).filter(Boolean).map(sentenceCase))];
    const where = river(worst);
    const study = worst.StudyName?.trim();
    const from = study ? ` (${study})` : "";
    switch (zone.toLowerCase()) {
      case "floodway":
        return {
          ...base,
          status: "inside",
          criteria,
          note: `In the floodway of ${where}${from}: the part that carries the water in a 1:100 flood. New buildings and major additions are restricted here, and disaster recovery funding can be limited. Confirm with the municipality and your insurer.`,
        };
      case "high hazard flood fringe":
      case "flood fringe":
        return {
          ...base,
          status: "inside",
          criteria,
          note: `In the flood fringe of ${where}${from}: land that floods in a 1:100 flood${zone.toLowerCase().startsWith("high") ? ", with deeper or faster water than the rest of the fringe" : ""}. New building usually has to be flood-proofed. Confirm with the municipality and your insurer.`,
        };
      case "overland flow":
        return {
          ...base,
          status: "inside",
          criteria,
          note: `In an overland flow area of ${where}${from}: shallow water spreads across land here in a 1:100 flood. Confirm with the municipality and your insurer.`,
        };
      case "protected flood fringe":
        return {
          ...base,
          status: "inside",
          criteria,
          note: `In a flood fringe of ${where} protected by berms or dikes${from}. Protection can be overtopped or fail in a larger flood. Check flood insurance.`,
        };
      case "under review":
        return {
          ...base,
          status: "nearby",
          criteria,
          note: `In an area of ${where} whose flood hazard mapping is under review${from}. Check floods.alberta.ca for the latest map.`,
        };
      default: {
        // 1:200 or 1:500 flood extent: outside the hazard area itself.
        const flood = zone.match(/1:\d+/)?.[0];
        return {
          ...base,
          status: "nearby",
          criteria,
          note: `Outside the 1:100 flood hazard area, but inside the ${flood ?? "larger"} flood extent of ${where}${from}: it would flood in a rarer, larger flood.`,
        };
      }
    }
  }
  if (near.length > 0) {
    const closest = [...near].sort((a, b) => rank(a) - rank(b))[0];
    return {
      ...base,
      status: "nearby",
      criteria: [...new Set(near.map(zoneOf).filter(Boolean).map(sentenceCase))],
      note: `Within ${FLOOD_NEARBY_M} m of the mapped flood hazard area of ${river(closest)}. Check whether any part of the lot is in it.`,
    };
  }
  if (studied.length > 0) {
    const study = studied[0].StudyName?.trim();
    return {
      ...base,
      status: "clear",
      criteria: [],
      note: `Outside the mapped flood hazard area${study ? ` of the ${study}` : ""}.`,
    };
  }
  return {
    authority: null,
    status: "unknown",
    criteria: [],
    note: "Not near a river or creek Alberta has mapped for flood hazards. Check the municipality's flood maps.",
  };
}

const ALBERTA_FIELDS = "Multi_Zone,Two_Zone,RiverName,StudyName";

export async function albertaFloodAt(point: LatLng): Promise<Flood> {
  const query = (distance?: number) =>
    queryLayer<AlbertaZone>(FLOOD_SOURCES.alberta, {
      ...atPoint(point, distance),
      outFields: ALBERTA_FIELDS,
      returnGeometry: false,
    }).then((features) => features.map((f) => f.attributes));
  const inside = await query();
  if (inside.length) return albertaFlood(inside, [], []);
  const near = await query(FLOOD_NEARBY_M);
  if (near.length) return albertaFlood([], near, []);
  return albertaFlood([], [], await query(STUDIED_WITHIN_M));
}

// ---------------------------------------------------------------------------
// BC
// ---------------------------------------------------------------------------

export type BcFloodplain = {
  FEATURE_NAME?: string | null;
  FLOODPLAIN_NAME?: string | null;
};

const isHazard = (f: BcFloodplain) => /floodplain|alluvial fan/i.test(f.FEATURE_NAME ?? "");
/** The province's short names, spelled out: "Fraser/Nechako R. at Pr.George". */
export function tidyBcName(raw: string) {
  return raw
    .trim()
    .replace(/\s*-\s*Alluvial Fan$/i, "")
    .replace(/\bPr\.\s*George\b/g, "Prince George")
    .replace(/\bRiv\b\.?/g, "River")
    .replace(/\bR\.(?=\s|$)/g, "River")
    .replace(/\bR(?=[ ,])/g, "River")
    .replace(/(\S)\(/g, "$1 (")
    .replace(/\bCr\b\.?/g, "Creek")
    .replace(/\bL\.(?=\s|$)/g, "Lake")
    .replace(/\bLk\b\.?/g, "Lake")
    .replace(/\s*\/\s*/g, " and ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s+/g, " ");
}

const bcName = (f: BcFloodplain) => {
  const name = f.FLOODPLAIN_NAME?.trim() ? tidyBcName(f.FLOODPLAIN_NAME) : "";
  return name ? `the ${name}` : "the river";
};
const bcCriteria = (list: BcFloodplain[]) => [
  ...new Set(
    list.filter(isHazard).map((f) => (/fan/i.test(f.FEATURE_NAME ?? "") ? "Alluvial fan" : "Floodplain")),
  ),
];

const BC_CAVEAT =
  "The provincial maps date from 1975–1998; newer municipal or regional maps may differ.";

/** Like albertaFlood, for BC's mapped floodplains and alluvial fans. */
export function bcFlood(
  inside: BcFloodplain[],
  near: BcFloodplain[],
  studied: BcFloodplain[],
): Flood {
  const base = { authority: BC_AUTHORITY };
  const hazards = inside.filter(isHazard);
  if (hazards.length > 0) {
    const fan = hazards.find((f) => /fan/i.test(f.FEATURE_NAME ?? ""));
    const first = fan ?? hazards[0];
    return {
      ...base,
      status: "inside",
      criteria: bcCriteria(hazards),
      note: fan
        ? `On a mapped alluvial fan of ${bcName(first)}, where the creek can flood and carry debris. Municipal bylaws may set minimum floor heights for new building. ${BC_CAVEAT}`
        : `In the designated floodplain of ${bcName(first)}: land expected to flood in a 1:200 flood. Municipal bylaws may set minimum floor heights for new building. Check with the municipality and your insurer. ${BC_CAVEAT}`,
    };
  }
  const nearby = near.filter(isHazard);
  if (nearby.length > 0) {
    return {
      ...base,
      status: "nearby",
      criteria: bcCriteria(nearby),
      note: `Within ${FLOOD_NEARBY_M} m of the designated floodplain of ${bcName(nearby[0])}. Check whether any part of the lot is in it. ${BC_CAVEAT}`,
    };
  }
  // On mapped non-floodplain land inside a study, or near a studied river.
  const covered = inside.length > 0 ? inside : studied.filter(isHazard);
  if (covered.length > 0) {
    const named = covered.find((f) => f.FLOODPLAIN_NAME?.trim());
    return {
      ...base,
      status: "clear",
      criteria: [],
      note: `Outside the designated floodplain${named ? ` of ${bcName(named)}` : ""}. ${BC_CAVEAT}`,
    };
  }
  return {
    authority: null,
    status: "unknown",
    criteria: [],
    note: "The province's floodplain maps don't cover this area. Check the municipality's or regional district's flood maps.",
  };
}

const BC_FIELDS = "FEATURE_NAME,FLOODPLAIN_NAME";

export async function bcFloodAt(point: LatLng): Promise<Flood> {
  const query = (distance?: number) =>
    queryLayer<BcFloodplain>(FLOOD_SOURCES.bc, {
      ...atPoint(point, distance),
      outFields: BC_FIELDS,
      returnGeometry: false,
    }).then((features) => features.map((f) => f.attributes));
  const inside = await query();
  if (inside.some(isHazard)) return bcFlood(inside, [], []);
  const near = await query(FLOOD_NEARBY_M);
  if (near.some(isHazard)) return bcFlood(inside, near, []);
  if (inside.length) return bcFlood(inside, [], []);
  return bcFlood([], [], await query(STUDIED_WITHIN_M));
}
