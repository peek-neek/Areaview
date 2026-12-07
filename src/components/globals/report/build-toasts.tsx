"use client";

import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { JOB_KINDS } from "@/lib/report-sections";
import { notify } from "@/lib/notify";
import {
  isRenderActive,
  isVideoWorking,
  VIDEO_SECTION_KEY,
  type VideoSection,
  videoSectionSchema,
} from "@/lib/video";
import { useTRPC } from "@/trpc/client";
import type { ReportData } from "./report-format";
import { getSection, isJobActive } from "./report-hooks";

/**
 * Long-running work shown as a toast instead of on the page: building a
 * report or comparison, making a video and exporting its MP4.
 *
 * A page that sees the work running calls one of the `track…` functions;
 * from then on <BuildToasts> (mounted once in the root layout) polls the
 * report(s), keeps a loading toast up to date ("3 of 8 steps", "42%") and
 * swaps it for the result, with the report-ready chime when it worked. It
 * keeps going if the agent leaves the page, and then offers a button back.
 */

type Kind = "report" | "comparison" | "video" | "export";

type Build = {
  /** "<kind>:<id>". */
  key: string;
  kind: Kind;
  reportIds: string[];
  href: string;
  /** Export only: this page asked for it, so download it when it's done. */
  autoDownload?: boolean;
};

