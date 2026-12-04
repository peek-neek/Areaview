"use client";

import { motion } from "motion/react";

import { useQuery } from "@tanstack/react-query";
import { GaugeIcon } from "lucide-react";
import { cn } from "cn";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { levelFor, MARKET_LEVELS, marketScore } from "@/lib/market-score";
import {
  amenitiesSchema,
  commuteSchema,
  listingSchema,
  SECTION_KEYS,
  safetySchema,
  schoolsSchema,
  upsideSchema,
} from "@/lib/report-sections";
import { useTRPC } from "@/trpc/client";
import { useHydrated, useTravelMode } from "@/components/globals/travel-mode";
import { getSection, isJobActive } from "./report-hooks";
import {
  SIDE,
  SideChip,
  type Side,
} from "@/components/globals/compare/compare-shared";
import { useReveal } from "@/hooks/use-presence-open";

const LEVELS = [1, 2, 3, 4, 5] as const;
const TRAVEL_PHRASE = {
  walk: "walking",
  drive: "driving",
} as const;

/**
 * Header badge on a report page: how easy the location and price make the home to
 * sell or rent, 1 (hard) to 5 (easy), with the reasons on click. Reads the
 * report from the page's query cache; renders nothing elsewhere.
 */
export function MarketScoreBadge() {
  const { reportId, comparisonId } = useParams<{
    reportId?: string;
    comparisonId?: string;
  }>();
  // The header can't know the saved mode until the page hydrates: wait, so
  // the badge never shows a walking score and then switches. Waiting also
  // keeps this query out of the server render: the header renders before the
  // page, and an empty entry here would stop the page's prefetched report
  // from hydrating (it would then refetch without cookies: UNAUTHORIZED).
  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (comparisonId) return <ComparisonBadges comparisonId={comparisonId} />;
  if (!reportId) return null;
  return <RingBadge reportId={reportId} />;
}

/**
 * On a comparison: one compact badge per property at every size, its score
 * framed by a progress border (RingBadge). Single reports keep the full
 * badge (Badge).
 */
function ComparisonBadges({ comparisonId }: { comparisonId: string }) {
  const trpc = useTRPC();
  const { data: comparison } = useQuery(
    trpc.comparison.byId.queryOptions({ id: comparisonId }),
  );
  if (!comparison) return null;
  const ids = { a: comparison.reportAId, b: comparison.reportBId };
  return (
    <span className="flex items-center gap-1.5">
      <RingBadge reportId={ids.a} side="a" />
      <RingBadge reportId={ids.b} side="b" />
    </span>
  );
}

/**
 * A report's market ease, following the walk / car choice like the
 * Overview tiles. `score` is null while data is still coming (`loading`) or
 * when it can't be scored.
 */
function useMarketScore(reportId: string) {
  const trpc = useTRPC();
  const travel = useTravelMode();
  const { data: report } = useQuery(
    trpc.report.byId.queryOptions({ id: reportId }),
  );
  if (!report) return { score: null, loading: true, mode: travel.mode };
  const score = marketScore(
    {
      amenities: getSection(report, SECTION_KEYS.amenities, amenitiesSchema),
      commute: getSection(report, SECTION_KEYS.commute, commuteSchema),
      schools: getSection(report, SECTION_KEYS.schools, schoolsSchema),
      safety: getSection(report, SECTION_KEYS.safety, safetySchema),
      upside: getSection(report, SECTION_KEYS.upside, upsideSchema),
      listPrice:
        getSection(report, SECTION_KEYS.listing, listingSchema)?.listPrice ??
        null,
      city: report.property?.city ?? null,
      province: report.property?.province ?? null,
    },
    travel.mode,
  );
  return {
    score,
    loading: !score && report.jobs.some(isJobActive),
    mode: travel.mode,
  };
}

type Score = NonNullable<ReturnType<typeof marketScore>>;

/**
 * The market badge: the score (1–5) in a small square, inside a white square
 * whose border is a progress bar for it (a fifth per point, clockwise from
 * the top, in the level's colour). The breakdown opens on tap. On a
 * comparison the score sits on the property's colour (A black, B blue); on
 * a single report, on the score's own colour (matching the border).
 */
