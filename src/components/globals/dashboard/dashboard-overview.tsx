"use client";

// The dashboard home under the address search: what the agent has made and
// what it brought in. Four numbers with their own mini trend, the activity
// chart, top cities and the latest reports, each in its own colour.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChartSplineIcon,
  ChevronDownIcon,
  FileTextIcon,
  InboxIcon,
  type LucideIcon,
  MapPinnedIcon,
  Share2Icon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { cn } from "cn";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { SegmentedChoice } from "@/components/globals/option-tiles";
import {
  ACTIVITY_RANGE_IDS,
  ACTIVITY_RANGES,
  ACTIVITY_TIME_ZONE,
  type ActivityRange,
  type BucketUnit,
  DEFAULT_ACTIVITY_RANGE,
} from "@/lib/activity-range";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { DashCard, IconTile } from "@/components/globals/report/dash-card";
import { tint } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import type { DashboardSummary } from "@/server/dashboard-summary";
import { useTRPC } from "@/trpc/client";

const COLORS = {
  reports: "#2563eb",
  leads: "#65a30d",
  shares: "#0891b2",
  cities: "#b45309",
} as const;

// Dates in Toronto time, matching how the server groups them.
const shortDate = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  timeZone: ACTIVITY_TIME_ZONE,
});

/** A steady colour per city, so the same city always looks the same. */
const CITY_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#0f766e",
  "#b45309",
  "#db2777",
  "#ea580c",
  "#16a34a",
  "#4f46e5",
];
const hashColor = (city: string | null) =>
  city
    ? CITY_COLORS[
        [...city].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) %
          CITY_COLORS.length
      ]
    : "#64748b";

/** Top cities get distinct colours by rank; any other city a hashed one. */
function cityColors(cities: DashboardSummary["cities"]) {
  const ranked = new Map(
    cities.map((c, i) => [c.city, CITY_COLORS[i % CITY_COLORS.length]]),
  );
  return (city: string | null) => (city && ranked.get(city)) || hashColor(city);
}

// Range and open/closed are remembered in this browser.
const RANGE_KEY = "areaview:dashboard-range";
const OPEN_KEY = "areaview:dashboard-analytics-open";
const LATEST_OPEN_KEY = "areaview:dashboard-latest-open";
const storageListeners = new Set<() => void>();
const subscribeStorage = (cb: () => void) => {
  storageListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    storageListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readStorage = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
function useStored<T extends string>(
  key: string,
  fallback: T,
  valid: (v: string) => boolean,
) {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => readStorage(key),
    () => null,
  );
  const value = (raw != null && valid(raw) ? raw : fallback) as T;
  const set = (next: T) => {
    try {
      localStorage.setItem(key, next);
    } catch {}
    storageListeners.forEach((l) => l());
  };
  return [value, set] as const;
}
const isFlag = (v: string) => v === "1" || v === "0";
const isRange = (v: string) =>
  (ACTIVITY_RANGE_IDS as readonly string[]).includes(v);

export function DashboardOverview() {
  const trpc = useTRPC();
  const [range, setRange] = useStored<ActivityRange>(
    RANGE_KEY,
    DEFAULT_ACTIVITY_RANGE,
    isRange,
  );
  const [open, setOpen] = useStored<"1" | "0">(OPEN_KEY, "1", isFlag);
  const [latestOpen, setLatestOpen] = useStored<"1" | "0">(
    LATEST_OPEN_KEY,
    "1",
    isFlag,
  );
  // Switching ranges keeps the last numbers on screen (dimmed) until the new ones arrive.
  const { data, isPlaceholderData } = useQuery({
    ...trpc.report.summary.queryOptions({ range }),
    placeholderData: keepPreviousData,
  });
  if (!data) return <DashboardOverviewSkeleton />;
  if (data.allTimeReports === 0) return null;
  return (
    <DashboardOverviewView
      data={data}
      range={range}
      onRangeChange={setRange}
      open={open === "1"}
      onOpenChange={(next) => setOpen(next ? "1" : "0")}
      latestOpen={latestOpen === "1"}
      onLatestOpenChange={(next) => setLatestOpen(next ? "1" : "0")}
      updating={isPlaceholderData}
    />
  );
}

