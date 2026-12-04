"use client";

import { LockIcon, LockOpenIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DashCard } from "./dash-card";
import { useLockedScore, useReportAccess } from "./report-access";
import {
  AmenitiesSkeleton,
  CommuteSkeleton,
  ListSkeleton,
  NeighbourhoodSkeleton,
  SafetySkeleton,
  SchoolsSkeleton,
  UpsideSkeleton,
} from "./report-skeletons";
import { ScoreBar } from "./score-bar";
import { useRequestUnlock } from "./share-unlock";

/** What each locked tab holds, in a buyer's words. */
const TEASERS: Record<string, { skeleton: React.ReactNode; blurb: string }> = {
  amenities: {
    skeleton: <AmenitiesSkeleton />,
    blurb: "Groceries, cafés, parks and more nearby, on a map with walking times.",
  },
  neighbourhood: {
    skeleton: <NeighbourhoodSkeleton />,
    blurb: "Who lives here: households, ages, incomes and how the area is changing.",
  },
  schools: {
    skeleton: <SchoolsSkeleton />,
    blurb: "The schools nearby, how they're rated and how far they are.",
  },
  commute: {
    skeleton: <CommuteSkeleton />,
    blurb: "Transit stops close by and how long the trips that matter take.",
  },
  safety: {
    skeleton: <SafetySkeleton />,
    blurb: "Crime, flood risk, noise and air quality around the home.",
  },
  upside: {
    skeleton: <UpsideSkeleton />,
    blurb: "Transit lines, developments and projects planned nearby.",
  },
};

const REASSURANCE = "Free, no account needed. Just a one-time code.";

/** "2 of 8 sections open", as a bar: most of the report is one step away. */
function SectionsOpen() {
  const { tabs = [], locked = [] } = useReportAccess();
  const open = tabs.length - locked.length;
  if (!tabs.length) return null;
  return (
    <div className="w-full space-y-1.5">
      <Progress value={(open / tabs.length) * 100} aria-label="Sections open" />
      <p className="text-xs text-foreground/55 tabular-nums">
        You&apos;re seeing {open} of {tabs.length} sections
      </p>
    </div>
  );
}

/**
 * A shared tab the visitor hasn't unlocked yet: the tab's shape, blurred
 * (its data was never sent), under a card with its score and the unlock
 * button. The score is the hook; the reasons behind it are the reward.
 */
export function LockedTabPanel({ tab, label }: { tab: string; label: string }) {
  const requestUnlock = useRequestUnlock();
  const score = useLockedScore()(tab);
  const teaser = TEASERS[tab];

  return (
    <div className="relative min-h-[34rem] overflow-hidden rounded-xl">
      {/* Decoration only: still, blurred and out of reach. */}
      <div
        aria-hidden
        inert
        className="pointer-events-none select-none blur-[3px] [&_*]:animate-none [&_[data-slot=skeleton]]:bg-foreground/10"
      >
        {teaser?.skeleton}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-muted/20 to-muted/80" />
      <div className="absolute inset-x-0 top-8 flex justify-center px-4 sm:top-14">
        <Card className="w-full max-w-sm items-center gap-3 px-6 py-6 text-center shadow-lg">
          {score != null ? (
            <div className="w-full space-y-2">
              <p className="text-xs font-medium text-foreground/55">{label} score</p>
              <p className="flex items-baseline justify-center gap-1.5">
                <span className="text-4xl leading-none font-semibold tracking-tight tabular-nums">
                  {score.toFixed(1)}
                </span>
                <span className="text-base text-foreground/45">/ 5</span>
              </p>
              <div className="mx-auto w-40">
                <ScoreBar score={score} />
              </div>
            </div>
          ) : (
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <LockIcon aria-hidden className="size-5" />
            </span>
          )}
          <h2 className="text-base font-semibold">
            {score != null ? "See what's behind the score" : `${label} is locked`}
          </h2>
          {teaser && <p className="text-sm text-muted-foreground">{teaser.blurb}</p>}
          {requestUnlock && (
            <Button onClick={requestUnlock} className="mt-1 h-10 px-4">
              <LockOpenIcon data-icon="inline-start" aria-hidden />
              Unlock the full report
            </Button>
          )}
          <p className="text-xs text-foreground/55">{REASSURANCE}</p>
          <SectionsOpen />
        </Card>
      </div>
    </div>
  );
}

/**
 * The Overview's prompt while sections are locked: the home's best scores,
 * stated plainly, and one step to see why.
 */
export function UnlockBanner({
  scores,
}: {
  scores: { label: string; score: number | null }[];
}) {
  const requestUnlock = useRequestUnlock();
  const best = scores
    .filter((s): s is { label: string; score: number } => s.score != null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  return (
    <Card className="flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:flex">
        <SparklesIcon aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold sm:text-base">
          {best.length
            ? `Scores are in: ${best.map((s) => `${s.label} ${s.score.toFixed(1)}`).join(" · ")}`
            : `${scores.length} more sections are ready for you`}
        </p>
        <p className="text-sm text-muted-foreground">
          See the evidence behind every score: the schools, the commute, the crime numbers and
          more. {REASSURANCE}
        </p>
      </div>
      {requestUnlock && (
        <Button onClick={requestUnlock} className="h-10 shrink-0 px-4">
          <LockOpenIcon data-icon="inline-start" aria-hidden />
          Unlock the full report
        </Button>
      )}
    </Card>
  );
}

/**
 * The Overview's "Fast facts" before unlocking (its facts come from the
 * locked tabs): the card's outline, blurred, with the unlock button.
 */
export function LockedFactsCard({ className }: { className?: string }) {
  const requestUnlock = useRequestUnlock();
  return (
    <DashCard title="Fast facts" icon={SparklesIcon} className={className}>
      <div className="relative">
        <div
          aria-hidden
          inert
          className="pointer-events-none grid select-none gap-x-6 blur-[3px] sm:grid-cols-2 [&_*]:animate-none [&_[data-slot=skeleton]]:bg-foreground/10"
        >
          <ListSkeleton rows={4} trailing />
          <ListSkeleton rows={4} trailing />
        </div>
        <div className="absolute inset-0 flex items-center justify-center px-4">
          <div className="flex max-w-xs flex-col items-center gap-3 rounded-lg bg-card/90 px-4 py-3 text-center">
            <p className="text-sm text-muted-foreground">
              The nearest groceries, park and transit, the trip downtown, schools, safety and
              more.
            </p>
            {requestUnlock && (
              <Button onClick={requestUnlock} variant="outline">
                <LockIcon data-icon="inline-start" aria-hidden />
                Unlock to see them
              </Button>
            )}
          </div>
        </div>
      </div>
    </DashCard>
  );
}
