"use client";

import { createContext, use } from "react";
import { useTravelMode } from "@/components/globals/travel-mode";
import type { TravelMode } from "@/lib/travel";
import type { Branding } from "@/lib/branding";

/**
 * How the report is being viewed. The owner's page: everything. A shared
 * link (/share/[token]): read-only, so no editing, regenerating, exports,
 * private notes or owner-only queries; `branding` is the agent's, for the
 * video's closing card (the viewer can't load it themselves).
 */
export type ReportAccess = {
  readOnly: boolean;
  branding?: Branding;
  /** A shared link: the tabs it shows (the owner's page shows them all). */
  tabs?: readonly string[];
  /** A shared link: the listing page the address opens (else Google Maps). */
  listingUrl?: string;
  /**
   * Of `tabs`, those held back until the visitor confirms their email or
   * phone: shown in the tab bar, blurred, with no data behind them.
   */
  locked?: readonly string[];
  /** The locked tabs' 1–5 scores per travel mode: a teaser, no data. */
  lockedScores?: Record<TravelMode, Partial<Record<string, number>>>;
};

const ReportAccessContext = createContext<ReportAccess>({ readOnly: false });

export const ReportAccessProvider = ReportAccessContext;

export const useReportAccess = () => use(ReportAccessContext);

/**
 * Whether a tab's content is part of this view (every tab on the owner's
 * page): shared, and not locked.
 */
export function useTabVisible() {
  const { tabs, locked } = useReportAccess();
  return (tab: string) => (!tabs || tabs.includes(tab)) && !locked?.includes(tab);
}

/**
 * Whether to show Google photos (places, transit stops, Street View of
 * schools). Only on the owner's page: Google bills every photo, again for
 * each new viewer, so a shared link shows the category icon instead. The
 * photo routes refuse share viewers too (see findOwnReport).
 */
export const useGooglePhotos = () => !useReportAccess().readOnly;

/** A locked tab's score in the current travel mode, if it has one. */
export function useLockedScore() {
  const { lockedScores } = useReportAccess();
  const { mode } = useTravelMode();
  return (tab: string): number | null => lockedScores?.[mode]?.[tab] ?? null;
}

/** Whether a tab is shared but locked until the visitor confirms. */
export function useTabLocked() {
  const { locked } = useReportAccess();
  return (tab: string) => !!locked?.includes(tab);
}
