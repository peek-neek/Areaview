// The Overview's per-section scores. Plain functions (no "use client"), so
// the server can score locked tabs on a share link without sending their data.
import {
  GraduationCapIcon,
  type LucideIcon,
  RouteIcon,
  ShieldCheckIcon,
  StoreIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import {
  CORE_AMENITY_CATEGORIES,
  crimeCity,
  JOB_KINDS,
  type JobKind,
  type SafetyData,
  type School,
  schoolTest,
} from "@/lib/report-sections";
import {
  amenitiesScore,
  commuteScore,
  eqaoMean,
  neighbourhoodScore,
  safetyScore,
  type SectionScore,
  schoolsScore,
  upsideScore,
} from "@/lib/section-scores";
import {
  destinationTime,
  TRAVEL_MODES,
  type TravelMode,
  type TravelTimes,
  travelTime,
} from "@/lib/travel";
import { allSchools, dominantHomeType } from "./report-insights";
import { SECTION_ACCENT } from "./section-theme";
import type { TabId } from "./report-tabs";
import type { ReportSectionsData } from "./section-data";

/** Lower, similar or higher than a reference (e.g. crime vs the province). */
export function compareIndex(value: number | null, reference: number | null) {
  if (value == null || reference == null || reference === 0) return null;
  const ratio = value / reference;
  return ratio < 0.85 ? "Lower" : ratio > 1.15 ? "Higher" : "Similar";
}

/**
 * Headline crime tile: the neighbourhood ranking within its city where we
 * have one (Toronto, Ottawa, Vancouver, Edmonton, Winnipeg),
 * else the local police service's Crime Severity Index against its province.
 */
export function crimeTile(safety: SafetyData) {
  const { crime, areaCrime } = safety;
  if (crime?.lowerRateThanShare != null) {
    const share = crime.lowerRateThanShare;
    return {
      label: "Lower crime than",
      value: `${Math.round(share * 100)}%`,
      caption: `of ${crimeCity(crime)} areas`,
      color: share >= 0.5 ? "#16a34a" : "#d97706",
      gauge: share,
    };
  }
  if (areaCrime?.csi != null) {
    const vs = compareIndex(areaCrime.csi, areaCrime.province.csi);
    const province = areaCrime.level === "province";
    return {
      label: "Crime severity",
      value: String(Math.round(areaCrime.csi)),
      caption: province
        ? `${areaCrime.province.name} overall`
        : `${vs ?? "vs"} ${areaCrime.province.name} (${areaCrime.province.csi?.toFixed(0) ?? "—"})`,
      color: province ? undefined : vs === "Higher" ? "#d97706" : "#16a34a",
      gauge: null,
    };
  }
  return {
    label: "Crime",
    value: "—",
    caption: "Not available",
    color: undefined,
    gauge: null,
  };
}

export type SectionTile = {
  id:
    "amenities" | "commute" | "schools" | "safety" | "neighbourhood" | "upside";
  label: string;
  icon: LucideIcon;
  accent: string;
  tab: TabId;
  job: JobKind;
  score: SectionScore | null;
  caption: string;
  empty: string;
};

/**
 * The Overview's section tiles: one 1–5 score per section with a caption.
 * Score and caption both follow the travel mode. Shared with comparisons.
 */
export function sectionTiles(
  data: ReportSectionsData,
  mode: TravelMode,
): SectionTile[] {
  const { amenities, commute, schools, demographics, safety, upside } = data;
  const mins = (p: TravelTimes) => travelTime(p, mode).minutes;
  const unit = `min ${TRAVEL_MODES[mode].verb}`;
  const crimeKpi = safety ? crimeTile(safety) : null;
  const nearbySchools = allSchools(schools).slice(0, 4);
  const homeType = dominantHomeType(demographics);
  const area = demographics?.area.values;
  const fastest = (places: TravelTimes[]) =>
    places.length ? Math.min(...places.map(mins)) : null;
  const amenityTimes = amenities
    ? CORE_AMENITY_CATEGORIES.map((c) =>
        fastest(amenities.categories[c.id] ?? []),
      ).filter((m): m is number => m != null)
    : [];
  // Faster of transit and the selected mode, per destination.
  const tripTimes = (commute?.destinations ?? []).flatMap((d) => {
    const options = [d.transitMinutes, destinationTime(d, mode).minutes].filter(
      (m): m is number => m != null,
    );
    return options.length ? [Math.min(...options)] : [];
  });
  const schoolEqaos = nearbySchools
    .map((s) => eqaoMean(s.results))
    .filter((v): v is number => v != null);
  const test = schools ? schoolTest(schools) : null;
  const provincialEqao = schools
    ? eqaoMean(schools.provincialAverage as School["results"])
    : null;
  const average = (values: number[]) =>
    Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const applications = upside?.development?.applications.length ?? 0;

  return [
    {
      id: "amenities",
      label: "Amenities",
      icon: StoreIcon,
      accent: SECTION_ACCENT.amenities,
      tab: "amenities",
      job: JOB_KINDS.amenities,
      score: amenitiesScore(amenities, mode),
      caption: amenityTimes.length
        ? `avg ${average(amenityTimes)} ${unit} · ${amenityTimes.filter((m) => m <= 15).length} of ${CORE_AMENITY_CATEGORIES.length} within 15`
        : "Nothing found nearby",
      empty: "No amenity data",
    },
    {
      id: "commute",
      label: "Commute",
      icon: RouteIcon,
      accent: SECTION_ACCENT.commute,
      tab: "commute",
      job: JOB_KINDS.commute,
      score: commuteScore(commute, mode),
      caption: tripTimes.length
        ? `avg ${average(tripTimes)} min to ${tripTimes.length} destinations`
        : "Transit access nearby",
      empty: "No commute data",
    },
    {
      id: "schools",
      label: "Schools",
      icon: GraduationCapIcon,
      accent: SECTION_ACCENT.schools,
      tab: "schools",
      job: JOB_KINDS.schools,
      score: schoolsScore(schools, mode),
      caption: schoolEqaos.length && test
        ? `${test.name} avg ${test.format(average(schoolEqaos))}${provincialEqao != null ? ` · ${test.place} ${test.format(provincialEqao)}` : ""}`
        : `${nearbySchools.length} schools nearby`,
      empty: "No school data",
    },
    {
      id: "safety",
      label: "Safety",
      icon: ShieldCheckIcon,
      accent: SECTION_ACCENT.safety,
      tab: "safety",
      job: JOB_KINDS.safety,
      score: safetyScore(safety),
      caption: crimeKpi
        ? `${crimeKpi.label === "Lower crime than" ? `Less crime than ${crimeKpi.value}` : `Crime ${crimeKpi.caption.toLowerCase()}`}`
        : "Crime, flood and noise",
      empty: "No safety data",
    },
    {
      id: "neighbourhood",
      label: "Neighbourhood",
      icon: UsersIcon,
      accent: SECTION_ACCENT.neighbourhood,
      tab: "neighbourhood",
      job: JOB_KINDS.demographics,
      score: neighbourhoodScore(demographics),
      caption: [
        area?.owners != null ? `${Math.round(area.owners)}% owners` : null,
        homeType ? `mostly ${homeType.label.toLowerCase()}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      empty: "No census data",
    },
    {
      id: "upside",
      label: "Upside",
      icon: TrendingUpIcon,
      accent: SECTION_ACCENT.upside,
      tab: "upside",
      job: JOB_KINDS.upside,
      score: upsideScore(upside),
      caption: `${upside?.projects.length ?? 0} projects · ${applications} applications`,
      empty: "No project data",
    },
  ];
}
