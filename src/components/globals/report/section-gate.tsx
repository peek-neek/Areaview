"use client";

import { cn } from "cn";
import { useState } from "react";
import type { JobKind } from "@/lib/report-sections";
import type { ReportData } from "./report-format";
import { getJob, isJobActive } from "./report-hooks";
import { SectionFailed, SectionMissing, SectionPending } from "./section-state";

export type SectionLabels = {
  pending: string;
  failed: string;
  empty: string;
  /** Shown for reports created before this section existed. */
  missing?: string;
};

/** Pending, failed, missing and empty states for one generated section. */
export function SectionGate<T>({
  report,
  kind,
  data,
  labels,
  skeleton,
  contentClassName,
  children,
}: {
  report: ReportData;
  kind: JobKind;
  data: T | null;
  labels: SectionLabels;
  /** Placeholder shaped like the section, shown while it's prepared. */
  skeleton?: React.ReactNode;
  /** Layout for the content's wrapper, e.g. the parent's `space-y-*` when
   *  the content is several siblings. */
  contentClassName?: string;
  children: (data: T) => React.ReactNode;
}) {
  const job = getJob(report, kind);
  // Shown a placeholder at some point: the content eases in over it. (Not
  // when it was there from the start: the page itself fades in.)
  const loading = isJobActive(job) && !data;
  const [wasLoading, setWasLoading] = useState(loading);
  if (loading && !wasLoading) setWasLoading(true);
  // Always the same wrapper, so the content never remounts.
  const content = (data: T) => (
    <div
      className={cn(
        contentClassName,
        wasLoading && "animate-content-in motion-reduce:animate-none",
      )}
    >
      {children(data)}
    </div>
  );

  if (!job && !data && labels.missing && report.property) {
    return (
      <SectionMissing reportId={report.id} kind={kind} label={labels.missing} />
    );
  }
  // While a step re-runs, keep showing what we have; the tab and progress
  // strip already show that it's updating.
  if (isJobActive(job)) {
    return data
      ? content(data)
      : (skeleton ?? <SectionPending label={labels.pending} />);
  }
  if (job?.status === "failed" && !data) {
    return (
      <SectionFailed
        reportId={report.id}
        kind={kind}
        job={job}
        title={labels.failed}
      />
    );
  }
  if (data) return content(data);
  return <p className="text-sm text-foreground/60">{labels.empty}</p>;
}
