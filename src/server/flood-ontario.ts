// Ontario flood and erosion hazards: each conservation authority's
// regulated area (O. Reg. 41/24), from the maps the authorities publish.
// Shared by Next.js and Trigger.dev tasks (no "server-only" import).
import type { SafetyData } from "../lib/report-sections";
import { atPoint, queryLayer } from "./arcgis";
import { FLOOD_NEARBY_M } from "./flood-provincial";
import type { LatLng } from "./geo";

type Flood = SafetyData["flood"];
type Attrs = Record<string, string | number | null>;

/** Ontario's conservation authority areas (Land Information Ontario). */
const AUTHORITY_AREAS =
  "https://ws.lioservices.lrc.gov.on.ca/arcgis2/rest/services/LIO_OPEN_DATA/LIO_Open03/MapServer/11";

const TRCA = "Toronto and Region Conservation Authority";
const HUB = "https://services1.arcgis.com/d0ZCwU7eGKVeNiEE/arcgis/rest/services";

type AuthorityMap = {
  /** Polygon layer of the regulated area. */
  url: string;
  /** Name in notes, e.g. "TRCA" in "a TRCA permit". */
  short: string;
  /** Only these features (e.g. leave out a screening layer). */
  where?: string;
  /** Field that names the hazard (flood, slope, wetland…). */
  criteriaField?: string;
  /** Field marking "check with us" areas, and the value that means so. */
  screening?: { field: string; value: string };
  /** The authority calls its map approximate or conceptual. */
  approximate?: boolean;
};

/**
 * Authorities whose regulated area is published as an open polygon layer,
 * keyed by Land Information Ontario's COMMON_NAME. Checked December 2026.
 * The rest (Conservation Halton, Upper Thames, Essex, Nottawasaga, …)
 * don't publish one: those addresses get "not mapped".
 */
export const ONTARIO_AUTHORITIES: Record<string, AuthorityMap> = {
  [TRCA]: {
    url: `${HUB}/TRCA_Regulation_2025/FeatureServer/37`,
    short: "TRCA",
    criteriaField: "criteria_layers_contribution",
  },
  "Credit Valley Conservation": {
    url: `${HUB}/Generic_Regulations_Limit_2025/FeatureServer/0`,
    short: "Credit Valley Conservation",
  },
  "Hamilton Conservation Authority": {
    url: `${HUB}/HCA_Regulated_Areas/FeatureServer/0`,
    short: "Hamilton Conservation",
  },
  "Niagara Peninsula Conservation Authority": {
    url: `${HUB}/NPCA_APPROXIMATE_REGULATION_LANDS/FeatureServer/0`,
    short: "NPCA",
    approximate: true,
  },
  "Grand River Conservation Authority": {
    url: "https://maps.grandriver.ca/arcgis/rest/services/Public/GRCA_GIS_v2/MapServer/21",
    short: "GRCA",
  },
  "Rideau Valley Conservation Authority": {
    url: "https://gis.rvca.ca/arcgis/rest/services/RVCA_Hazards_publicService/MapServer/6",
    short: "RVCA",
  },
  "Lake Simcoe Region Conservation Authority": {
    url: "https://gis.lsrca.on.ca/gis/rest/services/OpenData/MapServer/36",
    short: "LSRCA",
  },
  "Central Lake Ontario Conservation": {
    url: "https://geo.cloca.com/swa/rest/services/CLOCA/OPENDATA/MapServer/15",
    short: "CLOCA",
  },
  "Quinte Conservation": {
    url: "https://gis.quinteconservation.ca/qcagispub/rest/services/ODS/OpenDataService01/MapServer/13",
    short: "Quinte Conservation",
    criteriaField: "CRITERIA",
    approximate: true,
  },
  "Ausable Bayfield Conservation Authority": {
    url: `${HUB}/ABCAWM41_24_WFL1/FeatureServer/0`,
    short: "ABCA",
  },
  "Long Point Region Conservation Authority": {
    url: `${HUB}/kjhhb/FeatureServer/0`,
    short: "LPRCA",
  },
  "South Nation Conservation": {
    url: `${HUB}/Portal_Public_BC/FeatureServer/12`,
    short: "South Nation Conservation",
  },
  "Lower Thames Valley Conservation Authority": {
    url: `${HUB}/Regulations_ScreeningLayer_20260904/FeatureServer/0`,
    short: "LTVCA",
    approximate: true,
  },
  "Saugeen Conservation": {
    url: `${HUB}/Legend_Item/FeatureServer/0`,
    short: "Saugeen Conservation",
    screening: { field: "DESCRIPTIO", value: "Approximate Screening Area" },
    approximate: true,
  },
};

