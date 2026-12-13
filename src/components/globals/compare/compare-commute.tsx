"use client";

import {
  LayoutGridIcon,
  MapPinnedIcon,
  PlaneIcon,
  RouteIcon,
  TrainFrontIcon,
} from "lucide-react";
import { cn } from "cn";
import { useMemo, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTravelMode } from "@/components/globals/travel-mode";
import { destinationTime } from "@/lib/travel";
import {
  type CommuteData,
  DESTINATION_KINDS,
  type DestinationKind,
  JOB_KINDS,
  TRANSIT_KINDS,
  type TransitKind,
} from "@/lib/report-sections";
import { chipClass } from "@/components/globals/report/amenities-tab";
import {
  DESTINATION_ICONS,
  destinationKind,
  FilterChips,
} from "@/components/globals/report/commute-tab";
import { TRANSIT_ICONS } from "@/components/globals/report/transit-icons";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { CompareMap } from "./compare-map";
import { sidePins } from "./compare-places";
import {
  best,
  bestOf,
  compareLayout,
  type CompareProperty,
  placeCell,
  SideChip,
} from "./compare-shared";
import { type CompareRow, CompareTable, statesOf } from "./compare-table";

const REACH = 15;
const KINDS = Object.keys(TRANSIT_KINDS) as TransitKind[];
/** "All" on the map: the nearest few stops of every kind, like a single report. */
const ALL_PER_KIND = 3;

type Destination = CommuteData["destinations"][number];

