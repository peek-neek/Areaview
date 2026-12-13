"use client";

import {
  BuildingIcon,
  ConstructionIcon,
  HardHatIcon,
  LayersIcon,
  TrainFrontIcon,
  TrendingUpIcon,
} from "lucide-react";
import { cn } from "cn";
import { useMemo } from "react";
import {
  JOB_KINDS,
  PROJECT_CATEGORIES,
  type ProjectCategory,
  type UpsideData,
} from "@/lib/report-sections";
import type { MapPin } from "@/components/globals/report/interactive-map";
import { formatDistance } from "@/components/globals/report/report-format";
import {
  PROJECT_ICONS,
  projectCategory,
} from "@/components/globals/report/upside-tab";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { CompareMap } from "./compare-map";
import {
  bestOf,
  compareLayout,
  type CompareProperty,
  SIDE,
  SideChip,
} from "./compare-shared";
import { type CompareRow, CompareTable, statesOf } from "./compare-table";

const CATEGORIES = Object.keys(PROJECT_CATEGORIES) as ProjectCategory[];

export function CompareUpside({
  props,
}: {
  props: readonly CompareProperty[];
}) {
  const layout = compareLayout(props.length);
  const states = statesOf(props, JOB_KINDS.upside, (p) => p.data.upside);
  const upside = props.map((p) => p.data.upside);
  const count = (u: UpsideData | null, fn: (u: UpsideData) => number) =>
    u ? fn(u) : null;
  const transitBuilds = (u: UpsideData) =>
    u.projects.filter(
      (p) => p.category === "Transit" && p.status === "Under construction",
    ).length;
  const applications = (u: UpsideData) =>
    u.development?.applications.length ?? 0;
  const num = (v: number | null, sub?: string) =>
    v != null ? { value: v.toLocaleString("en-CA"), sub } : null;
  /** A row's winner from each home's upside data, in props order. */
  const bestBy = (value: (u: UpsideData | null) => number | null) =>
    bestOf(props.map((p, i) => [p.side, value(upside[i])] as const));
  const projects = (u: UpsideData | null) => count(u, (x) => x.projects.length);
  const building = (u: UpsideData | null) => count(u, transitBuilds);

  const glance: CompareRow[] = [
    {
      id: "projects",
      label: "Public projects nearby",
      hint: "Planned or under construction",
      icon: HardHatIcon,
      cells: upside.map((u) => num(projects(u))),
      winner: bestBy(projects),
    },
    {
      id: "transit",
      label: "Transit being built",
      icon: TrainFrontIcon,
      cells: upside.map((u) => num(building(u))),
      winner: bestBy(building),
    },
    {
      id: "applications",
      label: "Development applications",
      hint: "Within 500 m",
      icon: ConstructionIcon,
      cells: upside.map((u) =>
        u?.development
          ? num(applications(u), u.development.municipality ?? undefined)
          : u
            ? { value: "Not connected", sub: u.developmentNote ?? undefined }
            : null,
      ),
    },
    {
      id: "units",
      label: "New homes proposed",
      icon: BuildingIcon,
      cells: upside.map((u) => num(u?.development?.totalUnits ?? null)),
    },
    {
      id: "storeys",
      label: "Tallest proposal",
      icon: LayersIcon,
      cells: upside.map((u) =>
        u?.development?.tallestStoreys
          ? { value: `${u.development.tallestStoreys} storeys` }
          : null,
      ),
    },
  ];

  // Per kind of project: how many, and the nearest.
  const categoryRows: CompareRow[] = CATEGORIES.flatMap((cat) => {
    const list = (u: UpsideData | null) =>
      (u?.projects ?? [])
        .filter((p) => p.category === cat)
        .sort((x, y) => x.distanceMeters - y.distanceMeters);
    if (upside.every((u) => list(u).length === 0)) return [];
    const cell = (u: UpsideData | null) => {
      if (!u) return null;
      const l = list(u);
      return l.length
        ? {
            value: `${l.length} · ${formatDistance(l[0].distanceMeters)}`,
            sub: `${l[0].name}${l[0].targetCompletion ? ` · ${l[0].targetCompletion}` : ""}`,
          }
        : { value: "None" };
    };
    return [
      {
        id: cat,
        label: PROJECT_CATEGORIES[cat].label,
        hint: "Count · nearest",
        icon: HardHatIcon,
        iconColor: PROJECT_CATEGORIES[cat].color,
        cells: upside.map(cell),
        winner: bestBy((u) => (u ? list(u).length : null)),
      },
    ];
  });

  const pins = useMemo(
    () =>
      props.flatMap((p): MapPin[] => {
        const side = p.side;
        return (p.data.upside?.projects ?? [])
          .slice(0, 10)
          .map((project, i) => ({
            id: `${side}:${project.id}`,
            lat: project.lat,
            lng: project.lng,
            badge: `${SIDE[side].letter}${i + 1}`,
            // In the project category's colour and icon, as on a single
            // report; the badge says which home.
            color: projectCategory(project.category).color,
            icon: PROJECT_ICONS[project.category] ?? HardHatIcon,
            title: project.name,
            eyebrow: `${projectCategory(project.category).label} · near ${SIDE[side].letter}`,
            facts: [
              { label: project.status },
              { label: formatDistance(project.distanceMeters) },
              ...(project.targetCompletion
                ? [{ label: project.targetCompletion }]
                : []),
            ],
            href: project.website ?? undefined,
            linkLabel: "Project page",
          }));
      }),
    [props],
  );

  return (
    <div className={layout.grid}>
      <div className={layout.main}>
        <CompareTable
          title="What's coming"
          icon={TrendingUpIcon}
          props={props}
          rows={glance}
          states={states}
        />
        {categoryRows.length > 0 && (
          <CompareTable
            title="Projects by kind"
            icon={HardHatIcon}
            props={props}
            rows={categoryRows}
            states={states}
            footer="Public projects within each kind's reach of the home."
          />
        )}
      </div>
      <div
        className={cn(
          WIDGET,
          "overflow-hidden",
          !layout.wide && "lg:sticky lg:top-32 lg:col-span-5",
        )}
      >
        <CompareMap
          props={props}
          pins={pins}
          className="h-[24rem] lg:h-[30rem]"
        />
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-2.5 text-xs text-foreground/55">
          <span className="font-medium text-foreground">Projects</span>
          {props.map((p) => (
            <span key={p.side} className="flex items-center gap-1.5">
              <SideChip side={p.side} className="size-4 text-[10px]" />
              {p.data.upside?.projects.length ?? 0} nearby
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
