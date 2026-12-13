"use client";

import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { motion } from "motion/react";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreBar } from "@/components/globals/report/overview-tab";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { CrownedChip, type Side } from "./compare-shared";
import { useReveal } from "@/hooks/use-presence-open";

const rise = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3, ease: "easeOut" } },
} as const;

/** One property's figure on a duel tile. */
export type DuelSide = {
  side: Side;
  /** 1–5, drawn as five segments coloured like a single report's. */
  score: number | null;
  /** Shown big; defaults to the score. */
  value?: React.ReactNode;
  caption?: React.ReactNode;
  loading?: boolean;
};

/**
 * The Overview tile for a comparison: the same widget as a single report,
 * with every property's score stacked and the best one crowned. With two
 * homes each gets its score, bar and caption; with more, a compact line
 * each (chip, score, bar) so the tile stays short.
 */
export function DuelTile({
  icon: Icon,
  label,
  accent,
  sides,
  winner,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  accent: string;
  sides: DuelSide[];
  winner: Side | null;
  onClick?: () => void;
}) {
  const reveal = useReveal(sides.some((s) => s.loading));
  const compact = sides.length > 2;
  const Comp = onClick ? motion.button : motion.div;
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      variants={rise}
      whileHover={onClick ? { y: -2 } : undefined}
      transition={{ type: "spring", bounce: 0, visualDuration: 0.2 }}
      className={cn(
        WIDGET,
        "group relative flex min-w-0 flex-col gap-3 p-4 text-left",
        onClick &&
          "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
      )}
    >
      <span
        className="flex items-start gap-1.5 text-[13px] leading-tight font-medium xl:text-xs"
        style={{ color: accent }}
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 pt-px break-words">{label}</span>
        {onClick && (
          <ChevronRightIcon
            aria-hidden
            className="ml-auto size-4 shrink-0 text-foreground/25 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:text-foreground/60"
          />
        )}
      </span>

      {compact &&
        sides.map((s) => {
          const won = winner === s.side;
          return (
            <span key={s.side} className="flex items-center gap-2">
              <CrownedChip side={s.side} crowned={won} className="size-4 text-[10px]" />
              {s.loading ? (
                <Skeleton className="h-4 flex-1" />
              ) : (
                <>
                  <span
                    className={cn(
                      "w-7 shrink-0 text-sm leading-none tabular-nums",
                      won ? "font-semibold" : "font-medium text-foreground/70",
                      reveal,
                    )}
                  >
                    {s.value ?? (s.score != null ? s.score.toFixed(1) : "—")}
                  </span>
                  {s.score != null && (
                    <span className={cn("block min-w-0 flex-1", reveal)}>
                      <ScoreBar score={s.score} />
                    </span>
                  )}
                </>
              )}
            </span>
          );
        })}

      {!compact && sides.map((s) => {
        const won = winner === s.side;
        return (
          <span key={s.side} className="block space-y-1.5">
            <span className="flex items-center gap-2">
              <CrownedChip side={s.side} crowned={won} />
              {s.loading ? (
                <Skeleton className="h-6 w-12" />
              ) : (
                <span
                  className={cn(
                    "text-2xl leading-none tracking-tight tabular-nums",
                    won ? "font-semibold" : "font-medium text-foreground/70",
                    reveal,
                  )}
                >
                  {s.value ?? (s.score != null ? s.score.toFixed(1) : "—")}
                </span>
              )}
            </span>
            {/* Loading keeps the score bar's and caption's room. */}
            {s.loading && (
              <>
                <Skeleton className="h-1.5 w-full" />
                <span className="flex h-4 items-center">
                  <Skeleton className="h-3 w-3/4" />
                </span>
              </>
            )}
            {!s.loading && s.score != null && (
              <span className={cn("block", reveal)}>
                <ScoreBar score={s.score} />
              </span>
            )}
            {!s.loading && s.caption && (
              <span
                className={cn(
                  "block text-xs leading-snug text-pretty text-foreground/55",
                  reveal,
                )}
              >
                {s.caption}
              </span>
            )}
          </span>
        );
      })}
    </Comp>
  );
}
