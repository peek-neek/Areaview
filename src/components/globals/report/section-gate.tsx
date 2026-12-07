"use client";

import { Reveal } from "@/components/globals/reveal";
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
  // While the step runs with nothing to show yet: the skeleton. Whatever
  // comes next (the content, or a failed / empty note) takes its place
  // and eases in there.
  // While a step re-runs, keep showing what we have; the tab and progress
  // strip already show that it's updating.
  const loading = isJobActive(job) && !data;

  let body: React.ReactNode;
  if (data) {
    // Always the same wrapper, so the content never remounts.
    body = <div className={contentClassName}>{children(data)}</div>;
  } else if (!job && labels.missing && report.property) {
    body = (
      <SectionMissing reportId={report.id} kind={kind} label={labels.missing} />
    );
  } else if (job?.status === "failed") {
    body = (
      <SectionFailed
        reportId={report.id}
        kind={kind}
        job={job}
        title={labels.failed}
      />
    );
  } else {
    body = <p className="text-sm text-foreground/60">{labels.empty}</p>;
  }

  return (
    <Reveal
      loading={loading}
      skeleton={skeleton ?? <SectionPending label={labels.pending} />}
    >
      {body}
    </Reveal>
  );
}