export function CompareCommute({
  props,
}: {
  props: readonly CompareProperty[];
}) {
  const travel = useTravelMode();
  const layout = compareLayout(props.length);
  const states = statesOf(props, JOB_KINDS.commute, (p) => p.data.commute);

  // Destinations: the same downtowns and airports, matched by name.
  const labels = [
    ...new Set(
      props.flatMap((p) =>
        (p.data.commute?.destinations ?? []).map((d) => d.label),
      ),
    ),
  ];
  const trip = (d: Destination | undefined) => {
    if (!d) return null;
    const own = destinationTime(d, travel.mode).minutes;
    const best = Math.min(
      ...[d.transitMinutes, own].filter((m): m is number => m != null),
    );
    return {
      own,
      transit: d.transitMinutes,
      best: Number.isFinite(best) ? best : null,
    };
  };
  // Destinations: all, or only downtowns / airports (when both kinds exist).
  const [destFilter, setDestFilter] = useState<DestinationKind | "all">("all");
  const kindOfLabel = (label: string): DestinationKind => {
    const d = props
      .map((p) =>
        p.data.commute?.destinations.find((x) => x.label === label),
      )
      .find(Boolean);
    return d ? destinationKind(d) : "downtown";
  };
  const destKinds = (
    Object.keys(DESTINATION_KINDS) as DestinationKind[]
  ).filter((k) => labels.some((l) => kindOfLabel(l) === k));
  const shownLabels = labels.filter(
    (l) => destFilter === "all" || kindOfLabel(l) === destFilter,
  );
  const destinationRows: CompareRow[] = shownLabels.map((label) => {
    const find = (p: CompareProperty) =>
      p.data.commute?.destinations.find((d) => d.label === label);
    const trips = props.map((p) => trip(find(p)));
    const cell = (x: ReturnType<typeof trip>) => {
      if (!x || x.best == null) return null;
      return {
        value:
          x.transit != null
            ? `${x.transit} min transit`
            : `${x.own} min ${travel.verb}`,
        sub:
          x.transit != null && x.own != null
            ? `${x.own} min ${travel.verb}`
            : undefined,
      };
    };
    const airport =
      /airport/i.test(label) || props.some((p) => find(p)?.kind === "airport");
    return {
      id: label,
      label,
      icon: airport ? PlaneIcon : MapPinnedIcon,
      cells: trips.map(cell),
      winner: bestOf(
        props.map((p, i) => [p.side, trips[i]?.best] as const),
        { higher: false, tolerance: 2 },
      ),
    };
  });

  const stations = (p: CompareProperty, kind: TransitKind) =>
    [...(p.data.commute?.stations ?? [])]
      .filter((s) => s.kind === kind)
      .sort((x, y) => travel.time(x).minutes - travel.time(y).minutes);
  const stopRows: CompareRow[] = KINDS.map((kind) => {
    const meta = TRANSIT_KINDS[kind];
    const nearest = (p: CompareProperty) => stations(p, kind)[0];
    const count = (p: CompareProperty) =>
      stations(p, kind).filter((s) => travel.time(s).minutes <= REACH).length;
    const cell = (p: CompareProperty) => {
      const n = nearest(p);
      if (!n) return p.data.commute ? { value: "None nearby" } : null;
      return placeCell(
        n,
        travel,
        `${n.name} · ${count(p)} within ${REACH} min`,
      );
    };
    const mins = (p: CompareProperty) => {
      const n = nearest(p);
      return n ? travel.time(n).minutes : p.data.commute ? 999 : null;
    };
    return {
      id: kind,
      label: meta.label,
      icon: TRANSIT_ICONS[kind],
      iconColor: meta.color,
      cells: props.map(cell),
      winner: best(props, mins, { higher: false, tolerance: 1 }),
    };
  });

  const firstKind =
    KINDS.find((k) => props.some((p) => stations(p, k).length > 0)) ??
    "subway";
  // "All" (the nearest few of each kind) or one kind, like a single report.
  const [picked, setKind] = useState<TransitKind | "all" | null>(null);
  const kind = picked ?? firstKind;
  /** One side's stops on the map, quickest first. */
  const mapStops = (p: CompareProperty) =>
    kind === "all"
      ? KINDS.flatMap((k) => stations(p, k).slice(0, ALL_PER_KIND)).sort(
          (x, y) => travel.time(x).minutes - travel.time(y).minutes,
        )
      : stations(p, kind).slice(0, 8);
  const pins = useMemo(
    () =>
      props.flatMap((p) =>
        sidePins(p, mapStops(p), {
          icon: TrainFrontIcon,
          eyebrow: "Stop",
          iconFor: (stop) => TRANSIT_ICONS[stop.kind],
          eyebrowFor: (stop) => TRANSIT_KINDS[stop.kind].label,
          colorFor: (stop) => TRANSIT_KINDS[stop.kind].color,
          travel,
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt per kind, data and mode
    [props, kind, travel.mode],
  );
  const departure = props.find((p) => p.data.commute?.departureLabel)?.data
    .commute?.departureLabel;

  return (
    <div className={layout.grid}>
      <div className={layout.main}>
        {destKinds.length > 1 && (
          <FilterChips
            label="Destination type"
            value={destFilter}
            onChange={setDestFilter}
            options={destKinds.map((k) => ({
              value: k,
              label: DESTINATION_KINDS[k].label,
              icon: DESTINATION_ICONS[k],
              meta: String(labels.filter((l) => kindOfLabel(l) === k).length),
            }))}
          />
        )}
        <CompareTable
          title="Trips"
          icon={RouteIcon}
          props={props}
          rows={destinationRows}
          states={states}
          footer={
            departure
              ? `Transit and driving times for ${departure}.`
              : undefined
          }
        />
        <CompareTable
          title="Transit stops"
          icon={TrainFrontIcon}
          props={props}
          rows={stopRows}
          states={states}
        />
      </div>

      <div className={layout.aside}>
        <ToggleGroup
          aria-label="Kind of stop on the map"
          value={[kind]}
          onValueChange={(value) => {
            const next = value[0] as TransitKind | "all" | undefined;
            if (next) setKind(next);
          }}
          spacing={1}
          className="flex w-full flex-wrap justify-start"
        >
          <ToggleGroupItem
            value="all"
            className={cn(chipClass, "px-2.5 py-1.5 text-xs")}
          >
            <LayoutGridIcon aria-hidden />
            All
          </ToggleGroupItem>
          {KINDS.map((k) => {
            const Icon = TRANSIT_ICONS[k];
            return (
              <ToggleGroupItem
                key={k}
                value={k}
                className={cn(chipClass, "px-2.5 py-1.5 text-xs")}
              >
                <Icon aria-hidden style={{ color: TRANSIT_KINDS[k].color }} />
                {TRANSIT_KINDS[k].label}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
        <div className={cn(WIDGET, "overflow-hidden")}>
          <CompareMap
            props={props}
            pins={pins}
            className="h-[24rem] lg:h-[30rem]"
          />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-2.5 text-xs text-foreground/55">
            <span className="font-medium text-foreground">
              {kind === "all"
                ? `The ${ALL_PER_KIND} nearest of each kind`
                : TRANSIT_KINDS[kind].label}
            </span>
            {props.map((p) => (
              <span key={p.side} className="flex items-center gap-1.5">
                <SideChip side={p.side} className="size-4 text-[10px]" />
                {kind === "all"
                  ? `${mapStops(p).length} shown`
                  : `${stations(p, kind).length} nearby`}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}