const RANGE_OPTIONS = ACTIVITY_RANGE_IDS.map((id) => ({
  id,
  label: ACTIVITY_RANGES[id].label,
}));
const periodName = (range: ActivityRange) =>
  range === "1y" ? "the last year" : `the last ${ACTIVITY_RANGES[range].long}`;

export function DashboardOverviewView({
  data,
  range,
  onRangeChange,
  open,
  onOpenChange,
  latestOpen,
  onLatestOpenChange,
  updating,
}: {
  data: DashboardSummary;
  range: ActivityRange;
  onRangeChange: (range: ActivityRange) => void;
  /** Whether the Analytics section is expanded. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whether the Latest reports section is expanded. */
  latestOpen: boolean;
  onLatestOpenChange: (open: boolean) => void;
  /** Showing the previous range's numbers while the new ones load. */
  updating?: boolean;
}) {
  const { totals, previous, series, cities, recent } = data;
  const sharePct = totals.reports
    ? Math.round((totals.sharedReports / totals.reports) * 100)
    : 0;
  const cityColor = cityColors(cities);
  const vs = `vs previous ${ACTIVITY_RANGES[range].long}`;

  return (
    <div className="space-y-4">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <SectionToggle
            icon={ChartSplineIcon}
            label="Analytics"
            open={open}
          />
          {!open && (
            <span className="text-xs text-foreground/55 tabular-nums">
              {totals.reports} report{totals.reports === 1 ? "" : "s"} ·{" "}
              {totals.leads} lead
              {totals.leads === 1 ? "" : "s"} in {periodName(range)}
            </span>
          )}
          <SegmentedChoice
            label="Time range"
            size="sm"
            options={RANGE_OPTIONS}
            value={range}
            onChange={onRangeChange}
            className="w-full min-w-0 auto-cols-[minmax(0,1fr)] sm:ml-auto sm:w-[21rem] [&>*]:min-w-0 [&>*]:px-1"
          />
        </div>
        <CollapsibleContent className={PANEL}>
          <div
            className={cn(
              "space-y-4 pt-3 pb-2 transition-opacity",
              updating && "opacity-60",
            )}
          >
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi
                icon={FileTextIcon}
                color={COLORS.reports}
                label="Reports"
                value={totals.reports}
                delta={{ current: totals.reports, previous: previous.reports }}
                note={vs}
                spark={series.map((w) => w.reports)}
              />
              <Kpi
                icon={InboxIcon}
                color={COLORS.leads}
                label="Buyer leads"
                value={totals.leads}
                delta={{ current: totals.leads, previous: previous.leads }}
                note={vs}
                spark={series.map((w) => w.leads)}
              />
              <Kpi
                icon={Share2Icon}
                color={COLORS.shares}
                label="Shared links"
                value={totals.shares}
                note={
                  totals.reports
                    ? `${sharePct}% of these reports shared`
                    : "Links made in this period"
                }
                meter={sharePct / 100}
              />
              <Kpi
                icon={MapPinnedIcon}
                color={COLORS.cities}
                label="Cities"
                value={totals.cities}
                note={
                  cities[0]
                    ? `Most in ${cities[0].city}`
                    : "No reports in this period"
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <ActivityChart
                series={series}
                unit={data.unit}
                range={range}
                className="lg:col-span-8"
              />
              <TopCities
                cities={cities}
                colorOf={cityColor}
                className="lg:col-span-4"
              />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Collapsible
        open={latestOpen}
        onOpenChange={onLatestOpenChange}
        render={<section />}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
          <SectionToggle
            icon={FileTextIcon}
            label="Latest reports"
            open={latestOpen}
          />
          {!latestOpen && (
            <span className="text-xs text-foreground/55 tabular-nums">
              {recent.length} recent
            </span>
          )}
        </div>
        <CollapsibleContent className={PANEL}>
        <ul className="grid grid-cols-1 gap-2 pt-2 pb-2 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((r, i) => (
            <motion.li
              key={r.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <Item
                render={<Link href={`/reports/${r.id}`} />}
                className={cn(
                  WIDGET,
                  "group/rep h-full gap-3 p-3 transition-shadow hover:shadow-[0_12px_28px_-14px_rgb(0_0_0/0.3)]",
                )}
              >
                <ItemMedia
                  className="grid size-10 shrink-0 place-items-center text-sm font-semibold text-white"
                  style={{ backgroundColor: cityColor(r.city) }}
                >
                  {(r.city ?? r.title).slice(0, 2).toUpperCase()}
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate">{r.title}</ItemTitle>
                  <ItemDescription className="flex items-center gap-2 text-xs">
                    <span className="truncate">
                      {r.city ? `${r.city} · ` : ""}
                      {shortDate.format(new Date(r.createdAt))}
                    </span>
                    {r.shared && (
                      <Badge
                        variant="outline"
                        className="gap-1 px-1.5 text-[10px]"
                        style={{ color: COLORS.shares }}
                      >
                        <Share2Icon aria-hidden />
                        Shared
                      </Badge>
                    )}
                    {r.leads > 0 && (
                      <Badge
                        variant="outline"
                        className="gap-1 px-1.5 text-[10px]"
                        style={{ color: COLORS.leads }}
                      >
                        <InboxIcon aria-hidden />
                        {r.leads}
                      </Badge>
                    )}
                  </ItemDescription>
                </ItemContent>
                <ArrowRightIcon
                  aria-hidden
                  className="size-4 shrink-0 text-foreground/30 transition-transform group-hover/rep:translate-x-0.5 group-hover/rep:text-foreground/70"
                />
              </Item>
            </motion.li>
          ))}
        </ul>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/** A section's content sliding open and closed (its height eases). */
const PANEL =
  "-mx-2 h-(--collapsible-panel-height) overflow-hidden px-2 transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0";

/**
 * A section heading that opens and closes it: icon, name and a chevron.
 * No fill, open or hovered, so it reads as a heading, not a button.
 */
function SectionToggle({
  icon,
  label,
  open,
}: {
  icon: LucideIcon;
  label: string;
  open: boolean;
}) {
  return (
    <CollapsibleTrigger
      render={
        <Button
          variant="ghost"
          className="-ml-2 h-9 gap-2.5 px-2 hover:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent"
        />
      }
    >
      <IconTile icon={icon} accent={COLORS.reports} size="sm" />
      <span className="text-sm font-semibold tracking-tight">{label}</span>
      <ChevronDownIcon
        aria-hidden
        className={cn(
          "size-4 text-foreground/50 transition-transform duration-200",
          !open && "-rotate-90",
        )}
      />
    </CollapsibleTrigger>
  );
}

function Kpi({
  icon,
  color,
  label,
  value,
  note,
  delta,
  spark,
  meter,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  value: number;
  note: string;
  /** This period against the one before: an up/down chip before the note. */
  delta?: { current: number; previous: number };
  /** Counts per bucket: a small line. */
  spark?: number[];
  /** 0–1: a thin bar. */
  meter?: number;
}) {
  return (
    <div
      className={cn(WIDGET, "relative flex flex-col gap-3 overflow-hidden p-4")}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ backgroundColor: color }}
      />
      <div className="flex items-center gap-2">
        <IconTile icon={icon} accent={color} size="sm" />
        <span className="text-xs font-medium text-foreground/65">{label}</span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums">
          {value.toLocaleString("en-CA")}
        </span>
        {spark && spark.length > 1 && (
          <SparkLine values={spark} color={color} />
        )}
      </div>
      {meter != null && (
        <span
          aria-hidden
          className="h-1.5"
          style={{ backgroundColor: tint(color, 15) }}
        >
          <motion.span
            className="block h-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(1, meter) * 100}%` }}
            transition={{ duration: 0.6 }}
          />
        </span>
      )}
      <span className="flex flex-wrap items-center gap-1.5 text-xs text-foreground/50">
        {delta && <DeltaChip {...delta} />}
        {note}
      </span>
    </div>
  );
}

