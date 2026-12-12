"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { TravelModeProvider } from "@/components/globals/travel-mode";
import type { Branding } from "@/lib/branding";
import type { ShareableTab } from "@/lib/report-share";
import type { LockedScores } from "@/server/report-share";
import type { TravelMode } from "@/lib/travel";
import { useTRPC } from "@/trpc/client";
import { ReportAccessProvider } from "./report-access";
import { ReportDashboard } from "./report-dashboard";
import type { ReportData } from "./report-format";
import { ShareVisitTracker } from "./share-visit-tracker";

/**
 * A shared report: the owner's dashboard, read-only. The report is seeded
 * into the query cache under its usual key (and never refetched: a viewer
 * can't load the owner's query), so components that read it work as-is.
 */
export function SharedReportView({
  token,
  report,
  branding,
  travelMode,
  tabs,
  listingUrl,
  locked,
  lockedScores,
}: {
  /** The link's token: visits to it count in the agent's analytics. */
  token: string;
  /** From sharedReport() on the server: the same shape as report.byId. */
  report: unknown;
  branding: Branding;
  travelMode: TravelMode;
  /** The tabs the agent chose to share. */
  tabs: ShareableTab[];
  /** The listing page the agent gave; the address opens it (else Google Maps). */
  listingUrl: string | null;
  /** Shared tabs held back until the visitor confirms their contact. */
  locked: ShareableTab[];
  /** The locked tabs' scores, shown as a teaser. */
  lockedScores: LockedScores | null;
}) {
  const data = report as ReportData;
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  // Once, before the first render that reads it.
  useState(() => {
    const key = trpc.report.byId.queryKey({ id: data.id });
    queryClient.setQueryDefaults(key, {
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      retry: false,
    });
    queryClient.setQueryData(key, data);
    return null;
  });

  return (
    <TravelModeProvider mode={travelMode}>
      <ReportAccessProvider
        value={{
          readOnly: true,
          branding,
          tabs,
          listingUrl: listingUrl ?? undefined,
          locked,
          lockedScores: lockedScores ?? undefined,
        }}
      >
        <div className="mx-auto w-full max-w-[90rem]">
          <ReportDashboard report={data} />
        </div>
        <ShareVisitTracker token={token} defaultTab={tabs[0] ?? "overview"} />
      </ReportAccessProvider>
    </TravelModeProvider>
  );
}
