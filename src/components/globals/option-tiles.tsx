"use client";

// Choosing things without checkboxes: big tiles you press on and off, and a
// one-row segmented switch for either/or choices. Used wherever the agent
// picks what to include (share link, PDF) or who/how (access, channel).
import { CheckIcon, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "cn";
import { Toggle } from "@/components/ui/toggle";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const tintOf = (accent: string, percent: number) =>
  `color-mix(in oklch, ${accent} ${percent}%, transparent)`;

export type OptionTile<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  /** The section's colour; neutral when left out. */
  accent?: string;
  /** Small text under the label. */
  hint?: string;
  disabled?: boolean;
};

/**
 * Multi-select as a grid of tiles: pressed ones take their colour and a
 * check in the corner; the rest fade back. One tap each, big targets.
 */
export function ToggleTiles<T extends string>({
  items,
  value,
  onChange,
  className,
  label,
  density = "comfortable",
}: {
  items: readonly OptionTile<T>[];
  /** compact: one line per tile (icon, label, check) for long lists. */
  density?: "comfortable" | "compact";
  value: readonly T[];
  onChange: (next: T[]) => void;
  className?: string;
  /** For screen readers: what the tiles choose. */
  label: string;
}) {
  const set = new Set(value);
  const compact = density === "compact";
  return (
    <div role="group" aria-label={label} className={cn("grid grid-cols-2 gap-2 sm:grid-cols-4", className)}>
      {items.map((item) => {
        const on = set.has(item.id);
        const accent = item.accent ?? "var(--foreground)";
        return (
          <Toggle
            key={item.id}
            pressed={on}
            disabled={item.disabled}
            onPressedChange={(pressed) =>
              onChange(
                pressed
                  ? items.filter((i) => i.id === item.id || set.has(i.id)).map((i) => i.id)
                  : value.filter((v) => v !== item.id),
              )
            }
            style={{
              borderColor: on ? accent : undefined,
              backgroundColor: on ? tintOf(accent, 7) : undefined,
            }}
            className={cn(
              "group/tile relative h-auto border bg-card text-left whitespace-normal transition-[border-color,background-color,box-shadow] hover:bg-muted/60 aria-pressed:bg-card aria-pressed:shadow-[0_6px_16px_-10px_rgb(0_0_0/0.3)]",
              compact
                ? "min-h-11 flex-row items-center justify-start gap-2.5 py-2 pr-9 pl-2"
                : "min-h-[4.75rem] flex-col items-start justify-between gap-2 p-3",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid shrink-0 place-items-center transition-[filter,opacity] group-not-aria-pressed/tile:opacity-60 group-not-aria-pressed/tile:grayscale",
                compact ? "size-7 [&_svg]:size-3.5" : "size-7 [&_svg]:size-4",
              )}
              style={{ backgroundColor: tintOf(accent, 13), color: accent }}
            >
              <item.icon className={compact ? "size-3.5" : "size-4"} />
            </span>
            <span className={cn("min-w-0", compact ? "flex-1" : "w-full")}>
              <span
                className={cn(
                  "block text-[13px] leading-tight font-semibold group-not-aria-pressed/tile:text-foreground/60",
                  // Long words: ellipsis on one line, hyphenate on tiles.
                  compact ? "truncate" : "break-words",
                )}
                title={item.label}
              >
                {item.label}
              </span>
              {item.hint && (
                <span className="mt-0.5 block text-[11px] leading-tight font-normal text-foreground/50">
                  {item.hint}
                </span>
              )}
            </span>
            {/* The check: filled when on, an empty square when off. */}
            <span
              aria-hidden
              className={cn(
                "absolute right-2.5 grid size-4 place-items-center border border-foreground/20 text-white transition-colors group-aria-pressed/tile:border-transparent [&_svg]:size-3",
                compact ? "top-1/2 -translate-y-1/2" : "top-2.5",
              )}
              style={{ backgroundColor: on ? accent : undefined }}
            >
              {on && <CheckIcon strokeWidth={3} className="size-3" />}
            </span>
          </Toggle>
        );
      })}
    </div>
  );
}

export type SegmentOption<T extends string> = {
  id: T;
  label: string;
  icon?: LucideIcon;
  /** Gives the option its own colour (icon, and an underline when chosen). */
  color?: string;
  disabled?: boolean;
};