/** Change against the previous period: green up, red down, grey flat. */
function DeltaChip({
  current,
  previous,
}: {
  current: number;
  previous: number;
}) {
  const diff = current - previous;
  const color = diff > 0 ? "#16a34a" : diff < 0 ? "#dc2626" : "#64748b";
  const Icon = diff > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  const text =
    previous === 0
      ? current === 0
        ? "0"
        : "New"
      : `${Math.abs(Math.round((diff / previous) * 100))}%`;
  return (
    <span
      className="inline-flex items-center gap-0.5 px-1 py-px font-semibold tabular-nums [&_svg]:size-3"
      style={{ color, backgroundColor: tint(color, 12) }}
    >
      {diff !== 0 && previous !== 0 && <Icon aria-hidden />}
      {text}
    </span>
  );
}

/** Counts per bucket as a small line with a soft fill; the latest week marked. */
function SparkLine({ values, color }: { values: number[]; color: string }) {
  const W = 64;
  const H = 32;
  const top = Math.max(1, ...values);
  const pts = values.map(
    (v, i) =>
      [
        (i / (values.length - 1)) * (W - 4) + 2,
        H - 3 - (v / top) * (H - 6),
      ] as const,
  );
  const line = pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      className="h-8 w-16 shrink-0 overflow-visible"
    >
      <path
        d={`${line} L${lx} ${H} L${pts[0][0]} ${H} Z`}
        fill={tint(color, 14)}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
      <rect x={lx - 2.5} y={ly - 2.5} width={5} height={5} fill={color} />
    </svg>
  );
}

