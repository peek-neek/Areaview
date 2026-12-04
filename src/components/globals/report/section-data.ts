// Parsing a report's stored sections. Plain functions (no "use client"),
// so the server can use them too (the share page's locked-tab previews).
import type { z } from "zod";
import {
  amenitiesSchema,
  type AmenitiesData,
  commuteSchema,
  type CommuteData,
  copySectionKey,
  demographicsSchema,
  type DemographicsData,
  insightsSchema,
  type InsightsData,
  listingSchema,
  type ListingData,
  SECTION_KEYS,
  safetySchema,
  type SafetyData,
  schoolsSchema,
  type SchoolsData,
  upsideSchema,
  type UpsideData,
} from "@/lib/report-sections";
import type { TravelMode } from "@/lib/travel";
import type { ReportData } from "./report-format";

export type ReportSectionsData = {
  amenities: AmenitiesData | null;
  commute: CommuteData | null;
  schools: SchoolsData | null;
  demographics: DemographicsData | null;
  safety: SafetyData | null;
  insights: InsightsData | null;
  listing: ListingData | null;
  upside: UpsideData | null;
};

/** Parsed data for a section, or null if missing/invalid. */
export function getSection<S extends z.ZodType>(
  report: ReportData,
  key: string,
  schema: S,
): z.infer<S> | null {
  const row = report.sections.find((s) => s.key === key);
  if (!row) return null;
  const parsed = schema.safeParse(row.data);
  return parsed.success ? parsed.data : null;
}

/**
 * AI copy for a travel mode: its own copy ("marketing:drive"), else the
 * report's single copy (older reports, or a mode that failed to generate).
 */
export function getCopySection<S extends z.ZodType>(
  report: ReportData,
  key: string,
  schema: S,
  mode: TravelMode,
): z.infer<S> | null {
  return (
    getSection(report, copySectionKey(key, mode), schema) ??
    getSection(report, key, schema)
  );
}

/** Every location section of a report, with AI copy for this travel mode. */
export function getReportSections(
  report: ReportData,
  mode: TravelMode,
): ReportSectionsData {
  return {
    amenities: getSection(report, SECTION_KEYS.amenities, amenitiesSchema),
    commute: getSection(report, SECTION_KEYS.commute, commuteSchema),
    schools: getSection(report, SECTION_KEYS.schools, schoolsSchema),
    demographics: getSection(
      report,
      SECTION_KEYS.demographics,
      demographicsSchema,
    ),
    safety: getSection(report, SECTION_KEYS.safety, safetySchema),
    upside: getSection(report, SECTION_KEYS.upside, upsideSchema),
    // AI copy follows the travel mode (each mode has its own copy).
    insights: getCopySection(
      report,
      SECTION_KEYS.insights,
      insightsSchema,
      mode,
    ),
    listing: getSection(report, SECTION_KEYS.listing, listingSchema),
  };
}
