"use client";

import { LayoutGridIcon, StoreIcon } from "lucide-react";
import { cn } from "cn";
import { useMemo, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTravelMode } from "@/components/globals/travel-mode";
import {
  AMENITY_CATEGORIES,
  type AmenityCategoryId,
  CORE_AMENITY_CATEGORIES,
  isAmenityLoaded,
  JOB_KINDS,
  ON_DEMAND_AMENITY_IDS,
} from "@/lib/report-sections";
import {
  type AmenityFilter,
  chipClass,
} from "@/components/globals/report/amenities-tab";
import { AMENITY_ICONS } from "@/components/globals/report/amenity-icons";
import { useLoadAmenityCategory } from "@/components/globals/report/report-hooks";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { CompareMap } from "./compare-map";
import { sidePins } from "./compare-places";
import {
  best,
  compareLayout,
  type CompareProperty,
  SideChip,
} from "./compare-shared";
import { type CompareRow, CompareTable, statesOf } from "./compare-table";

/** Places this many minutes away or less count as "within reach". */
const REACH = 15;
/** "All" on the map: the nearest few of every kind, like a single report. */
const ALL_PER_CATEGORY = 3;

export function CompareAmenities({
  props,
}: {
  props: readonly CompareProperty[];
}) {
  const travel = useTravelMode();
  const layout = compareLayout(props.length);
  // "All" (the nearest few of each kind) or one kind, like a single report.
  const [category, setCategory] = useState<AmenityFilter>("groceries");
  // On-demand categories are looked up for each home the first time
  // they're picked (see AmenitiesTab).
  const load = useLoadAmenityCategory();
  const loadedOn = (p: CompareProperty, id: AmenityCategoryId) =>
    p.data.amenities != null && isAmenityLoaded(p.data.amenities, id);
  const choose = (next: AmenityFilter) => {
    setCategory(next);
    if (next === "all") return;
    // Already on its way (a second click while it loads).
    if (load.isPending && load.variables?.category === next) return;
    for (const p of props) {
      if (p.data.amenities && !loadedOn(p, next)) {
        load.mutate({ id: p.report.id, category: next });
      }
    }
  };
  const states = statesOf(props, JOB_KINDS.amenities, (p) => p.data.amenities);

  /** A category's places for one side, quickest first in the travel mode. */
  const places = (p: CompareProperty, id: string) =>
    [...(p.data.amenities?.categories[id] ?? [])].sort(
      (x, y) => travel.time(x).minutes - travel.time(y).minutes,
    );
  const inReach = (p: CompareProperty, id: string) =>
    places(p, id).filter((x) => travel.time(x).minutes <= REACH).length;

  // Core categories, plus on-demand ones looked up for any home.
  const shown = AMENITY_CATEGORIES.filter(
    (c) =>
      !ON_DEMAND_AMENITY_IDS.has(c.id) || props.some((p) => loadedOn(p, c.id)),
  );
  const rows: CompareRow[] = shown.map((c) => {
    const nearest = (p: CompareProperty) => places(p, c.id)[0];
    const cell = (p: CompareProperty) => {
      if (p.data.amenities && !loadedOn(p, c.id)) return { value: "Not looked up" };
      const n = nearest(p);
      if (!n) return p.data.amenities ? { value: "None nearby" } : null;
      return {
        value: `${travel.minutes(n)} ${travel.verb}`,
        sub: `${n.name} · ${inReach(p, c.id)} within ${REACH} min`,
      };
    };
    // Only homes where this kind was looked up take part.
    return {
      id: c.id,
      label: c.label,
      icon: AMENITY_ICONS[c.id],
      iconColor: c.color,
      cells: props.map(cell),
      winner: best(
        props,
        (p) => {
          if (!loadedOn(p, c.id)) return null;
          const n = nearest(p);
          return n ? travel.time(n).minutes : 999;
        },
        { higher: false, tolerance: 1 },
      ),
    };
  });
  // Over the core categories, which every analysis has.
  const total = (p: CompareProperty) =>
    p.data.amenities
      ? CORE_AMENITY_CATEGORIES.filter((c) => inReach(p, c.id) > 0).length
      : null;
  rows.unshift({
    id: "reach",
    label: `Categories within ${REACH} min`,
    hint: "Of every kind of place we look for",
    icon: StoreIcon,
    cells: props.map((p) =>
      total(p) != null
        ? { value: `${total(p)} of ${CORE_AMENITY_CATEGORIES.length}` }
        : null,
    ),
    winner: best(props, total),
  });

  const meta =
    category === "all"
      ? null
      : AMENITY_CATEGORIES.find((c) => c.id === category)!;
  /**
   * One side's places on the map: the chosen kind, or for "All" the nearest
   * few of every kind (one pin per place), quickest first.
   */
  const mapPlaces = (p: CompareProperty) => {
    if (category !== "all") {
      return places(p, category).map((place) => ({ ...place, kind: category }));
    }
    const seen = new Set<string>();
    return AMENITY_CATEGORIES.flatMap((c) =>
      places(p, c.id)
        .slice(0, ALL_PER_CATEGORY)
        .map((place) => ({ ...place, kind: c.id })),
    )
      .filter((place) => !seen.has(place.id) && seen.add(place.id))
      .sort((x, y) => travel.time(x).minutes - travel.time(y).minutes);
  };
  const labelOf = (id: AmenityCategoryId) =>
    AMENITY_CATEGORIES.find((c) => c.id === id)!.label;
  const pins = useMemo(
    () =>
      props.flatMap((p) =>
        sidePins(p, mapPlaces(p), {
          icon: StoreIcon,
          eyebrow: "Place",
          iconFor: (place) => AMENITY_ICONS[place.kind],
          eyebrowFor: (place) => labelOf(place.kind),
          colorFor: (place) =>
            AMENITY_CATEGORIES.find((c) => c.id === place.kind)!.color,
          travel,
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt per category, data and mode
    [props, category, travel.mode],
  );

  return (
    <div className={layout.grid}>
      <CompareTable
        title="Nearest of each"
        icon={StoreIcon}
        props={props}
        rows={rows}
        states={states}
        className={layout.wide ? undefined : "lg:col-span-7"}
      />

      {/* One map: pick a kind of place to see it around every home. */}
      <div className={layout.aside}>
        <ToggleGroup
          aria-label="Kind of place on the map"
          value={[category]}
          onValueChange={(value) => {
            const next = value[0] as AmenityFilter | undefined;
            if (next) choose(next);
          }}
          spacing={1}
          className="flex w-full flex-wrap justify-start"
        >
          <ToggleGroupItem
            value="all"
            aria-label="All kinds"
            className={cn(chipClass, "px-2.5 py-1.5 text-xs")}
          >
            <LayoutGridIcon aria-hidden />
            All
          </ToggleGroupItem>
          {AMENITY_CATEGORIES.map((c) => {
            const Icon = AMENITY_ICONS[c.id];
            return (
              <ToggleGroupItem
                key={c.id}
                value={c.id}
                aria-label={c.label}
                className={cn(chipClass, "px-2.5 py-1.5 text-xs")}
              >
                <Icon aria-hidden style={{ color: c.color }} />
                <span className="hidden sm:inline">{c.label}</span>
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
              {meta
                ? meta.label
                : `The ${ALL_PER_CATEGORY} nearest of each kind`}
            </span>
            {props.map((p) => (
              <span key={p.side} className="flex items-center gap-1.5">
                <SideChip side={p.side} className="size-4 text-[10px]" />
                {mapPlaces(p).length} {meta ? "nearby" : "shown"}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}
