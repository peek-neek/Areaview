"use client";

// Charts for the report tabs: one picture per question, so a reader sees the
// answer before reading a number. Square marks everywhere (no round corners),
// each in its section's colour.
import {
  BarChart3Icon,
  CarIcon,
  type LucideIcon,
  PieChartIcon,
  TimerIcon,
  TrainFrontIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { cn } from "cn";
import { Pie, PieChart } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { DashCard } from "./dash-card";
import { formatMinutesShort } from "./report-format";
import { SECTION_ACCENT } from "./section-theme";

// ---------------------------------------------------------------------------
// Commute: car and transit for each trip, on one time scale
// ---------------------------------------------------------------------------

export type TripRow = {
  label: string;
  transit: number | null;
  other: number | null;
};

const NICE_STEPS = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180];

/** Ticks for 0..max minutes: at most five, on round numbers. */
function minuteTicks(max: number) {
  const step = NICE_STEPS.find((s) => max / s <= 4) ?? 240;
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

const CAR = "#475569";

/**
 * A dumbbell per destination: the car's square and the transit square on a
 * shared scale, joined by the gap. The pill on the right says who wins and
 * by how much, so the row reads without the axis.
 */
export function TripTimesChart({
  rows,
  otherLabel,
  className,
}: {
  rows: TripRow[];
  /** "Car" or "Walk": the mode transit is weighed against. */
  otherLabel: string;
  className?: string;
}) {
  const accent = SECTION_ACCENT.commute;
  const times = rows.flatMap((r) => [r.transit, r.other]).filter((v): v is number => v != null);
  if (times.length === 0) return null;
  const { top, ticks } = minuteTicks(Math.max(...times));
  const pct = (v: number) => `${(v / top) * 100}%`;
  const both = rows.filter((r) => r.transit != null && r.other != null);
  const transitWins = both.filter((r) => r.transit! <= r.other!).length;
  const avgGap = both.length
    ? Math.round(both.reduce((sum, r) => sum + (r.transit! - r.other!), 0) / both.length)
    : null;

  return (
    <DashCard
      title="Car vs transit"
      bodyClassName="@container"
      icon={TimerIcon}
      accent={accent}
      className={className}
      action={
        <span className="flex items-center gap-3 text-[11px] text-foreground/60">
          <LegendMark color={CAR} icon={CarIcon} label={otherLabel} />
          <LegendMark color={accent} icon={TrainFrontIcon} label="Transit" />
        </span>
      }
    >
      {both.length > 0 && avgGap != null && (
        <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-2">
          <Headline
            value={`${transitWins}/${both.length}`}
            label="trips faster by transit"
            color={transitWins > both.length / 2 ? accent : undefined}
          />
          <Headline
            value={`${avgGap > 0 ? "+" : ""}${formatMinutesShort(Math.abs(avgGap))}`}
            label={avgGap > 0 ? "transit adds, on average" : "transit saves, on average"}
          />
        </div>
      )}

      <ul className="space-y-4">
        {rows.map((r, i) => {
          const lo = Math.min(r.transit ?? Infinity, r.other ?? Infinity);
          const hi = Math.max(r.transit ?? -Infinity, r.other ?? -Infinity);
          const gap = r.transit != null && r.other != null ? r.transit - r.other : null;
          return (
            <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 @lg:grid-cols-[13rem_minmax(0,1fr)_7rem]">
              <span className="truncate text-[13px] font-medium @lg:col-start-1">{r.label}</span>
              <GapPill gap={gap} accent={accent} className="@lg:col-start-3 @lg:row-start-1" />
              <div className="relative col-span-2 mt-3 h-7 @lg:col-span-1 @lg:col-start-2 @lg:row-start-1 @lg:mt-0">
                {/* track */}
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-foreground/10" />
                {Number.isFinite(lo) && Number.isFinite(hi) && hi > lo && (
                  <motion.span
                    aria-hidden
                    className="absolute top-1/2 h-1.5 -translate-y-1/2"
                    style={{ left: pct(lo), background: `linear-gradient(90deg, ${tintOf(CAR, 35)}, ${tintOf(accent, 45)})` }}
                    initial={{ width: 0 }}
                    whileInView={{ width: pct(hi - lo) }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.05 * i, ease: "easeOut" }}
                  />
                )}
                {r.other != null && <Marker at={pct(r.other)} color={CAR} icon={CarIcon} minutes={r.other} delay={0.05 * i} below={r.transit != null && Math.abs(r.transit - r.other) / top < 0.12} />}
                {r.transit != null && <Marker at={pct(r.transit)} color={accent} icon={TrainFrontIcon} minutes={r.transit} delay={0.05 * i + 0.15} />}
              </div>
            </li>
          );
        })}
      </ul>

      {/* scale */}
      <div className="mt-6 grid grid-cols-1 @lg:grid-cols-[13rem_minmax(0,1fr)_7rem] @lg:gap-x-3">
        <div className="relative h-4 @lg:col-start-2">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute top-0 -translate-x-1/2 text-[10px] text-foreground/45 tabular-nums first:translate-x-0 last:-translate-x-full"
              style={{ left: pct(t) }}
            >
              {t === 0 ? "0" : formatMinutesShort(t)}
            </span>
          ))}
        </div>
      </div>
    </DashCard>
  );
}

