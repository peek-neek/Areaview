"use client";

import { createContext, use } from "react";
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
};

const ReportAccessContext = createContext<ReportAccess>({ readOnly: false });

export const ReportAccessProvider = ReportAccessContext;

export const useReportAccess = () => use(ReportAccessContext);

/** Whether a tab is part of this view (every tab on the owner's page). */
export function useTabVisible() {
  const { tabs } = useReportAccess();
  return (tab: string) => !tabs || tabs.includes(tab);
}
