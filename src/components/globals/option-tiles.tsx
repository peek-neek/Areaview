"use client";

// Choosing things without checkboxes: big tiles you press on and off, and a
// one-row segmented switch for either/or choices. Used wherever the agent
// picks what to include (share link, PDF) or who/how (access, channel).
import { CheckIcon, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "cn";
import { Toggle } from "@/components/ui/toggle";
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

/**
 * Either/or on one row: a muted track with the chosen option raised on it
 * (white, with a shadow) that slides between options, like a real switch.
 * `stacked` puts each icon above its label, for four or five short options.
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
      spacing={1}
      className={cn("grid w-full auto-cols-fr grid-flow-col gap-1 bg-muted p-1", className)}
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <ToggleGroupItem
            key={o.id}
            value={o.id}
            disabled={o.disabled}
            className={cn(
              "relative w-full border-0 bg-transparent font-medium text-foreground/60 transition-colors hover:bg-card/50 hover:text-foreground data-pressed:bg-transparent data-pressed:text-foreground",
              stacked
                ? "h-auto flex-col gap-1 py-2 text-xs [&_svg]:size-4.5"
                : cn("gap-2", size === "sm" ? "h-8 text-xs" : "h-10"),
            )}
          >
            {on && (
              <motion.span
                layoutId={indicator}
                aria-hidden
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                className="absolute inset-0 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.08),0_4px_12px_-6px_rgb(0_0_0/0.2)]"
                style={o.color ? { boxShadow: `inset 0 -2px 0 ${o.color}, 0 4px 12px -6px rgb(0 0 0 / 0.2)` } : undefined}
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
