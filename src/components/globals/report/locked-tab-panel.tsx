"use client";

import { LockIcon, LockOpenIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useContext } from "react";
import { DashCard, IconTile, SectionAccentContext } from "./dash-card";
import { REPORT_TABS, tabAccent, type TabId } from "./report-tabs";
import { tint } from "./section-theme";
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

const REASSURANCE = "Free · no account · one-time code";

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
  const accent = useContext(SectionAccentContext);
  const icon = REPORT_TABS.find((t) => t.id === tab)?.icon ?? LockIcon;

  return (
    <div className="relative min-h-[34rem] overflow-hidden">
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
        <Card className="relative w-full max-w-sm items-center gap-3 overflow-hidden px-6 pt-7 pb-6 text-center shadow-[0_24px_64px_-20px_rgb(0_0_0/0.35)]">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent }} />
          <span aria-hidden className="pointer-events-none absolute -top-16 left-1/2 size-40 -translate-x-1/2 blur-3xl" style={{ backgroundColor: tint(accent, 25) }} />
          <IconTile icon={icon} accent={accent} size="lg" className="relative ring-[6px] ring-current/[0.07]" />
          {score != null ? (
            <div className="relative w-full space-y-2">
              <p className="text-xs font-semibold" style={{ color: accent }}>{label} score</p>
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
          ) : null}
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
  const tabs = scores.map((s) => ({
    ...s,
    tab: REPORT_TABS.find((t) => t.label === s.label),
  }));
  const best = scores
    .filter((s): s is { label: string; score: number } => s.score != null)
    .sort((a, b) => b.score - a.score)[0];

  return (
    <Card className="relative flex-col gap-4 overflow-hidden px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <span aria-hidden className="pointer-events-none absolute -top-20 -left-10 size-56 bg-primary/10 blur-3xl" />
      {/* The locked sections, as their icons with a lock on each. */}
      <ul className="relative flex gap-1" aria-label="Locked sections">
        {tabs.map(({ label, tab }) =>
          tab ? (
            <li key={label} title={label} className="relative">
              <span
                className="grid size-9 place-items-center text-white"
                style={{ backgroundColor: tabAccent(tab.id as TabId) }}
              >
                <tab.icon aria-hidden className="size-4" />
              </span>
              <LockIcon aria-hidden className="absolute -right-0.5 -bottom-0.5 size-3.5 bg-card p-0.5 text-foreground/70" />
            </li>
          ) : null,
        )}
      </ul>
      <div className="relative min-w-0 flex-1">
        <p className="text-sm font-semibold sm:text-base">
          {scores.length} sections ready for you
          {best && (
            <span className="font-normal text-foreground/55">
              {" "}· best is {best.label} {best.score.toFixed(1)}
            </span>
          )}
        </p>
        <p className="mt-0.5 text-xs text-foreground/55">{REASSURANCE}</p>
      </div>
      {requestUnlock && (
        <Button onClick={requestUnlock} className="relative h-10 shrink-0 px-4">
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
          <div className="flex max-w-xs flex-col items-center gap-3 bg-card/90 px-4 py-3 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">
              Nearest groceries, transit, schools and more.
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