let builds: Build[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const NONE: Build[] = [];

function track(build: Build) {
  const existing = builds.find((b) => b.key === build.key);
  if (existing) {
    // Only an export request changes anything (download when done).
    if (build.autoDownload && !existing.autoDownload) {
      builds = builds.map((b) => (b === existing ? { ...b, autoDownload: true } : b));
      emit();
    }
    return;
  }
  builds = [...builds, build];
  emit();
}

function untrack(key: string) {
  builds = builds.filter((b) => b.key !== key);
  emit();
}

export const trackReportBuild = (reportId: string) =>
  track({
    key: `report:${reportId}`,
    kind: "report",
    reportIds: [reportId],
    href: `/reports/${reportId}`,
  });

export const trackComparisonBuild = (comparisonId: string, reportIds: string[]) =>
  track({
    key: `comparison:${comparisonId}`,
    kind: "comparison",
    reportIds,
    href: `/compare/${comparisonId}`,
  });

export const trackVideoBuild = (reportId: string) =>
  track({
    key: `video:${reportId}`,
    kind: "video",
    reportIds: [reportId],
    href: `/reports/${reportId}`,
  });

/** `autoDownload`: this page asked for the export (not just saw one running). */
export const trackVideoExport = (reportId: string, autoDownload = false) =>
  track({
    key: `export:${reportId}`,
    kind: "export",
    reportIds: [reportId],
    href: `/reports/${reportId}`,
    autoDownload,
  });

export const videoDownloadUrl = (reportId: string) =>
  `/api/reports/${reportId}/video/download`;

/** Downloads a file without leaving the page. */
export function startDownload(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = "";
  document.body.append(link);
  link.click();
  link.remove();
}

export function BuildToasts() {
  const active = useSyncExternalStore(subscribe, () => builds, () => NONE);
  return active.map((build) => <BuildToast key={build.key} build={build} />);
}

const STEPS = Object.values(JOB_KINDS);

const streetOf = (report: ReportData) =>
  (report.property?.formattedAddress ?? report.inputAddress).split(",")[0]!.trim();

const videoOf = (report: ReportData) =>
  getSection(report, VIDEO_SECTION_KEY, videoSectionSchema);

/** Whether this build's work is still running in this report. */
function isWorking(kind: Kind, report: ReportData) {
  if (kind === "video") return isVideoWorking(videoOf(report));
  if (kind === "export") return isRenderActive(videoOf(report));
  return report.jobs.some((j) => isJobActive(j));
}

/**
 * Everything a toast shows, worked out from the polled report(s). Kept as
 * plain data (compared as JSON) so the toast only updates when it changes.
 */
type View =
  | { phase: "working"; title: string; description: string; progress?: number }
  | {
      phase: "done";
      outcome: "ready" | "partial" | "failed";
      title: string;
      description: string;
    };

function reportView(
  kind: "report" | "comparison",
  reports: ReportData[],
  fresh: boolean,
): View {
  const jobs = reports.flatMap((r) =>
    STEPS.map((step) => r.jobs.find((j) => j.kind === step)),
  );
  const done = jobs.filter((j) => j?.status === "completed").length;
  const failed = jobs.filter((j) => j?.status === "failed").length;
  const label = reports.map(streetOf).join(" vs ");
  if (jobs.some((j) => isJobActive(j))) {
    return {
      phase: "working",
      title: `${fresh ? "Building" : "Updating"} your ${kind}`,
      description: `${label} · ${done} of ${jobs.length} steps`,
    };
  }
  if (failed === 0) {
    return { phase: "done", outcome: "ready", title: `Your ${kind} is ready`, description: label };
  }
  if (done === 0) {
    return {
      phase: "done",
      outcome: "failed",
      title: `Your ${kind} couldn't be built`,
      description: `${label}. Try again in a moment.`,
    };
  }
  return {
    phase: "done",
    outcome: "partial",
    title: `Your ${kind} is ready, with gaps`,
    description: `${failed} of ${jobs.length} steps couldn't load. You can retry them from the ${kind}.`,
  };
}

function videoView(report: ReportData, video: VideoSection | null): View {
  const label = streetOf(report);
  if (isVideoWorking(video)) {
    return {
      phase: "working",
      title: "Making your video",
      description: `${label} · ${
        video?.status === "voicing" ? "Recording the voiceover" : "Writing the script"
      }`,
    };
  }
  return video?.status === "ready"
    ? { phase: "done", outcome: "ready", title: "Your video is ready", description: label }
    : {
        phase: "done",
        outcome: "failed",
        title: "The video couldn't be made",
        description: video?.error ?? "Try again shortly.",
      };
}

function exportView(report: ReportData, video: VideoSection | null): View {
  const render = video?.render;
  if (isRenderActive(video)) {
    return {
      phase: "working",
      title: "Exporting your MP4",
      description: streetOf(report),
      progress: Math.round((render?.progress ?? 0) * 100),
    };
  }
  return render?.status === "ready"
    ? { phase: "done", outcome: "ready", title: "Your MP4 is ready", description: streetOf(report) }
    : {
        phase: "done",
        outcome: "failed",
        title: "The MP4 couldn't be exported",
        description: render?.error ?? "Try again shortly.",
      };
}

function BuildToast({ build }: { build: Build }) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  // A report with no finished steps when this started is being built, not
  // updated (a retried step, a background refresh).
  const [fresh] = useState(() =>
    build.reportIds.every((id) =>
      (queryClient.getQueryData(trpc.report.byId.queryKey({ id }))?.jobs ?? []).every(
        (j) => j.status !== "completed",
      ),
    ),
  );
  const results = useQueries({
    queries: build.reportIds.map((id) =>
      trpc.report.byId.queryOptions(
        { id },
        {
          refetchInterval: (query) => {
            const report = query.state.data;
            return report && isWorking(build.kind, report) ? 2500 : false;
          },
        },
      ),
    ),
  });
  const lost = results.some((r) => r.isError || (r.isSuccess && r.data == null));
  const reports = results.map((r) => r.data);
  const loaded = reports.every((r): r is ReportData => r != null);

  let view: View | null = null;
  if (loaded) {
    if (build.kind === "report" || build.kind === "comparison") {
      view = reportView(build.kind, reports, fresh);
    } else {
      const report = reports[0]!;
      const video = videoOf(report);
      view = build.kind === "video" ? videoView(report, video) : exportView(report, video);
    }
  }
  const state = lost ? "lost" : view && JSON.stringify(view);
  const toastId = `build:${build.key}`;

  useEffect(() => {
    if (!state) return;
    if (state === "lost") {
      // Deleted, or signed out: stop quietly.
      notify.dismiss(toastId);
      untrack(build.key);
      return;
    }
    const view = JSON.parse(state) as View;
    if (view.phase === "working") {
      notify.loading(view.title, {
        id: toastId,
        description: view.description,
        progress: view.progress,
      });
      return;
    }

    // Read here, not with usePathname: that would need a Suspense boundary
    // in the root layout under Cache Components.
    const away = window.location.pathname !== build.href;
    const open = away ? { label: "Open", onClick: () => router.push(build.href) } : undefined;
    const options = { id: toastId, description: view.description };

    if (build.kind === "export" && view.outcome === "ready") {
      const url = videoDownloadUrl(build.reportIds[0]!);
      if (build.autoDownload) {
        startDownload(url);
        notify.reportReady(view.title, { ...options, description: "Downloading now." });
      } else {
        notify.reportReady(view.title, {
          ...options,
          action: { label: "Download", onClick: () => startDownload(url) },
        });
      }
    } else if (view.outcome === "ready") {
      notify.reportReady(view.title, { ...options, action: open });
    } else if (view.outcome === "partial") {
      notify.warning(view.title, { ...options, action: open, timeout: 9000 });
    } else {
      notify.error(view.title, { ...options, action: open });
    }
    untrack(build.key);
  }, [state, toastId, build.key, build.kind, build.href, build.autoDownload, build.reportIds, router]);

  return null;
}
