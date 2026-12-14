"use client";

import {
  AlertTriangleIcon,
  GaugeIcon,
  PlaneIcon,
  ShieldCheckIcon,
  TrafficConeIcon,
  TrainTrackIcon,
  WavesIcon,
  WindIcon,
} from "lucide-react";
import {
  crimeCity,
  crimeTypeLabel,
  JOB_KINDS,
  type SafetyData,
} from "@/lib/report-sections";
import { formatDistance } from "@/components/globals/report/report-format";
import { FLOOD_BADGES } from "@/components/globals/report/safety-section";
import { bestOf, type CompareProperty } from "./compare-shared";
import { type CompareRow, CompareTable, statesOf } from "./compare-table";

const FLOOD_RANK = { clear: 0, nearby: 1, inside: 2, unknown: null } as const;
/** "None nearby" counts as this far, so it beats any distance. */
const FAR = 100_000;

export function CompareSafety({
  props,
}: {
  props: readonly CompareProperty[];
}) {
  const states = statesOf(props, JOB_KINDS.safety, (p) => p.data.safety);
  const safety = props.map((p) => p.data.safety);
  /** A row's winner from each home's safety data, in props order. */
  const bestBy = (
    value: (s: SafetyData | null) => number | null,
    opts?: { higher?: boolean; tolerance?: number },
  ) => bestOf(props.map((p, i) => [p.side, value(safety[i])] as const), opts);

  const crimeRows: CompareRow[] = [];
  const share = (s: SafetyData | null) => s?.crime?.lowerRateThanShare ?? null;
  // Rankings are within each home's own city: only crown a winner when the
  // homes share one.
  const cities = new Set(
    safety.flatMap((s) => (share(s) != null ? [crimeCity(s!.crime!)] : [])),
  );
  const oneCity = cities.size === 1 ? [...cities][0] : null;
  if (safety.some((s) => share(s) != null)) {
    crimeRows.push({
      id: "ranking",
      label: "Crime ranking",
      hint: oneCity
        ? `${oneCity} neighbourhoods, total rate`
        : "Against each home's city, total rate",
      icon: ShieldCheckIcon,
      cells: safety.map((s) =>
        share(s) != null
          ? {
              value: `Lower than ${Math.round(share(s)! * 100)}%`,
              sub: `of ${crimeCity(s!.crime!)} areas · ${s!.crime!.neighbourhood}`,
            }
          : null,
      ),
      winner: oneCity ? bestBy(share, { tolerance: 0.05 }) : null,
    });
  }
  const csi = (
    s: SafetyData | null,
    key: "csi" | "violentCsi" | "nonViolentCsi",
  ) => s?.areaCrime?.[key] ?? null;
  for (const [key, label] of [
    ["csi", "Crime severity index"],
    ["violentCsi", "Violent crime severity"],
    ["nonViolentCsi", "Non-violent crime severity"],
  ] as const) {
    if (safety.every((s) => csi(s, key) == null)) continue;
    crimeRows.push({
      id: key,
      label,
      hint: key === "csi" ? "100 = Canada in 2006; lower is safer" : undefined,
      icon: GaugeIcon,
      cells: safety.map((s) =>
        csi(s, key) != null
          ? {
              value: Math.round(csi(s, key)!),
              sub:
                key === "csi"
                  ? `${s!.areaCrime!.service} · ${s!.areaCrime!.year}`
                  : undefined,
            }
          : null,
      ),
      winner: bestBy((s) => csi(s, key), { higher: false, tolerance: 3 }),
    });
  }
  // Neighbourhood offence rates, where two or more homes have them. Each
  // city publishes its own categories; a row per category any home has.
  if (safety.filter((s) => s?.crime).length > 1) {
    const types = new Map<string, string>();
    for (const t of safety.flatMap((s) => s?.crime?.types ?? [])) {
      if (!types.has(t.id)) types.set(t.id, crimeTypeLabel(t));
    }
    for (const [id, label] of types) {
      const rate = (s: SafetyData | null) =>
        s?.crime?.types.find((t) => t.id === id)?.rate ?? null;
      if (safety.every((s) => rate(s) == null)) continue;
      crimeRows.push({
        id,
        label,
        hint: "Per 100,000 residents",
        icon: AlertTriangleIcon,
        cells: safety.map((s) =>
          rate(s) != null
            ? { value: Math.round(rate(s)!).toLocaleString("en-CA") }
            : null,
        ),
        winner: bestBy(rate, { higher: false, tolerance: 5 }),
      });
    }
  }

  const flood = (s: SafetyData | null) => s?.flood.status ?? null;
  const distance = (
    s: SafetyData | null,
    key: "highway" | "railway",
  ): number | null => {
    if (!s) return null;
    const hit = s.noise[key];
    if (hit) return hit.meters;
    return s.noise.roadsCovered ? FAR : null;
  };
  const distanceCell = (s: SafetyData | null, key: "highway" | "railway") => {
    const d = distance(s, key);
    if (d == null) return null;
    return { value: d === FAR ? "None nearby" : formatDistance(d) };
  };
  const airport = (s: SafetyData | null) =>
    s ? (s.noise.airport?.km ?? FAR / 1000) : null;
  const aqi = (s: SafetyData | null) => s?.airQuality?.aqi ?? null;

  const environmentRows: CompareRow[] = [
    {
      id: "flood",
      label: "Flood hazard",
      icon: WavesIcon,
      cells: safety.map((s) =>
        flood(s) && flood(s) !== "unknown"
          ? {
              value: FLOOD_BADGES[flood(s)!].label,
              sub: s!.flood.authority ?? undefined,
            }
          : null,
      ),
      winner: bestBy((s) => (flood(s) ? FLOOD_RANK[flood(s)!] : null), {
        higher: false,
      }),
    },
    {
      id: "highway",
      label: "Nearest highway",
      hint: "Further is quieter",
      icon: TrafficConeIcon,
      cells: safety.map((s) => distanceCell(s, "highway")),
      winner: bestBy((s) => distance(s, "highway"), { tolerance: 50 }),
    },
    {
      id: "railway",
      label: "Nearest rail line",
      hint: "Further is quieter",
      icon: TrainTrackIcon,
      cells: safety.map((s) => distanceCell(s, "railway")),
      winner: bestBy((s) => distance(s, "railway"), { tolerance: 50 }),
    },
    {
      id: "airport",
      label: "Airport noise",
      icon: PlaneIcon,
      cells: safety.map((s) =>
        s
          ? s.noise.airport
            ? {
                value: `${s.noise.airport.km.toFixed(1)} km`,
                sub: s.noise.airport.name,
              }
            : { value: "None nearby" }
          : null,
      ),
      winner: bestBy(airport, { tolerance: 0.5 }),
    },
    {
      id: "air",
      label: "Air quality",
      hint: "Index, higher is cleaner",
      icon: WindIcon,
      cells: safety.map((s) =>
        s?.airQuality
          ? { value: s.airQuality.aqi, sub: s.airQuality.category }
          : null,
      ),
      winner: bestBy(aqi, { tolerance: 3 }),
    },
  ];

  return (
    <div
      className={
        props.length > 2
          ? "grid items-start gap-4"
          : "grid items-start gap-4 lg:grid-cols-2"
      }
    >
      <CompareTable
        title="Crime"
        icon={ShieldCheckIcon}
        props={props}
        rows={crimeRows}
        states={states}
        footer={
          crimeRows.length === 0
            ? (safety.find((s) => s?.crimeNote)?.crimeNote ??
              "No crime figures for these areas.")
            : "Statistics Canada crime severity, and police neighbourhood rates where available."
        }
      />
      <CompareTable
        title="Environment"
        icon={WavesIcon}
        props={props}
        rows={environmentRows}
        states={states}
      />
    </div>
  );
}