/**
 * Plain-language names for the hazards behind a regulated area: TRCA's
 * layer names, and Quinte's codes (FP–IL floodplain, FH–LO / EH–LO Lake
 * Ontario shoreline flood / erosion, DBH dynamic beach).
 */
const CRITERIA_LABELS: [RegExp, string][] = [
  [/^FP\b/, "Flood hazard"],
  [/^FH\b/, "Shoreline flood hazard"],
  [/^EH\b/, "Shoreline erosion hazard"],
  [/^DBH$/, "Dynamic beach"],
  [/^WC$/, "Watercourse"],
  [/^WL$/, "Wetland"],
  [/flood/i, "Flood hazard"],
  [/erosion/i, "Erosion hazard"],
  [/crest|slope|valley/i, "Valley slope"],
  [/meander/i, "Stream meander belt"],
  [/wetland/i, "Wetland"],
  [/shoreline|lake/i, "Shoreline hazard"],
  [/watercourse|stream/i, "Watercourse"],
  [/karst/i, "Karst"],
];

/** "Total Criteria Layers: 2\nCrest of Slope\nFlood Hazard Engineered" → labels */
export function parseCriteria(value: unknown) {
  return String(value ?? "")
    .split(/\n|;|,/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("Total Criteria"))
    .flatMap((s) => {
      const label = CRITERIA_LABELS.find(([re]) => re.test(s))?.[1];
      // An unexplained short code (Quinte's WB–IL, OTH) says nothing to a
      // reader: leave it out.
      return label ? [label] : /^[A-Z]{2,4}([–-][A-Z]{2})?$/.test(s) ? [] : [s];
    });
}

/**
 * The address's status from the features of `map` at its point (`inside`)
 * and within FLOOD_NEARBY_M (`near`). Outside both is "clear": each map
 * covers its authority's whole area.
 */
export function ontarioFlood(
  authority: string,
  map: AuthorityMap,
  inside: Attrs[],
  near: Attrs[],
): Flood {
  const criteriaOf = (list: Attrs[]) =>
    map.criteriaField
      ? [...new Set(list.flatMap((a) => parseCriteria(a[map.criteriaField!])))]
      : [];
  const isScreening = (a: Attrs) =>
    map.screening != null && a[map.screening.field] === map.screening.value;
  const approx = map.approximate
    ? ` ${map.short}'s map is approximate; the regulation's text decides.`
    : "";

  const regulated = inside.filter((a) => !isScreening(a));
  if (regulated.length > 0) {
    return {
      authority,
      status: "inside",
      criteria: criteriaOf(regulated),
      note: `Inside ${map.short}'s regulated area (flood, erosion, valley or wetland hazards). Additions, pools, grading or new structures may need a ${map.short} permit; it doesn't mean the home floods. Confirm with ${map.short}.${approx}`,
    };
  }
  if (inside.length > 0) {
    return {
      authority,
      status: "nearby",
      criteria: [],
      note: `In ${map.short}'s screening area: land near a hazard that may be regulated. Ask ${map.short} before planning additions or grading.`,
    };
  }
  if (near.length > 0) {
    return {
      authority,
      status: "nearby",
      criteria: criteriaOf(near),
      note: `Within ${FLOOD_NEARBY_M} m of ${map.short}'s regulated area (valley, stream or hazard land). Check whether any part of the lot is regulated.${approx}`,
    };
  }
  return {
    authority,
    status: "clear",
    criteria: [],
    note: `Outside ${map.short}'s mapped regulated area for flood and erosion hazards.${approx}`,
  };
}

export async function ontarioFloodAt(point: LatLng): Promise<Flood> {
  const [ca] = await queryLayer<{ COMMON_NAME?: string; LEGAL_NAME?: string }>(
    AUTHORITY_AREAS,
    { ...atPoint(point), outFields: "COMMON_NAME,LEGAL_NAME", returnGeometry: false },
  );
  const authority = ca?.attributes.COMMON_NAME ?? ca?.attributes.LEGAL_NAME ?? null;
  const map = authority ? ONTARIO_AUTHORITIES[authority] : undefined;
  if (!authority || !map) {
    return {
      authority,
      status: "unknown",
      criteria: [],
      note: authority
        ? `${authority} doesn't publish its regulation map as open data. Check its online mapping or ask them directly.`
        : "This property isn't within a conservation authority's area. Check the municipality's flood maps.",
    };
  }
  const query = (distance?: number) =>
    queryLayer<Attrs>(map.url, {
      ...atPoint(point, distance),
      ...(map.where ? { where: map.where } : {}),
      outFields: "*",
      returnGeometry: false,
    }).then((features) => features.map((f) => f.attributes));
  const inside = await query();
  if (inside.length) return ontarioFlood(authority, map, inside, []);
  return ontarioFlood(authority, map, [], await query(FLOOD_NEARBY_M));
}