function Marker({
  at,
  color,
  icon: Icon,
  minutes,
  delay,
  below,
}: {
  at: string;
  color: string;
  icon: LucideIcon;
  minutes: number;
  delay: number;
  /** Put the time label underneath, when the two markers sit close. */
  below?: boolean;
}) {
  return (
    <motion.span
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ left: at }}
      initial={{ opacity: 0, scale: 0.4 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay, ease: "backOut" }}
    >
      <span
        className="grid size-6 place-items-center text-white shadow-[0_2px_6px_-1px_rgb(0_0_0/0.3)] ring-2 ring-card [&_svg]:size-3.5"
        style={{ backgroundColor: color }}
        title={formatMinutesShort(minutes)}
      >
        <Icon aria-hidden />
      </span>
      <span
        className={cn(
          "absolute left-1/2 -translate-x-1/2 text-[10px] font-semibold whitespace-nowrap tabular-nums",
          below ? "top-full mt-1" : "bottom-full mb-1",
        )}
        style={{ color }}
      >
        {formatMinutesShort(Math.round(minutes))}
      </span>
    </motion.span>
  );
}

function GapPill({ gap, accent, className }: { gap: number | null; accent: string; className?: string }) {
  if (gap == null) return <span className={className} />;
  const faster = gap <= 0;
  const color = faster ? accent : "#b45309";
  return (
    <span
      className={cn("justify-self-end px-2 py-1 text-[11px] font-semibold whitespace-nowrap tabular-nums", className)}
      style={{ backgroundColor: tintOf(color, 12), color }}
    >
      {gap === 0 ? "Same time" : faster ? `Transit −${formatMinutesShort(-gap)}` : `Transit +${formatMinutesShort(gap)}`}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Schools: each school above or below Ontario's average
// ---------------------------------------------------------------------------

export type SchoolScoreRow = { name: string; score: number; color: string };

const ABOVE = "#16a34a";
const BELOW = "#d97706";

/**
 * A diverging chart around Ontario's average: a school above it grows a
 * green bar to the right, one below an amber bar to the left. The square
 * strip on top counts them, so the answer lands before any number.
 */
export function SchoolScoresChart({
  rows,
  average,
  place = "Ontario",
  format = (v) => `${Math.round(v)}%`,
  minSpan = 10,
  className,
}: {
  rows: SchoolScoreRow[];
  /** The provincial average: the centre line. */
  average: number | null;
  /** Whose average: "Ontario", "BC". */
  place?: string;
  /** A score as shown: "72%" (EQAO) or "471" (FSA). */
  format?: (value: number) => string;
  /** The smallest gap that fills the bar's half-width. */
  minSpan?: number;
  className?: string;
}) {
  const accent = SECTION_ACCENT.schools;
  if (average == null) return null;
  const deltas = rows.map((r) => r.score - average);
  const span = Math.max(minSpan, ...deltas.map(Math.abs));
  const above = deltas.filter((d) => d >= 0).length;

  return (
    <DashCard
      title={`Schools vs ${place} average`}
      bodyClassName="@container"
      icon={BarChart3Icon}
      accent={accent}
      className={className}
      action={
        <span className="flex items-center gap-3 text-[11px] text-foreground/60">
          <LegendMark color={BELOW} label="Below" />
          <LegendMark color={ABOVE} label="Above" />
        </span>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Headline value={`${above}/${rows.length}`} label={`beat ${place}'s average`} color={above >= rows.length / 2 ? ABOVE : BELOW} />
        <span aria-hidden className="flex gap-1">
          {deltas.map((d, i) => (
            <motion.span
              key={i}
              className="size-4"
              style={{ backgroundColor: d >= 0 ? ABOVE : tintOf(BELOW, 70) }}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.04 * i }}
            />
          ))}
        </span>
      </div>

      <div className="relative">
        <ul className="space-y-1">
          {rows.map((r, i) => {
            const d = deltas[i];
            // 42% max: room for the "+12" label before the score column.
            const width = `${(Math.abs(d) / span) * 42}%`;
            return (
              <li key={r.name} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-3 @lg:grid-cols-[16rem_minmax(0,1fr)_3rem]">
                <span className="flex min-w-0 items-center gap-2 text-[13px] @max-lg:col-span-2">
                  <span aria-hidden className="size-2.5 shrink-0" style={{ backgroundColor: r.color }} />
                  <span className="truncate">{r.name}</span>
                </span>
                <div className="relative h-7">
                  <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-foreground/25" />
                  <motion.span
                    className="absolute top-1/2 h-4 -translate-y-1/2"
                    style={{
                      [d >= 0 ? "left" : "right"]: "50%",
                      backgroundColor: d >= 0 ? ABOVE : BELOW,
                    }}
                    initial={{ width: 0 }}
                    whileInView={{ width }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.55, delay: 0.04 * i, ease: "easeOut" }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 px-1.5 text-[11px] font-semibold tabular-nums"
                    style={{
                      [d >= 0 ? "left" : "right"]: `calc(50% + ${width})`,
                      color: d >= 0 ? ABOVE : BELOW,
                    }}
                  >
                    {d >= 0 ? "+" : "−"}
                    {Math.abs(Math.round(d))}
                  </span>
                </div>
                <span className="text-right text-[13px] font-semibold tabular-nums">{format(r.score)}</span>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_3rem] gap-x-3 @lg:grid-cols-[16rem_minmax(0,1fr)_3rem]">
          <span className="relative h-4 text-[10px] text-foreground/50 @lg:col-start-2">
            <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{place} {format(average)}</span>
          </span>
        </div>
      </div>
    </DashCard>
  );
}

function Headline({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums" style={{ color }}>
        {value}
      </span>
      <span className="text-xs text-foreground/55">{label}</span>
    </span>
  );
}

function LegendMark({ color, label, icon: Icon }: { color: string; label: string; icon?: LucideIcon }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden className="grid size-3.5 place-items-center text-white [&_svg]:size-2.5" style={{ backgroundColor: color }}>
        {Icon && <Icon />}
      </span>
      {label}
    </span>
  );
}

const tintOf = (color: string, percent: number) =>
  `color-mix(in oklch, ${color} ${percent}%, transparent)`;

// ---------------------------------------------------------------------------
// Neighbourhood: a share split (homes, households) as a ring
// ---------------------------------------------------------------------------

export type Slice = { id: string; label: string; value: number; city?: number | null };

/** Warm-to-cool steps, so neighbouring slices never look alike. */
const SLICE_COLORS = ["#b45309", "#ea580c", "#0f766e", "#2563eb", "#7c3aed", "#db2777"];

export function ShareDonut({
  title,
  icon = PieChartIcon,
  slices,
  cityLabel,
  className,
}: {
  title: string;
  icon?: typeof PieChartIcon;
  slices: Slice[];
  cityLabel?: string | null;
  className?: string;
}) {
  const shown = slices.filter((s) => s.value > 0);
  const config = Object.fromEntries(
    shown.map((s, i) => [s.id, { label: s.label, color: SLICE_COLORS[i % SLICE_COLORS.length] }]),
  ) satisfies ChartConfig;
  const top = [...shown].sort((a, b) => b.value - a.value)[0];

  return (
    <DashCard title={title} icon={icon} className={className}>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="relative shrink-0">
          <ChartContainer config={config} className="aspect-square h-40">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey="id" hideLabel />} />
              <Pie
                data={shown.map((s) => ({ ...s, fill: `var(--color-${s.id})` }))}
                dataKey="value"
                nameKey="id"
                innerRadius="64%"
                outerRadius="100%"
                paddingAngle={2}
                stroke="var(--color-card)"
                strokeWidth={2}
                animationDuration={800}
              />
            </PieChart>
          </ChartContainer>
          {top && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <span>
                <span className="block text-xl leading-none font-semibold tabular-nums">
                  {Math.round(top.value)}%
                </span>
                <span className="mt-1 block max-w-[5.5rem] text-[10px] leading-tight text-foreground/55">
                  {top.label}
                </span>
              </span>
            </div>
          )}
        </div>
        <ul className="w-full min-w-0 flex-1 space-y-1.5">
          {shown.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2 text-xs">
              <span aria-hidden className="size-2.5 shrink-0" style={{ backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length] }} />
              <span className="min-w-0 flex-1 truncate text-foreground/75">{s.label}</span>
              <span className="font-semibold tabular-nums">{Math.round(s.value)}%</span>
              {s.city != null && (
                <span className="w-14 text-right text-foreground/45 tabular-nums" title={cityLabel ?? "City"}>
                  {Math.round(s.city)}%
                </span>
              )}
            </li>
          ))}
          {cityLabel && shown.some((s) => s.city != null) && (
            <li className="flex justify-end pt-0.5 text-[10px] text-foreground/40">
              <span className="w-14 truncate text-right">{cityLabel}</span>
            </li>
          )}
        </ul>
      </div>
    </DashCard>
  );
}