const hourLabel = new Intl.DateTimeFormat("en-CA", {
  hour: "numeric",
  timeZone: ACTIVITY_TIME_ZONE,
});
const hourLong = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  timeZone: ACTIVITY_TIME_ZONE,
});
const monthLabel = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  timeZone: ACTIVITY_TIME_ZONE,
});
const monthLong = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  year: "numeric",
  timeZone: ACTIVITY_TIME_ZONE,
});

/** Axis label and tooltip title for a bucket, in Toronto time. */
function bucketLabels(start: string, unit: BucketUnit) {
  const d = new Date(start);
  switch (unit) {
    case "hour":
      return { tick: hourLabel.format(d), title: hourLong.format(d) };
    case "day":
      return { tick: shortDate.format(d), title: shortDate.format(d) };
    case "week":
      return {
        tick: shortDate.format(d),
        title: `Week of ${shortDate.format(d)}`,
      };
    case "month":
      return { tick: monthLabel.format(d), title: monthLong.format(d) };
  }
}

function ActivityChart({
  series,
  unit,
  range,
  className,
}: {
  series: DashboardSummary["series"];
  unit: BucketUnit;
  range: ActivityRange;
  className?: string;
}) {
  const config = {
    reports: { label: "Reports", color: COLORS.reports },
    leads: { label: "Leads", color: COLORS.leads },
  } satisfies ChartConfig;
  const rows = series.map((w) => ({ ...w, ...bucketLabels(w.start, unit) }));
  const empty = series.every((w) => w.reports === 0 && w.leads === 0);
  // Markers on every point only while there are few enough to read.
  const dots = series.length <= 14;
  return (
    <DashCard
      title={
        range === "1y" ? "Last year" : `Last ${ACTIVITY_RANGES[range].long}`
      }
      icon={ChartSplineIcon}
      accent={COLORS.reports}
      className={className}
      bodyClassName="relative"
      action={
        <span className="flex items-center gap-3 text-[11px] text-foreground/60">
          {Object.values(config).map((c) => (
            <span key={c.label} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5"
                style={{ backgroundColor: c.color }}
              />
              {c.label}
            </span>
          ))}
        </span>
      }
    >
      {empty && (
        <p className="pointer-events-none absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 text-center text-sm text-foreground/55">
          No reports or leads in {periodName(range)}
        </p>
      )}
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <AreaChart
          data={rows}
          margin={{ left: -20, right: 8, top: 10, bottom: 0 }}
        >
          <defs>
            {Object.keys(config).map((key) => (
              <linearGradient
                key={key}
                id={`activity-${key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor={`var(--color-${key})`}
                  stopOpacity={0.22}
                />
                <stop
                  offset="100%"
                  stopColor={`var(--color-${key})`}
                  stopOpacity={0}
                />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 4"
            strokeOpacity={0.5}
          />
          <XAxis
            dataKey="tick"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            tickMargin={6}
            interval="preserveStartEnd"
            minTickGap={18}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
          />
          <ChartTooltip
            cursor={{ strokeOpacity: 0.25 }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, p) => p?.[0]?.payload?.title ?? ""}
              />
            }
          />
          {(Object.keys(config) as (keyof typeof config)[]).map((key) => (
            <Area
              key={key}
              dataKey={key}
              type="monotone"
              stroke={`var(--color-${key})`}
              strokeWidth={2.5}
              fill={`url(#activity-${key})`}
              // Square points, like every other mark on the site.
              dot={(p: { cx?: number; cy?: number; index?: number }) =>
                !dots ? (
                  <g key={`${key}-${p.index}`} />
                ) : (
                  <rect
                    key={`${key}-${p.index}`}
                    x={(p.cx ?? 0) - 3}
                    y={(p.cy ?? 0) - 3}
                    width={6}
                    height={6}
                    fill="var(--card)"
                    stroke={`var(--color-${key})`}
                    strokeWidth={2}
                  />
                )
              }
              activeDot={(p: { cx?: number; cy?: number }) => (
                <rect
                  x={(p.cx ?? 0) - 4.5}
                  y={(p.cy ?? 0) - 4.5}
                  width={9}
                  height={9}
                  fill={`var(--color-${key})`}
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              )}
              animationDuration={800}
            />
          ))}
        </AreaChart>
      </ChartContainer>
    </DashCard>
  );
}

function TopCities({
  cities,
  colorOf: cityColor,
  className,
}: {
  cities: DashboardSummary["cities"];
  colorOf: (city: string | null) => string;
  className?: string;
}) {
  const top = Math.max(1, ...cities.map((c) => c.count));
  return (
    <DashCard
      title="Where you work"
      icon={MapPinnedIcon}
      accent={COLORS.cities}
      className={className}
    >
      {cities.length === 0 ? (
        <p className="text-sm text-foreground/55">
          No finished reports in this period.
        </p>
      ) : (
        <ul className="space-y-3">
          {cities.map((c, i) => (
            <li key={c.city} className="space-y-1">
              <span className="flex items-center justify-between text-[13px]">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0"
                    style={{ backgroundColor: cityColor(c.city) }}
                  />
                  <span className="truncate font-medium">{c.city}</span>
                </span>
                <span className="font-semibold tabular-nums">{c.count}</span>
              </span>
              <span aria-hidden className="block h-2 bg-muted">
                <motion.span
                  className="block h-full"
                  style={{ backgroundColor: cityColor(c.city) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(c.count / top) * 100}%` }}
                  transition={{ duration: 0.5, delay: i * 0.06 }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
}

/** Same footprint as the overview, so nothing jumps when it loads. */
export function DashboardOverviewSkeleton() {
  return (
    <div aria-hidden className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="size-6" />
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-10 w-full sm:ml-auto sm:w-[21rem]" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn(WIDGET, "flex flex-col gap-3 p-4")}>
            <div className="flex items-center gap-2">
              <Skeleton className="size-6" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={cn(WIDGET, "lg:col-span-8")}>
          <div className="flex h-14 items-center gap-2.5 px-4">
            <Skeleton className="size-7" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="h-56 px-4 pb-4">
            <svg
              viewBox="0 0 320 100"
              preserveAspectRatio="none"
              className="h-full w-full animate-pulse"
            >
              {[20, 45, 70, 95].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="320"
                  y1={y}
                  y2={y}
                  className="stroke-muted"
                  strokeDasharray="3 4"
                />
              ))}
              <polyline
                points="0,70 45,52 90,62 135,35 180,48 225,30 270,40 320,18"
                fill="none"
                className="stroke-muted"
                strokeWidth={4}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
        <div className={cn(WIDGET, "lg:col-span-4")}>
          <div className="flex h-14 items-center gap-2.5 px-4">
            <Skeleton className="size-7" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <div className="space-y-4 px-4 pb-4">
            {[100, 70, 45, 30].map((w, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-2" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
