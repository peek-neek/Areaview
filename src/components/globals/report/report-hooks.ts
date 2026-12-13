"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  copySectionKey,
  type JobKind,
} from "@/lib/report-sections";
import type { TravelMode } from "@/lib/travel";
import { useTravelMode } from "@/components/globals/travel-mode";
import { useTRPC } from "@/trpc/client";
import { errorText, notify } from "@/lib/notify";
import type { ReportData, ReportJob } from "./report-format";

const ACTIVE = new Set(["queued", "running"]);

export { getCopySection, getReportSections, getSection } from "./section-data";

/** Whether the report has copy written specifically for this mode. */
export const hasCopyForMode = (
  report: ReportData,
  key: string,
  mode: TravelMode,
) => report.sections.some((s) => s.key === copySectionKey(key, mode));

export function getJob(report: ReportData, kind: JobKind) {
  return report.jobs.find((j) => j.kind === kind);
}

export const isJobActive = (job?: ReportJob) =>
  job ? ACTIVE.has(job.status) : false;

export function useRerunJob(reportId: string) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { mode } = useTravelMode();
  const mutation = useMutation(
    trpc.report.rerunJob.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: trpc.report.byId.queryKey({ id: reportId }),
        }),
      // Progress and the result show in the report's build toast.
      onError: (error) =>
        notify.error("Couldn't retry that step", { description: errorText(error) }),
    }),
  );
  // Always send the current travel mode: regenerated AI copy uses it.
  return {
    ...mutation,
    mutate: (vars: { id: string; kind: JobKind }) =>
      mutation.mutate({ ...vars, travelMode: mode }),
  };
}

/**
 * Looks up an on-demand amenity category for the report (the first time
 * it's opened), then refreshes the report so it shows.
 */
/** Looks up an on-demand amenity category; refreshes the report it was for. */
export function useLoadAmenityCategory() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.report.loadAmenityCategory.mutationOptions({
      onSuccess: (_data, { id }) =>
        queryClient.invalidateQueries({
          queryKey: trpc.report.byId.queryKey({ id }),
        }),
    }),
  );
}