/** The pricing modal's Monthly / Annual feel: the fill slides across. */
const SEGMENT_SLIDE = { type: "spring", bounce: 0.15, visualDuration: 0.3 } as const;

/**
 * Either/or on one row, styled like the pricing modal's Monthly / Annual
 * switch: joined outline buttons, the chosen one filled dark, and the fill
 * slides between options. `stacked` puts each icon above its label, for
 * four or five short options.
 */
export function SegmentedChoice<T extends string>({
  options,
  value,
  onChange,
  label,
  labelledBy,
  className,
  size = "default",
  layout = "inline",
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  /** Accessible name; or `labelledBy` to point at a visible label. */
  label?: string;
  labelledBy?: string;
  className?: string;
  size?: "sm" | "default";
  layout?: "inline" | "stacked";
}) {
  const indicator = `${useId()}-segment`;
  const stacked = layout === "stacked";
  return (
    <ToggleGroup
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      value={[value]}
      onValueChange={(v) => v[0] && onChange(v[0] as T)}
      spacing={0}
      className={cn(
        "grid w-full auto-cols-fr grid-flow-col gap-0 border bg-card",
        className,
      )}
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <ToggleGroupItem
            key={o.id}
            value={o.id}
            disabled={o.disabled}
            className={cn(
              "relative w-full rounded-none border-0 border-l bg-transparent px-3 font-medium text-foreground/70 transition-colors duration-200 first:border-l-0 hover:bg-muted hover:text-foreground data-pressed:bg-transparent data-pressed:text-background data-pressed:hover:bg-transparent data-pressed:hover:text-background aria-pressed:bg-transparent",
              stacked
                ? "h-auto flex-col gap-1 py-2 text-xs [&_svg]:size-4.5"
                : cn("gap-2", size === "sm" ? "h-8 text-xs" : "h-9"),
            )}
          >
            {on && (
              <motion.span
                layoutId={indicator}
                aria-hidden
                transition={SEGMENT_SLIDE}
                className="absolute inset-0 bg-foreground"
              />
            )}
            {o.icon &&
              (o.color ? (
                <span
                  aria-hidden
                  className="relative grid size-7 place-items-center transition-colors [&_svg]:size-4"
                  style={{
                    color: on ? "#fff" : o.color,
                    backgroundColor: on ? o.color : tintOf(o.color, 12),
                  }}
                >
                  <o.icon className="size-4" />
                </span>
              ) : (
                <o.icon
                  aria-hidden
                  data-icon={stacked ? undefined : "inline-start"}
                  className="relative"
                />
              ))}
            <span className="relative truncate">{o.label}</span>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

/**
 * A Tabs list in the same style as SegmentedChoice (joined outline buttons,
 * the active tab filled dark, the fill sliding across), for switching
 * between panels in a dialog. Put it inside <Tabs>.
 */
export function SegmentedTabsList({
  items,
  className,
}: {
  items: readonly { value: string; label: string }[];
  className?: string;
}) {
  return (
    <TabsList
      className={cn(
        "relative grid h-9 w-full auto-cols-fr grid-flow-col gap-0 rounded-none border bg-card p-0 group-data-horizontal/tabs:h-9",
        className,
      )}
    >
      {items.map((item) => (
        <TabsTrigger
          key={item.value}
          value={item.value}
          className="z-[1] h-full rounded-none border-0 border-l px-3 text-foreground/70 transition-colors duration-200 first:border-l-0 after:hidden hover:bg-muted hover:text-foreground data-active:bg-transparent data-active:text-background data-active:shadow-none data-active:hover:bg-transparent data-active:hover:text-background group-data-[variant=default]/tabs-list:data-active:shadow-none dark:data-active:border-border dark:data-active:bg-transparent dark:data-active:text-background dark:data-active:hover:text-background"
        >
          {item.label}
        </TabsTrigger>
      ))}
      {/* The dark fill behind the active tab; Base UI sets its position. */}
      <TabsPrimitive.Indicator
        renderBeforeHydration
        className="absolute top-0 left-0 h-full w-(--active-tab-width) translate-x-(--active-tab-left) bg-foreground transition-[translate,width] duration-300 ease-out motion-reduce:transition-none"
      />
    </TabsList>
  );
}
