"use client";

import { SparklesIcon } from "lucide-react";
import { useTravelMode } from "@/components/globals/travel-mode";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  campaignSchema,
  JOB_KINDS,
  marketingSchema,
  SECTION_KEYS,
  showingSchema,
} from "@/lib/report-sections";
import { MarketingTab } from "./marketing-tab";
import type { ReportSectionsData } from "./overview-tab";
import { PlaybookTab } from "./playbook-tab";
import type { ReportData } from "./report-format";
import { getCopySection, getJob } from "./report-hooks";
import { useReportAccess } from "./report-access";
import { MarketingSkeleton, PlaybookSkeleton } from "./report-skeletons";
import { SectionGate } from "./section-gate";

type CopyPanelProps = {
  report: ReportData;
  data: ReportSectionsData;
  /** The AI copy step is running (campaign and showing kit placeholders). */
  regenerating: boolean;
  /** Writes the campaign and showing kit (re-runs the AI copy step). */
  onGenerate: () => void;
};

/**
 * The copy step finished without the marketing kit: the analysis was made
 * before its owner was on Pro (only the neighbourhood story is written
 * then). One click writes the kit and playbook now.
 */
function needsSellerCopy(report: ReportData, hasMarketing: boolean) {
  return !hasMarketing && getJob(report, JOB_KINDS.ai)?.status === "completed";
}

function WriteSellerCopy({
  what,
  regenerating,
  onGenerate,
}: {
  what: string;
  regenerating: boolean;
  onGenerate: () => void;
}) {
  const { readOnly } = useReportAccess();
  if (readOnly) return null;
  return (
    <Empty className="border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SparklesIcon />
        </EmptyMedia>
        <EmptyTitle>Write the {what} for this home</EmptyTitle>
        <EmptyDescription>
          This analysis was made before you were on Pro. It takes about a
          minute, from the analysis you already have.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm" disabled={regenerating} onClick={onGenerate}>
          <SparklesIcon data-icon="inline-start" />
          Write it now
        </Button>
      </EmptyContent>
    </Empty>
  );
}

/** The Marketing tab for one report: listing copy, social and campaign. */
export function MarketingPanel({
  report,
  data,
  regenerating,
  onGenerate,
}: CopyPanelProps) {
  const travel = useTravelMode();
  const marketing = getCopySection(
    report,
    SECTION_KEYS.marketing,
    marketingSchema,
    travel.mode,
  );
  const campaign = getCopySection(
    report,
    SECTION_KEYS.campaign,
    campaignSchema,
    travel.mode,
  );
  if (needsSellerCopy(report, marketing != null) && !regenerating) {
    return (
      <WriteSellerCopy what="marketing kit" regenerating={regenerating} onGenerate={onGenerate} />
    );
  }
  return (
    <SectionGate
      report={report}
      kind={JOB_KINDS.ai}
      skeleton={<MarketingSkeleton />}
      data={
        data.insights && marketing
          ? { insights: data.insights, marketing }
          : null
      }
      labels={{
        pending: "Writing the marketing kit…",
        failed: "We couldn't write the marketing kit",
        empty: "The marketing kit appears once the location data is ready.",
      }}
    >
      {(ai) => (
        <MarketingTab
          reportId={report.id}
          insights={ai.insights}
          marketing={ai.marketing}
          campaign={campaign}
          campaignPending={regenerating}
          onGenerate={onGenerate}
        />
      )}
    </SectionGate>
  );
}

/** The Playbook tab for one report: talking points, objections, showing kit. */
export function PlaybookPanel({
  report,
  data,
  regenerating,
  onGenerate,
}: CopyPanelProps) {
  const travel = useTravelMode();
  const marketing = getCopySection(
    report,
    SECTION_KEYS.marketing,
    marketingSchema,
    travel.mode,
  );
  const showing = getCopySection(
    report,
    SECTION_KEYS.showing,
    showingSchema,
    travel.mode,
  );
  if (needsSellerCopy(report, marketing != null) && !regenerating) {
    return (
      <WriteSellerCopy what="showing playbook" regenerating={regenerating} onGenerate={onGenerate} />
    );
  }
  return (
    <SectionGate
      report={report}
      kind={JOB_KINDS.ai}
      skeleton={<PlaybookSkeleton />}
      data={marketing}
      labels={{
        pending: "Writing the agent playbook…",
        failed: "We couldn't write the agent playbook",
        empty: "The playbook appears once the location data is ready.",
      }}
    >
      {(m) => (
        <PlaybookTab
          reportId={report.id}
          insights={data.insights}
          playbook={m.playbook}
          showing={showing}
          showingPending={regenerating}
          onGenerate={onGenerate}
          data={data}
          home={
            report.property?.latitude != null &&
            report.property.longitude != null
              ? {
                  lat: report.property.latitude,
                  lng: report.property.longitude,
                }
              : null
          }
        />
      )}
    </SectionGate>
  );
}
