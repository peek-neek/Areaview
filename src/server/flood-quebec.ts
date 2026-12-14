// Québec flood hazards: the province's flood zone database (BDZI) and the
// land that flooded in the spring 2017 and 2019 floods. Shared by Next.js
// and Trigger.dev tasks (no "server-only" import).
import type { SafetyData } from "../lib/report-sections";
import { atPoint, queryLayer } from "./arcgis";
import { FLOOD_NEARBY_M } from "./flood-provincial";
import type { LatLng } from "./geo";

type Flood = SafetyData["flood"];

const THEMES =
  "https://www.servicesgeo.enviroweb.gouv.qc.ca/donnees/rest/services/Public/Themes_publics/MapServer";

export const QUEBEC_SOURCES = {
  /** BDZI flood zone polygons (0–20 and 20–100 year zones). */
  zones: `${THEMES}/22`,
  /** BDZI map sheets: where the province has a flood map, polygons or not. */
  sheets: `${THEMES}/70`,
  /** Land flooded in spring 2017 and 2019 (decree 817-2019). */
  flooded:
    "https://www.servicesgeo.enviroweb.gouv.qc.ca/donnees/rest/services/Public/Territoire_inonde_en_2017_et_2019/MapServer/1",
} as const;

export const QUEBEC_AUTHORITY = "Québec flood zone mapping";

/** Within this of a mapped zone, the study covered the address. */
const STUDIED_WITHIN_M = 2000;

export type QuebecZone = { Description?: string | null; Nm_rapport?: string | null };
export type QuebecSheet = { Nom_Carte?: string | null };

const ZONES: [RegExp, { label: string; rank: number }][] = [
  [/grand courant/i, { label: "High-flow zone (1:20 flood)", rank: 0 }],
  [/0-100/i, { label: "1:100 flood zone", rank: 1 }],
  [/faible courant/i, { label: "Low-flow zone (1:100 flood)", rank: 2 }],
  [/./, { label: "Other flood zone", rank: 3 }],
];
const zoneOf = (z: QuebecZone) =>
  ZONES.find(([re]) => re.test(z.Description ?? ""))?.[1] ?? ZONES[3][1];
const FLOODED = "Flooded in 2017 or 2019";

/** "Rivière Matane, Municipalité de …" → "the Rivière Matane study" */
const study = (z: QuebecZone | undefined) => {
  const name = z?.Nm_rapport?.split(",")[0]?.trim();
  return name ? ` (${name})` : "";
};

/**
 * The address's status from the flood zones and 2017/2019 flood extent at
 * its point (`inside`), within FLOOD_NEARBY_M (`near`), any zone within
 * STUDIED_WITHIN_M (`studied`), and the map sheets covering it (`sheets`).
 */
export function quebecFlood({
  inside = [],
  flooded = false,
  near = [],
  floodedNear = false,
  studied = [],
  sheets = [],
}: {
  inside?: QuebecZone[];
  flooded?: boolean;
  near?: QuebecZone[];
  floodedNear?: boolean;
  studied?: QuebecZone[];
  sheets?: QuebecSheet[];
}): Flood {
  const base = { authority: QUEBEC_AUTHORITY };
  const labels = (list: QuebecZone[], extra: boolean) => [
    ...new Set([
      ...[...list].sort((a, b) => zoneOf(a).rank - zoneOf(b).rank).map((z) => zoneOf(z).label),
      ...(extra ? [FLOODED] : []),
    ]),
  ];

  if (inside.length > 0 || flooded) {
    const worst = [...inside].sort((a, b) => zoneOf(a).rank - zoneOf(b).rank)[0];
    const rank = worst ? zoneOf(worst).rank : null;
    const zoneNote =
      rank === 0
        ? `In the high-flow flood zone${study(worst)}, where a flood is expected about once every 20 years. New building is generally not allowed here.`
        : rank != null
          ? `In the 1:100 flood zone${study(worst)}. New building and additions must be flood-proofed.`
          : "";
    const floodNote = flooded
      ? `${zoneNote ? " " : ""}This land flooded in the spring 2017 or 2019 floods.`
      : "";
    return {
      ...base,
      status: "inside",
      criteria: labels(inside, flooded),
      note: `${zoneNote}${floodNote} Confirm with the municipality and your insurer.`.trim(),
    };
  }
  if (near.length > 0 || floodedNear) {
    return {
      ...base,
      status: "nearby",
      criteria: labels(near, floodedNear),
      note: `Within ${FLOOD_NEARBY_M} m of ${near.length ? "a mapped flood zone" : "land that flooded in 2017 or 2019"}. Check whether any part of the lot is in it.`,
    };
  }
  if (studied.length > 0) {
    return {
      ...base,
      status: "clear",
      criteria: [],
      note: `Outside the mapped flood zones${study(studied[0])}.`,
    };
  }
  const sheet = sheets.map((s) => s.Nom_Carte?.trim()).find(Boolean);
  return {
    authority: sheet ? QUEBEC_AUTHORITY : null,
    status: "unknown",
    criteria: [],
    note: sheet
      ? `Québec has a flood zone map for this area (${sheet}), but not in a form that can be checked by address. Look the address up on Québec's flood zone map or ask the municipality.`
      : "Québec's flood zone database doesn't cover this address. Many municipalities and MRCs map their own flood zones: check with the municipality.",
  };
}

export async function quebecFloodAt(point: LatLng): Promise<Flood> {
  const zones = (distance?: number) =>
    queryLayer<QuebecZone>(QUEBEC_SOURCES.zones, {
      ...atPoint(point, distance),
      outFields: "Description,Nm_rapport",
      returnGeometry: false,
    }).then((f) => f.map((x) => x.attributes));
  // The 2017/2019 extent has huge polygons: allow it longer.
  const floodedAt = async (distance?: number) => {
    const ids = await queryLayer(QUEBEC_SOURCES.flooded, {
      ...atPoint(point, distance),
      outFields: "OBJECTID",
      returnGeometry: false,
    }, { timeoutMs: 30_000 });
    return ids.length > 0;
  };

  const [inside, floodedHere] = await Promise.all([zones(), floodedAt()]);
  if (inside.length || floodedHere) return quebecFlood({ inside, flooded: floodedHere });
  const [near, floodedNear] = await Promise.all([zones(FLOOD_NEARBY_M), floodedAt(FLOOD_NEARBY_M)]);
  if (near.length || floodedNear) return quebecFlood({ near, floodedNear });
  const [studied, sheets] = await Promise.all([
    zones(STUDIED_WITHIN_M),
    queryLayer<QuebecSheet>(QUEBEC_SOURCES.sheets, {
      ...atPoint(point),
      outFields: "Nom_Carte",
      returnGeometry: false,
    }).then((f) => f.map((x) => x.attributes)),
  ]);
  return quebecFlood({ studied, sheets });
}