function RingBadge({ reportId, side }: { reportId: string; side?: Side }) {
  const { score, loading, mode } = useMarketScore(reportId);
  const reveal = useReveal(loading && !score);
  if (!score) {
    return loading ? (
      <Skeleton className="size-7" aria-label="Scoring this location" />
    ) : null;
  }
  const fill = (score.level / 5) * 100;
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn(
              "relative size-7 bg-card p-0 hover:bg-card dark:bg-muted dark:hover:bg-accent",
              reveal,
            )}
            aria-label={`${side ? `Property ${SIDE[side].letter}: ` : ""}Market ease ${score.level} of 5: ${score.label}. Show details`}
          />
        }
      >
        {/* The border: a track, then the score along it. The path starts
            at the top centre; pathLength 100 makes the fill a percentage. */}
        <svg
          aria-hidden
          viewBox="0 0 28 28"
          className="pointer-events-none absolute inset-0 size-full!"
        >
          <path
            d="M14 1.5 H26.5 V26.5 H1.5 V1.5 Z"
            pathLength={100}
            fill="none"
            strokeWidth={3}
            className="stroke-foreground/15"
          />
          <path
            d="M14 1.5 H26.5 V26.5 H1.5 V1.5 Z"
            pathLength={100}
            fill="none"
            strokeWidth={3}
            strokeDasharray="100 100"
            strokeDashoffset={100 - fill}
            stroke={MARKET_LEVELS[score.level].color}
            className="transition-[stroke-dashoffset] duration-500"
          />
        </svg>
        {/* The score, on the property's colour, or the score's colour. */}
        <span
          aria-hidden
          className="grid size-4 place-items-center text-[11px] leading-none font-bold tabular-nums"
          style={
            side
              ? { backgroundColor: SIDE[side].color, color: SIDE[side].onColor }
              : // Single report: the same colour as the progress border.
                {
                  backgroundColor: MARKET_LEVELS[score.level].color,
                  color: "#fff",
                }
          }
        >
          {score.level}
        </span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[min(42rem,var(--available-height))] w-[min(27rem,calc(100vw-1.5rem))] gap-4 overflow-y-auto p-4"
      >
        <MarketDetails score={score} side={side} mode={mode} />
      </PopoverContent>
    </Popover>
  );
}

const tintOf = (color: string, percent: number) =>
  `color-mix(in oklch, ${color} ${percent}%, transparent)`;

/** A half-circle in five coloured bands, with a needle at the 0–1 ease. */
function EaseGauge({ ease, level }: { ease: number; level: Score["level"] }) {
  const R = 70;
  const W = 14;
  const cx = 90;
  const cy = 84;
  const point = (t: number, r: number) => {
    const a = Math.PI * (1 - t);
    return [cx + Math.cos(a) * r, cy - Math.sin(a) * r] as const;
  };
  const arc = (t0: number, t1: number) => {
    const [x0, y0] = point(t0, R);
    const [x1, y1] = point(t1, R);
    return `M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`;
  };
  const gap = 0.012;
  const t = Math.min(1, Math.max(0, ease));
  const [nx, ny] = point(t, R - W / 2 - 8);
  return (
    <svg viewBox="0 0 180 100" className="mx-auto w-full max-w-[15rem]" aria-hidden>
      {LEVELS.map((l, i) => (
        <path
          key={l}
          d={arc(i / 5 + gap, (i + 1) / 5 - gap)}
          fill="none"
          strokeWidth={W}
          stroke={MARKET_LEVELS[l].color}
          strokeOpacity={l === level ? 1 : 0.22}
        />
      ))}
      <motion.line
        x1={cx}
        y1={cy}
        initial={{ x2: point(0, R - W / 2 - 8)[0], y2: point(0, R - W / 2 - 8)[1] }}
        animate={{ x2: nx, y2: ny }}
        transition={{ type: "spring", bounce: 0.25, duration: 0.9 }}
        stroke="currentColor"
        strokeWidth={3}
        className="text-foreground"
      />
      <rect x={cx - 5} y={cy - 5} width={10} height={10} className="fill-foreground" />
      <text x={cx - R} y={cy + 12} textAnchor="middle" className="fill-foreground/45 text-[9px]">
        Hard
      </text>
      <text x={cx + R} y={cy + 12} textAnchor="middle" className="fill-foreground/45 text-[9px]">
        Easy
      </text>
    </svg>
  );
}

