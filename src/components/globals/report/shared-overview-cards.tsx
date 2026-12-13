"use client";

import {
  BuildingIcon,
  ConstructionIcon,
  DropletsIcon,
  FootprintsIcon,
  GraduationCapIcon,
  type LucideIcon,
  ShieldIcon,
  SparklesIcon,
} from "lucide-react";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTravelMode } from "@/components/globals/travel-mode";
import {
  type AmenityCategoryId,
  type InsightsData,
  TRANSIT_KINDS,
} from "@/lib/report-sections";
import { videoStats } from "@/lib/video-stats";
import { AMENITY_ICONS } from "./amenity-icons";
import { DashCard, IconTile } from "./dash-card";
import { ParagraphSkeleton } from "./report-skeletons";
import { SECTION_ACCENT } from "./section-theme";
import type { ReportSectionsData } from "./overview-tab";
import { allSchools } from "./report-insights";
import { TRANSIT_ICONS } from "./transit-icons";

type Fact = {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  /** The section it comes from (its colour). */
  accent: string;
};

/**
 * Buyer-facing facts for a shared link's Overview (in place of the agent's
 * selling points): the nearest essentials, transit, schools, safety and
 * homes, each only when its tab is shared (its data is in the report).
 */
export function FastFactsCard({
  data,
  className,
}: {
  data: ReportSectionsData;
  className?: string;
}) {
  const travel = useTravelMode();
  const time = (
    p: Parameters<typeof travel.minutes>[0] & { distanceMeters: number },
  ) =>
    travel.showsTime(p)
      ? `${travel.minutes(p)} ${travel.verb}`
      : `${(p.distanceMeters / 1000).toFixed(1)} km`;
  const facts: Fact[] = [];

  const nearest = (id: AmenityCategoryId) =>
    [...(data.amenities?.categories[id] ?? [])].sort(
      (a, b) => a.distanceMeters - b.distanceMeters,
    )[0];
  for (const [id, label] of [
    ["groceries", "Groceries"],
    ["parks", "Park"],
    ["pharmacies", "Pharmacy"],
  ] as const) {
    const p = nearest(id);
    if (p)
      facts.push({
        icon: AMENITY_ICONS[id],
        label,
        value: time(p),
        hint: p.name,
        accent: SECTION_ACCENT.amenities,
      });
  }

  const stop = [...(data.commute?.stations ?? [])].sort(
    (a, b) => a.distanceMeters - b.distanceMeters,
  )[0];
  if (stop) {
    facts.push({
      icon: TRANSIT_ICONS[stop.kind],
      label: TRANSIT_KINDS[stop.kind].label,
      value: time(stop),
      hint: stop.name,
      accent: SECTION_ACCENT.commute,
    });
  }
  const downtown = data.commute?.destinations[0];
  if (
    downtown &&
    (downtown.transitMinutes != null || downtown.driveMinutes != null)
  ) {
    facts.push({
      icon: FootprintsIcon,
      label: downtown.label,
      value:
        downtown.transitMinutes != null && downtown.transitMinutes <= 90
          ? `${downtown.transitMinutes} min by transit`
          : `${downtown.driveMinutes} min by car`,
      hint:
        downtown.transitMinutes != null && downtown.driveMinutes != null
          ? `${downtown.driveMinutes} min by car`
          : undefined,
      accent: SECTION_ACCENT.commute,
    });
  }

  const schools = allSchools(data.schools);
  for (const level of ["Elementary", "Secondary"] as const) {
    const s = schools.find((x) => x.level === level);
    if (s) {
      facts.push({
        icon: GraduationCapIcon,
        label: `${level} school`,
        value: time(s),
        hint: s.name,
        accent: SECTION_ACCENT.schools,
      });
    }
  }

  // Safety and homes: the same plain facts the video uses.
  const stats = videoStats(
    {
      amenities: null,
      commute: null,
      schools: null,
      safety: data.safety,
      demographics: data.demographics,
      upside: data.upside,
    },
    travel.mode,
  );
  for (const item of stats.safety?.items ?? []) {
    if (item.label === "Crime severity" || item.label === "Crime rate") {
      facts.push({
        icon: ShieldIcon,
        label: item.label,
        value: item.value,
        accent: SECTION_ACCENT.safety,
      });
    }
    if (item.label === "Flood") {
      facts.push({
        icon: DropletsIcon,
        label: "Flood risk",
        value: item.value,
        accent: SECTION_ACCENT.safety,
      });
    }
  }
  const homes = stats.neighbourhood;
  if (homes && (homes.homes[0] || homes.owners != null)) {
    facts.push({
      icon: BuildingIcon,
      label: "Homes nearby",
      value: homes.homes[0]
        ? `${homes.homes[0].share}% ${homes.homes[0].label.toLowerCase()}`
        : `${homes.owners}% owned`,
      hint:
        homes.owners != null && homes.homes[0]
          ? `${homes.owners}% owned`
          : undefined,
      accent: SECTION_ACCENT.neighbourhood,
    });
  }
  const projects = data.upside?.projects.length ?? 0;
  if (data.upside && projects > 0) {
    facts.push({
      icon: ConstructionIcon,
      label: "Planned nearby",
      value: `${projects} public project${projects === 1 ? "" : "s"}`,
      hint: data.upside.projects[0]?.name,
      accent: SECTION_ACCENT.upside,
    });
  }

  if (facts.length === 0) return null;
  return (
    <DashCard title="Fast facts" icon={SparklesIcon} className={className}>
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {facts.map((f) => (
          <li
            key={`${f.label}-${f.value}`}
            className="flex items-start gap-3 border-b py-2.5 last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
          >
            <IconTile icon={f.icon} accent={f.accent} size="lg" className="size-9" />
            <span className="min-w-0">
              <span className="block text-xs text-foreground/55">
                {f.label}
              </span>
              <span className="block text-sm font-semibold">{f.value}</span>
              {f.hint && (
                <span
                  className="block truncate text-xs text-foreground/55"
                  title={f.hint}
                >
                  {f.hint}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </DashCard>
  );
}

/** The report's neighbourhood write-up: the gist, the rest on request. */
export function NeighbourhoodTourCard({
  insights,
  loading = false,
  className,
}: {
  insights: InsightsData | null;
  /** Still being written: a placeholder in its place. */
  loading?: boolean;
  className?: string;
}) {
  const [more, setMore] = useState(false);
  if (!insights) {
    if (!loading) return null;
    return (
      <DashCard
        title="A day in the neighbourhood"
        icon={FootprintsIcon}
        accent={SECTION_ACCENT.neighbourhood}
        className={className}
      >
        <ParagraphSkeleton lines={4} />
      </DashCard>
    );
  }
  return (
    <DashCard
      title="A day in the neighbourhood"
      icon={FootprintsIcon}
      accent={SECTION_ACCENT.neighbourhood}
      className={className}
    >
      <Paragraphs>
        <p className="border-l-[3px] border-[#b45309] pl-3 text-base leading-snug font-semibold text-balance text-foreground">
          {insights.headline}
        </p>
        <p className={more ? undefined : "line-clamp-3"}>{insights.summary}</p>
        {more && <p className="animate-content-in">{insights.dayInTheLife}</p>}
      </Paragraphs>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setMore((m) => !m)}
        aria-expanded={more}
        className="mt-2 -ml-2 text-foreground/70"
      >
        {more ? "Show less" : "Read more"}
        <ChevronDownIcon
          data-icon="inline-end"
          aria-hidden
          className={more ? "rotate-180 transition-transform" : "transition-transform"}
        />
      </Button>
    </DashCard>
  );
}

function Paragraphs({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground/75">
      {children}
    </div>
  );
}
