"use client";

import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  InteractiveMap,
  type MapPin,
} from "@/components/globals/report/interactive-map";
import {
  type CompareProperty,
  SIDE,
  SideChip,
  type Side,
} from "./compare-shared";

type Shown = Side | "all";

/**
 * One map with every home (each in its colour) and any pins. An
 * All / A / B… switch on the map shows one property's home and places, or
 * all of them. Pin ids start with their side ("a:…", "b:…").
 */
export function CompareMap({
  props,
  pins = [],
  className,
}: {
  props: readonly CompareProperty[];
  pins?: MapPin[];
  className?: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  // Per map: the selection underline slides between this map's options.
  const underlineId = `${useId()}-shown`;
  // Starts on all; the switch narrows it to one home and its places.
  const [picked, setShown] = useState<Shown>("all");
  // A home taken out of the comparison: back to all.
  const shown =
    picked === "all" || props.some((p) => p.side === picked) ? picked : "all";
  const located = props.filter((p) => p.home);
  const homes = useMemo(
    () =>
      props.flatMap((p) =>
        p.home && (shown === "all" || shown === p.side)
          ? [
              {
                ...p.home,
                label: SIDE[p.side].letter,
                color: SIDE[p.side].color,
                textColor: SIDE[p.side].onColor,
              },
            ]
          : [],
      ),
    [props, shown],
  );
  const visiblePins = useMemo(
    () =>
      shown === "all"
        ? pins
        : pins.filter((pin) => pin.id.startsWith(`${shown}:`)),
    [pins, shown],
  );

  if (located.length === 0) {
    return (
      <div className="grid h-64 place-items-center bg-muted text-sm text-foreground/55">
        The map appears once the addresses are located.
      </div>
    );
  }
  // The chosen property isn't located yet: fall back to whichever is.
  const framed = homes.length > 0 ? homes : null;
  return (
    <div className="relative">
      <InteractiveMap
        home={(framed ?? [])[0] ?? located[0].home!}
        homes={framed ?? undefined}
        pins={visiblePins}
        selectedId={selected}
        onSelect={setSelected}
        className={className}
      />
      {/* Which property: whenever two or more homes are on the map. */}
      {located.length > 1 && (
        <ToggleGroup
          aria-label="Show on the map"
          value={[shown]}
          onValueChange={(value) => {
            const next = value[0] as Shown | undefined;
            if (!next) return;
            setSelected(null);
            setShown(next);
          }}
          spacing={0}
          className="absolute top-3 left-3 z-10 border bg-card p-0.5 shadow-sm"
        >
          {(["all", ...located.map((p) => p.side)] as const).map((v) => (
            <ToggleGroupItem
              key={v}
              value={v}
              aria-label={
                v === "all"
                  ? "All properties"
                  : `Property ${SIDE[v].letter} only`
              }
              // Selected: an underline (no fill), sliding between options.
              className="relative h-7 gap-1.5 rounded-none px-2 text-xs text-foreground/60 hover:bg-transparent hover:text-foreground aria-pressed:bg-transparent aria-pressed:text-foreground data-pressed:bg-transparent"
            >
              {v === "all" ? (
                located.length === 2 ? "Both" : "All"
              ) : (
                <SideChip side={v} className="size-4 text-[10px]" />
              )}
              {shown === v && (
                <motion.span
                  layoutId={underlineId}
                  transition={{
                    type: "spring",
                    bounce: 0.2,
                    visualDuration: 0.3,
                  }}
                  className="absolute inset-x-1.5 bottom-0 h-0.5 bg-primary"
                />
              )}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
    </div>
  );
}