/** A small ring filled to a factor's 0–1 score, its 1–5 rating inside. */
function RatingRing({ score, color, rating }: { score: number; color: string; rating: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-10 shrink-0 place-items-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx={20} cy={20} r={r} fill="none" strokeWidth={4} stroke={tintOf(color, 18)} />
        <motion.circle
          cx={20}
          cy={20}
          r={r}
          fill="none"
          strokeWidth={4}
          stroke={color}
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0.04, score))) }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </svg>
      <span className="relative text-sm font-semibold tabular-nums" style={{ color }}>
        {rating}
      </span>
    </span>
  );
}

/**
 * One score's breakdown: a gauge for the total, a bar showing how each
 * factor adds to it (width = weight, filled = score), then each factor with
 * its own rating ring.
 */
function MarketDetails({
  score,
  side,
  mode,
}: {
  score: Score;
  side?: Side;
  mode: keyof typeof TRAVEL_PHRASE;
}) {
  const hasPrice = score.factors.some((f) => f.id === "price");
  const factors = [...score.factors].sort((a, b) => b.weight - a.weight);
  const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0) || 1;
  const levelColor = MARKET_LEVELS[score.level].color;
  return (
    <>
      <PopoverHeader>
        <PopoverTitle className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid size-7 place-items-center [&_svg]:size-4"
            style={{ backgroundColor: tintOf(levelColor, 14), color: levelColor }}
          >
            <GaugeIcon />
          </span>
          {side && <SideChip side={side} className="size-4.5" />}
          Market ease
        </PopoverTitle>
        <PopoverDescription className="text-xs">
          How much location and price help a sale or rental.
        </PopoverDescription>
      </PopoverHeader>

      <div className="relative">
        <EaseGauge ease={score.ease} level={score.level} />
        <div className="-mt-1 text-center">
          <span className="text-3xl leading-none font-semibold tabular-nums" style={{ color: levelColor }}>
            {score.level}
            <span className="text-base text-foreground/35">/5</span>
          </span>
          <span className="block text-sm font-medium">{score.label}</span>
        </div>
      </div>

      {/* How it adds up: each factor's slice is as wide as its weight and
          filled as far as it scores. */}
      <div className="space-y-1.5">
        <span className="flex items-baseline justify-between text-[11px] text-foreground/55">
          <span className="font-medium text-foreground/75">How it adds up</span>
          <span className="tabular-nums">{Math.round(score.ease * 100)} of 100</span>
        </span>
        <span className="flex h-3 gap-0.5" role="img" aria-label="Each factor's share of the score">
          {factors.map((f, i) => {
            const color = MARKET_LEVELS[levelFor(f.score)].color;
            return (
              <span
                key={f.id}
                className="relative h-full"
                style={{ flexGrow: f.weight, flexBasis: 0, backgroundColor: tintOf(color, 18) }}
                title={`${f.label}: ${Math.round(f.score * 100)}% of its ${Math.round((f.weight / totalWeight) * 100)}% share`}
              >
                <motion.span
                  className="absolute inset-y-0 left-0"
                  style={{ backgroundColor: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.round(f.score * 100)}%` }}
                  transition={{ duration: 0.6, delay: 0.05 * i, ease: "easeOut" }}
                />
              </span>
            );
          })}
        </span>
      </div>

      <ul className="grid grid-cols-1 gap-1.5 min-[400px]:grid-cols-2">
        {factors.map((f) => {
          const rating = levelFor(f.score);
          const color = MARKET_LEVELS[rating].color;
          return (
            <li key={f.id} className="flex items-start gap-2.5 bg-muted/50 p-2">
              <RatingRing score={f.score} color={color} rating={rating} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold">{f.label}</span>
                  <span className="shrink-0 text-[10px] text-foreground/45 tabular-nums">
                    {Math.round((f.weight / totalWeight) * 100)}%
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-foreground/55" title={f.detail}>
                  {f.detail}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="border-t pt-2 text-[11px] leading-snug text-foreground/50">
        Uses {TRAVEL_PHRASE[mode]} times.{" "}
        {hasPrice
          ? "Price point is affordability, not recent sales."
          : "Add a list price to include the price point."}{" "}
        Condition, size and market swings aren&apos;t included; census facts never are.
      </p>
    </>
  );
}
