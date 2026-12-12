// Reuses another recent analysis's map lookups (Google Places searches and
// route matrices) for a home at, or near, the same spot, instead of paying
// for them again. Shared by Next.js and Trigger.dev tasks, so no
// "server-only" import here.
import type { Prisma } from "../generated/prisma/client";
import { NEIGHBOURHOOD_METERS } from "../lib/plan-limits";
import {
  type AmenitiesData,
  type AmenityCategoryId,
  JOB_KINDS,
  type NearbyPlace,
  type SharedFrom,
} from "../lib/report-sections";
import { db } from "./db";
import { distanceMeters } from "./geo";
import { adaptSection, retimePlaces } from "./location-adapt";
import { reportStore } from "./report-store";

/**
 * Sections worth reusing: the ones built from paid Google lookups, and that
 * depend only on where the home is.
 */
export const REUSABLE_KINDS = [
  JOB_KINDS.amenities,
  JOB_KINDS.commute,
  JOB_KINDS.schools,
] as const;
export type ReusableKind = (typeof REUSABLE_KINDS)[number];

/** Pins this close count as the same home: the section is copied as is. */
const SAME_HOME_METERS = 15;

/** How long a lookup stays fresh enough to reuse. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Nearby analyses considered (newest first) before picking the closest. */
const MAX_CANDIDATES = 40;

/** Where a section came from: copied (same home) or adapted (neighbourhood). */
export type Reused = { from: string; adapted: boolean };

/**
 * Fills `kind`'s section from the closest other analysis within
 * NEIGHBOURHOOD_METERS that finished it in the last 30 days (any user's: the
 * data is about the place, not the person).
 *
 * - Same home (≤ SAME_HOME_METERS): copied as is.
 * - Same neighbourhood: the donor's places are kept, re-measured from this
 *   home, with times estimated from distance and re-sorted; the section
 *   records `sharedFrom` so the report can say so.
 *
 * Only original lookups are lent (never a section that was itself adapted),
 * so results can't drift away from where they were searched. Returns null
 * when there's no donor and the lookups have to run.
 */
export async function reuseNearbySection(
  reportId: string,
  kind: ReusableKind,
): Promise<Reused | null> {
  const found = await rankedDonors(reportId, kind);
  if (!found) return null;
  const { origin, ranked } = found;

  for (const donor of ranked) {
    const data = await originalData(donor.reportId, kind);
    if (!data) continue;

    if (donor.meters <= SAME_HOME_METERS) {
      await reportStore.setSection(reportId, kind, data as Prisma.InputJsonValue);
      return { from: donor.reportId, adapted: false };
    }
    const sharedFrom: SharedFrom = {
      distanceMeters: Math.round(donor.meters),
      // Another user's address is theirs: only ever shown to its owner.
      address: donor.own ? (donor.report.property?.formattedAddress ?? null) : null,
    };
    const adapted = adaptSection(kind, data, origin, sharedFrom);
    await reportStore.setSection(reportId, kind, adapted as Prisma.InputJsonValue);
    return { from: donor.reportId, adapted: true };
  }
  return null;
}

/**
 * One on-demand amenity category for `reportId`, from the closest recent
 * analysis within NEIGHBOURHOOD_METERS that has it: as is for the same home,
 * otherwise re-measured from this home with estimated times. Null when no
 * nearby analysis has it, and it has to be searched.
 */
export async function nearbyAmenityCategory(
  reportId: string,
  categoryId: AmenityCategoryId,
): Promise<NearbyPlace[] | null> {
  const found = await rankedDonors(reportId, JOB_KINDS.amenities);
  if (!found) return null;
  for (const donor of found.ranked) {
    const data = (await originalData(donor.reportId, JOB_KINDS.amenities)) as
      | AmenitiesData
      | null;
    const places = data?.categories?.[categoryId];
    if (!places) continue;
    return donor.meters <= SAME_HOME_METERS ? places : retimePlaces(places, found.origin);
  }
  return null;
}

/**
 * Other recent analyses (any user's, last 30 days, step completed) within
 * NEIGHBOURHOOD_METERS of `reportId`'s home, closest first; the same
 * user's win ties (their address can be shown).
 */
async function rankedDonors(reportId: string, kind: ReusableKind) {
  const self = await db.report.findUnique({
    where: { id: reportId },
    select: { userId: true, property: { select: { latitude: true, longitude: true } } },
  });
  const lat = self?.property?.latitude;
  const lng = self?.property?.longitude;
  if (!self || lat == null || lng == null) return null;
  const origin = { lat, lng };

  const dLat = NEIGHBOURHOOD_METERS / 111_320;
  const dLng = dLat / Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const candidates = await db.reportSection.findMany({
    where: {
      key: kind,
      reportId: { not: reportId },
      updatedAt: { gte: new Date(Date.now() - MAX_AGE_MS) },
      report: {
        property: {
          is: {
            latitude: { gte: lat - dLat, lte: lat + dLat },
            longitude: { gte: lng - dLng, lte: lng + dLng },
          },
        },
        // Only whole results: never a step that's re-running or failed.
        jobs: { some: { kind, status: "completed" } },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: MAX_CANDIDATES,
    select: {
      reportId: true,
      report: {
        select: {
          userId: true,
          property: {
            select: { latitude: true, longitude: true, formattedAddress: true },
          },
        },
      },
    },
  });

  const ranked = candidates
    .map((c) => {
      const p = c.report.property!;
      const meters = distanceMeters(origin, { lat: p.latitude!, lng: p.longitude! });
      const own = c.report.userId === self.userId;
      return { ...c, meters, own };
    })
    .filter((c) => c.meters <= NEIGHBOURHOOD_METERS)
    .sort((a, b) => a.meters - b.meters || Number(b.own) - Number(a.own));
  return { origin, ranked };
}

/** A donor's section data, unless it was itself adapted (not an original). */
async function originalData(reportId: string, kind: ReusableKind) {
  const section = await db.reportSection.findUnique({
    where: { reportId_key: { reportId, key: kind } },
    select: { data: true },
  });
  const data = section?.data as Record<string, unknown> | null | undefined;
  return data && !data.sharedFrom ? data : null;
}
