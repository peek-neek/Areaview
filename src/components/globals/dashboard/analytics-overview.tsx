"use client";

// The analytics page: what the agent has made and what it brought in. Eight
// numbers with their own mini trend, the activity chart, top cities, then how
// buyers use the share links: visits per link, where they came from, on what
// device, which tabs, when they look and how many become leads. Each in its
// own colour.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  CalendarClockIcon,
  ChartSplineIcon,
  CompassIcon,
  EyeIcon,
  FileTextIcon,
  FilterIcon,
  InboxIcon,
  Link2Icon,
  type LucideIcon,
  MapPinnedIcon,
  MessagesSquareIcon,
  MonitorSmartphoneIcon,
  MousePointerClickIcon,
  PanelsTopLeftIcon,
  PlusIcon,
  Share2Icon,
  TimerIcon,
  UsersIcon,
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
import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { SegmentedChoice } from "@/components/globals/option-tiles";
import {
  ACTIVITY_RANGE_IDS,
  ACTIVITY_RANGES,
  ACTIVITY_TIME_ZONE,
  type ActivityRange,
  type BucketUnit,
  DEFAULT_ACTIVITY_RANGE,
} from "@/lib/activity-range";
import { Skeleton } from "@/components/ui/skeleton";
import { DashCard, IconTile } from "@/components/globals/report/dash-card";
import { tint } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { SHAREABLE_TABS } from "@/lib/report-share";
import { ENGAGED_SECONDS, VISIT_DEVICES, VISIT_SOURCES } from "@/lib/share-visits";
import type { DashboardSummary } from "@/server/dashboard-summary";
import { useTRPC } from "@/trpc/client";

const COLORS = {
  reports: "#2563eb",
  leads: "#65a30d",
  shares: "#0891b2",
  cities: "#b45309",
  visits: "#7c3aed",
  visitors: "#db2777",
  time: "#0f766e",
  taps: "#ea580c",
  chats: "#4f46e5",
} as const;

const SOURCE_COLORS: Record<(typeof VISIT_SOURCES)[number]["id"], string> = {
  direct: "#475569",
  email: "#2563eb",
  facebook: "#1d4ed8",
  instagram: "#db2777",
  whatsapp: "#16a34a",
  linkedin: "#0369a1",
  x: "#0f172a",
  search: "#ea580c",
  other: "#94a3b8",
};
const DEVICE_COLORS: Record<(typeof VISIT_DEVICES)[number]["id"], string> = {
  mobile: "#7c3aed",
  desktop: "#0891b2",
  tablet: "#f59e0b",
};
const label = <Id extends string>(list: readonly { id: Id; label: string }[], id: string) =>
  list.find((x) => x.id === id)?.label ?? id;

/** 45s, 3m 20s, 1h 5m. */
function duration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m ${seconds % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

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

// The time range is remembered in this browser (same key as when the
// analytics lived on the dashboard, so the choice carries over).
const RANGE_KEY = "areaview:dashboard-range";
const rangeListeners = new Set<() => void>();
const subscribeRange = (cb: () => void) => {
  rangeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    rangeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readRange = () => {
  try {
    return localStorage.getItem(RANGE_KEY);
  } catch {
    return null;
  }
};
const isRange = (v: string): v is ActivityRange =>
  (ACTIVITY_RANGE_IDS as readonly string[]).includes(v);

function useStoredRange() {
  const raw = useSyncExternalStore(subscribeRange, readRange, () => null);
  const range: ActivityRange =
    raw != null && isRange(raw) ? raw : DEFAULT_ACTIVITY_RANGE;
  const setRange = (next: ActivityRange) => {
    try {
      localStorage.setItem(RANGE_KEY, next);
    } catch {}
    rangeListeners.forEach((l) => l());
  };
  return [range, setRange] as const;
}

const RANGE_OPTIONS = ACTIVITY_RANGE_IDS.map((id) => ({
  id,
  label: ACTIVITY_RANGES[id].label,
}));
const periodName = (range: ActivityRange) =>
  range === "1y" ? "the last year" : `the last ${ACTIVITY_RANGES[range].long}`;

/** The heading row: the page title and, once there are numbers, the range. */
function Toolbar({
  heading,
  children,
}: {
  heading: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
      {heading}
      {children}
    </div>
  );
}

const RANGE_CLASS =
  "w-full min-w-0 auto-cols-[minmax(0,1fr)] sm:ml-auto sm:w-[21rem] [&>*]:min-w-0 [&>*]:px-1";

export function AnalyticsOverview({ heading }: { heading: React.ReactNode }) {
  const trpc = useTRPC();
  const [range, setRange] = useStoredRange();
  // Switching ranges keeps the last numbers on screen (dimmed) until the new ones arrive.
  const { data, isPlaceholderData } = useQuery({
    ...trpc.report.summary.queryOptions({ range }),
    placeholderData: keepPreviousData,
  });
  // Already cached when this mounts: simply there. Otherwise it fades in
  // over the skeleton.
  const [fadeIn] = useState(() => !data);

  if (!data) return <AnalyticsOverviewSkeleton heading={heading} />;
  if (data.allTimeReports === 0) {
    return (
      <div className="space-y-4">
        <Toolbar heading={heading} />
        <Empty className={cn(WIDGET, "py-16")}>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartSplineIcon />
            </EmptyMedia>
            <EmptyTitle>No analytics yet</EmptyTitle>
            <EmptyDescription>
              Your analyses, buyer leads and shared links show up here once
              you&apos;ve made your first analysis.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/dashboard" />}>
              <PlusIcon />
              New analysis
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }
  return (
    <div className={cn(fadeIn && "animate-content-in motion-reduce:animate-none")}>
      <AnalyticsOverviewView
        heading={heading}
        data={data}
        range={range}
        onRangeChange={setRange}
        updating={isPlaceholderData}
      />
    </div>
  );
}

export function AnalyticsOverviewView({
  heading,
  data,
  range,
  onRangeChange,
  updating,
}: {
  heading: React.ReactNode;
  data: DashboardSummary;
  range: ActivityRange;
  onRangeChange: (range: ActivityRange) => void;
  /** Showing the previous range's numbers while the new ones load. */
  updating?: boolean;
}) {
  const { totals, previous, series, cities } = data;
  const sharePct = pct(totals.sharedReports, totals.reports);
  const cityColor = cityColors(cities);
  const vs = `vs previous ${ACTIVITY_RANGES[range].long}`;
  const taps = totals.listingClicks + totals.contactClicks;

  return (
    <div className="space-y-4">
      <Toolbar heading={heading}>
        <SegmentedChoice
          label="Time range"
          size="sm"
          options={RANGE_OPTIONS}
          value={range}
          onChange={onRangeChange}
          className={RANGE_CLASS}
        />
      </Toolbar>
      <div
        className={cn("space-y-4 transition-opacity", updating && "opacity-60")}
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            icon={FileTextIcon}
            color={COLORS.reports}
            label="Analyses"
            value={totals.reports}
            delta={{ current: totals.reports, previous: previous.reports }}
            note={vs}
            spark={series.map((w) => w.reports)}
          />
          <Kpi
            icon={EyeIcon}
            color={COLORS.visits}
            label="Share link visits"
            value={totals.visits}
            delta={{ current: totals.visits, previous: previous.visits }}
            note={vs}
            spark={series.map((w) => w.visits)}
          />
          <Kpi
            icon={UsersIcon}
            color={COLORS.visitors}
            label="Unique visitors"
            value={totals.visitors}
            delta={{ current: totals.visitors, previous: previous.visitors }}
            note={
              totals.returning
                ? `${totals.returning} came back`
                : vs
            }
          />
          <Kpi
            icon={InboxIcon}
            color={COLORS.leads}
            label="Buyer leads"
            value={totals.leads}
            delta={{ current: totals.leads, previous: previous.leads }}
            note={
              totals.visitors
                ? `${pct(totals.leads, totals.visitors)}% of visitors`
                : vs
            }
            spark={series.map((w) => w.leads)}
          />
          <Kpi
            icon={Share2Icon}
            color={COLORS.shares}
            label="Shared links"
            value={totals.shares}
            note={
              totals.reports
                ? `${sharePct}% of these analyses shared`
                : "Links made in this period"
            }
            meter={sharePct / 100}
          />
          <Kpi
            icon={TimerIcon}
            color={COLORS.time}
            label="Avg. time viewed"
            value={duration(totals.avgSeconds)}
            delta={{ current: totals.avgSeconds, previous: previous.avgSeconds }}
            note={`${totals.engaged} stayed ${ENGAGED_SECONDS}s+`}
          />
          <Kpi
            icon={MousePointerClickIcon}
            color={COLORS.taps}
            label="Listing & contact taps"
            value={taps}
            delta={{ current: taps, previous: previous.taps }}
            note={`${totals.listingClicks} listing · ${totals.contactClicks} contact`}
          />
          <Kpi
            icon={MessagesSquareIcon}
            color={COLORS.chats}
            label="AI chat questions"
            value={totals.chats}
            delta={{ current: totals.chats, previous: previous.chats }}
            note={vs}
            spark={series.map((w) => w.chats)}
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

        <ShareLinks links={data.links} liveLinks={totals.liveLinks} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <BarListCard
            title="Where visitors come from"
            icon={CompassIcon}
            accent={COLORS.visits}
            empty="No visits in this period."
            items={data.sources
              .filter((s) => s.count > 0)
              .map((s) => ({
                key: s.id,
                label: label(VISIT_SOURCES, s.id),
                count: s.count,
                color: SOURCE_COLORS[s.id],
              }))}
            total={totals.visits}
          />
          <Devices devices={data.devices} total={totals.visits} />
          <BarListCard
            title="What buyers open"
            icon={PanelsTopLeftIcon}
            accent={COLORS.reports}
            empty="No visits in this period."
            items={data.tabs
              .filter((t) => t.count > 0)
              .map((t) => ({
                key: t.id,
                label: label(SHAREABLE_TABS, t.id),
                count: t.count,
                color: COLORS.reports,
              }))}
            total={totals.visits}
            className="md:col-span-2 xl:col-span-1"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <WhenTheyLook heat={data.heat} className="lg:col-span-8" />
          <Funnel funnel={data.funnel} className="lg:col-span-4" />
        </div>
      </div>
    </div>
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
  value: number | string;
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
          {typeof value === "number" ? value.toLocaleString("en-CA") : value}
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
    reports: { label: "Analyses", color: COLORS.reports },
    visits: { label: "Visits", color: COLORS.visits },
    leads: { label: "Leads", color: COLORS.leads },
  } satisfies ChartConfig;
  const rows = series.map((w) => ({ ...w, ...bucketLabels(w.start, unit) }));
  const empty = series.every((w) => w.reports === 0 && w.leads === 0 && w.visits === 0);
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
          No analyses, visits or leads in {periodName(range)}
        </p>
      )}
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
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
          No finished analyses in this period.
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

// Last visit, in Toronto time like every other date here.
const visitTime = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: ACTIVITY_TIME_ZONE,
});

const LINK_ROWS = 8;

/** Every share link: who opened it in this range, and what came of it. */
function ShareLinks({
  links,
  liveLinks,
}: {
  links: DashboardSummary["links"];
  liveLinks: number;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? links : links.slice(0, LINK_ROWS);
  const num = "text-right tabular-nums";
  return (
    <DashCard
      title="Share links"
      icon={Link2Icon}
      accent={COLORS.visits}
      action={
        <span className="text-xs text-foreground/55">
          {liveLinks} live {liveLinks === 1 ? "link" : "links"}
        </span>
      }
    >
      {links.length === 0 ? (
        <p className="text-sm text-foreground/55">
          No share links yet. Share an analysis from its page and you&apos;ll
          see here how many people open it, for how long, and who becomes a
          lead.
        </p>
      ) : (
        <div className="-mx-4">
          <Table>
            <TableHeader>
              <TableRow className="text-xs hover:bg-transparent [&>th]:text-foreground/55">
                <TableHead className="pl-4">Property</TableHead>
                <TableHead className={num}>Visits</TableHead>
                <TableHead className={num}>Visitors</TableHead>
                <TableHead className={num}>Avg. time</TableHead>
                <TableHead className={num}>Taps</TableHead>
                <TableHead className={num}>Leads</TableHead>
                <TableHead className="pr-4 text-right">Last visit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((l) => (
                <TableRow key={l.reportId}>
                  <TableCell className="max-w-[18rem] pl-4">
                    <Link
                      href={`/reports/${l.reportId}`}
                      className="flex min-w-0 flex-col underline-offset-4 hover:underline"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">{l.title}</span>
                        {!l.live && (
                          <Badge variant="outline" className="shrink-0">
                            Link off
                          </Badge>
                        )}
                      </span>
                      {l.place && (
                        <span className="truncate text-xs text-foreground/55">
                          {l.place}
                        </span>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell className={cn(num, "font-semibold")}>
                    {l.visits}
                    {l.allTimeVisits > l.visits && (
                      <span className="block text-[11px] font-normal text-foreground/45">
                        {l.allTimeVisits} all time
                      </span>
                    )}
                  </TableCell>
                  <TableCell className={num}>{l.visitors}</TableCell>
                  <TableCell className={num}>
                    {l.visits ? duration(l.avgSeconds) : "–"}
                  </TableCell>
                  <TableCell className={num}>{l.taps}</TableCell>
                  <TableCell className={num}>
                    {l.leads > 0 ? (
                      <span
                        className="px-1.5 py-0.5 font-semibold"
                        style={{
                          color: COLORS.leads,
                          backgroundColor: tint(COLORS.leads, 12),
                        }}
                      >
                        {l.leads}
                      </span>
                    ) : (
                      0
                    )}
                  </TableCell>
                  <TableCell className="pr-4 text-right text-xs text-foreground/60">
                    {l.lastVisit ? visitTime.format(new Date(l.lastVisit)) : "Not opened yet"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {links.length > LINK_ROWS && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => setAll((v) => !v)}
        >
          {all ? "Show fewer" : `Show all ${links.length} links`}
        </Button>
      )}
    </DashCard>
  );
}

type BarItem = { key: string; label: string; count: number; color: string };

/** Labelled bars, longest first, with each one's share of `total`. */
function BarList({ items, total }: { items: BarItem[]; total: number }) {
  const top = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={item.key} className="space-y-1">
          <span className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate font-medium">{item.label}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold">{item.count}</span>
              <span className="ml-1.5 text-xs text-foreground/50">
                {pct(item.count, total)}%
              </span>
            </span>
          </span>
          <span aria-hidden className="block h-2 bg-muted">
            <motion.span
              className="block h-full"
              style={{ backgroundColor: item.color }}
              initial={{ width: 0 }}
              animate={{ width: `${(item.count / top) * 100}%` }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

function BarListCard({
  title,
  icon,
  accent,
  items,
  total,
  empty,
  className,
}: {
  title: string;
  icon: LucideIcon;
  accent: string;
  items: BarItem[];
  total: number;
  empty: string;
  className?: string;
}) {
  return (
    <DashCard title={title} icon={icon} accent={accent} className={className}>
      {items.length === 0 ? (
        <p className="text-sm text-foreground/55">{empty}</p>
      ) : (
        <BarList items={items} total={total} />
      )}
    </DashCard>
  );
}

/** Phones, computers and tablets: one split bar, then the counts. */
function Devices({
  devices,
  total,
}: {
  devices: DashboardSummary["devices"];
  total: number;
}) {
  const seen = devices.filter((d) => d.count > 0);
  return (
    <DashCard title="Devices" icon={MonitorSmartphoneIcon} accent={COLORS.visits}>
      {seen.length === 0 ? (
        <p className="text-sm text-foreground/55">No visits in this period.</p>
      ) : (
        <div className="space-y-4">
          <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden">
            {seen.map((d) => (
              <motion.span
                key={d.id}
                className="h-full"
                style={{ backgroundColor: DEVICE_COLORS[d.id] }}
                initial={{ flexGrow: 0 }}
                animate={{ flexGrow: d.count }}
                transition={{ duration: 0.6 }}
              />
            ))}
          </div>
          <BarList
            total={total}
            items={seen.map((d) => ({
              key: d.id,
              label: label(VISIT_DEVICES, d.id),
              count: d.count,
              color: DEVICE_COLORS[d.id],
            }))}
          />
        </div>
      )}
    </DashCard>
  );
}

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_LONG = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
const hour12 = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

/** Visits by weekday and hour, darker where buyers look most. */
function WhenTheyLook({
  heat,
  className,
}: {
  heat: DashboardSummary["heat"];
  className?: string;
}) {
  const top = Math.max(0, ...heat.flat());
  let best: { day: number; hour: number } | null = null;
  for (let day = 0; day < heat.length; day++) {
    for (let hour = 0; hour < 24; hour++) {
      if (heat[day][hour] > 0 && heat[day][hour] === top) {
        best ??= { day, hour };
      }
    }
  }
  return (
    <DashCard
      title="When buyers look"
      icon={CalendarClockIcon}
      accent={COLORS.visits}
      className={className}
      bodyClassName="relative"
    >
      {top === 0 && (
        <p className="pointer-events-none absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 text-center text-sm text-foreground/55">
          No visits in this period
        </p>
      )}
      <div
        className={cn(
          "grid grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-0.5 sm:gap-1",
          top === 0 && "opacity-40",
        )}
      >
        {heat.map((row, day) => (
          <div key={day} className="contents">
            <span className="self-center text-[11px] text-foreground/55">
              {DAY_NAMES[day]}
            </span>
            {row.map((n, hour) => (
              <span
                key={hour}
                title={`${DAY_NAMES[day]} ${hour12(hour)}: ${n} ${n === 1 ? "visit" : "visits"}`}
                className="aspect-square min-h-2"
                style={{
                  backgroundColor:
                    n === 0 ? "var(--muted)" : tint(COLORS.visits, 20 + Math.round((n / top) * 80)),
                }}
              />
            ))}
          </div>
        ))}
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="pt-1 text-center text-[10px] text-foreground/45">
            {h % 6 === 0 ? hour12(h) : ""}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-foreground/60">
        {best
          ? `Busiest: ${DAY_LONG[best.day]}, ${hour12(best.hour)}–${hour12((best.hour + 1) % 24)} (Toronto time). A good time to post or send a link.`
          : "Times are Toronto time."}
      </p>
    </DashCard>
  );
}

/** From visit to a lead the agent has been in touch with. */
function Funnel({
  funnel,
  className,
}: {
  funnel: DashboardSummary["funnel"];
  className?: string;
}) {
  const steps = [
    { label: "Visits", count: funnel.visits, color: COLORS.visits },
    { label: "Unique visitors", count: funnel.visitors, color: COLORS.visitors },
    { label: "Leads", count: funnel.leads, color: COLORS.leads },
    { label: "Confirmed email or phone", count: funnel.verified, color: "#16a34a" },
    { label: "You contacted", count: funnel.contacted, color: COLORS.time },
  ];
  const top = Math.max(1, funnel.visits);
  return (
    <DashCard
      title="From visit to lead"
      icon={FilterIcon}
      accent={COLORS.leads}
      className={className}
    >
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li key={step.label} className="space-y-1">
            <span className="flex items-center justify-between gap-3 text-[13px]">
              <span className="truncate font-medium">{step.label}</span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold">{step.count}</span>
                {i > 0 && (
                  <span className="ml-1.5 text-xs text-foreground/50">
                    {pct(step.count, steps[i - 1].count)}%
                  </span>
                )}
              </span>
            </span>
            <span aria-hidden className="block h-2 bg-muted">
              <motion.span
                className="block h-full"
                style={{ backgroundColor: step.color }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(1, step.count / top) * 100}%` }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
              />
            </span>
          </li>
        ))}
      </ol>
    </DashCard>
  );
}

/** One KPI card, row for row like <Kpi>. */
function KpiSkeleton({
  spark,
  meter,
  delta = spark,
}: {
  spark?: boolean;
  meter?: boolean;
  /** The note has the change chip (it wraps on phones). */
  delta?: boolean;
}) {
  return (
    <div className={cn(WIDGET, "flex flex-col gap-3 p-4")}>
      <div className="flex h-6 items-center gap-2">
        <Skeleton className="size-6" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className={cn("flex items-end justify-between gap-3", spark ? "h-8" : "h-[30px]")}>
        <Skeleton className="h-[30px] w-14" />
        {spark && <Skeleton className="h-8 w-16" />}
      </div>
      {meter && <Skeleton className="h-1.5 w-full" />}
      {/* The note (with the change chip on most) wraps on phones. */}
      <div className={cn("flex items-center", delta ? "h-[18px] max-sm:h-10" : "h-4 max-sm:h-8")}>
        <Skeleton className={cn("h-3", delta ? "w-32" : "w-28")} />
      </div>
    </div>
  );
}

/** A DashCard's footprint: the h-14 header, then the body. */
function DashCardSkeleton({
  titleWidth,
  className,
  children,
}: {
  titleWidth: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(WIDGET, "flex min-w-0 flex-col", className)}>
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Skeleton className="size-7" />
        <Skeleton className={cn("h-3.5", titleWidth)} />
      </div>
      <div className="flex-1 px-4 pb-4">{children}</div>
    </div>
  );
}

/**
 * Same footprint as the analytics, card by card, so it's replaced without
 * anything moving. The heading is real from the start.
 */
export function AnalyticsOverviewSkeleton({
  heading,
}: {
  heading: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <Toolbar heading={heading}>
        {/* The time-range switch: h-8 plus its border. */}
        <Skeleton aria-hidden className="h-[34px] w-full sm:ml-auto sm:w-[21rem]" />
      </Toolbar>
      <div aria-hidden className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiSkeleton spark />
          <KpiSkeleton spark />
          <KpiSkeleton delta />
          <KpiSkeleton spark />
          <KpiSkeleton meter />
          <KpiSkeleton delta />
          <KpiSkeleton delta />
          <KpiSkeleton spark />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <DashCardSkeleton titleWidth="w-28" className="lg:col-span-8">
            <div className="h-72">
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
                    className="stroke-foreground/10"
                    strokeDasharray="3 4"
                  />
                ))}
                <polyline
                  points="0,70 45,52 90,62 135,35 180,48 225,30 270,40 320,18"
                  fill="none"
                  className="stroke-foreground/10"
                  strokeWidth={4}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          </DashCardSkeleton>
          <DashCardSkeleton titleWidth="w-28" className="lg:col-span-4">
            <div className="space-y-3">
              {[100, 60, 25].map((w) => (
                <div key={w} className="space-y-1">
                  <div className="flex h-5 items-center justify-between">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3 w-4" />
                  </div>
                  <Skeleton className="h-2" style={{ width: `${w}%` }} />
                </div>
              ))}
            </div>
          </DashCardSkeleton>
        </div>
        <DashCardSkeleton titleWidth="w-24">
          <div className="space-y-0">
            <div className="flex h-10 items-center border-b">
              <Skeleton className="h-3 w-full" />
            </div>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex h-[53px] items-center gap-6 border-b last:border-0">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="ml-auto h-3 w-1/2" />
              </div>
            ))}
          </div>
        </DashCardSkeleton>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {["w-40", "w-20", "w-32"].map((w, i) => (
            <DashCardSkeleton
              key={w}
              titleWidth={w}
              className={cn(i === 2 && "md:col-span-2 xl:col-span-1")}
            >
              <BarsSkeleton />
            </DashCardSkeleton>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <DashCardSkeleton titleWidth="w-32" className="lg:col-span-8">
            <Skeleton className="aspect-[26/7] w-full" />
            <Skeleton className="mt-4 h-3 w-64" />
          </DashCardSkeleton>
          <DashCardSkeleton titleWidth="w-32" className="lg:col-span-4">
            <BarsSkeleton rows={[100, 80, 30, 20, 10]} />
          </DashCardSkeleton>
        </div>
      </div>
    </div>
  );
}

/** Rows like <BarList>: a label and count over a bar. */
function BarsSkeleton({ rows = [100, 60, 25] }: { rows?: number[] }) {
  return (
    <div className="space-y-3">
      {rows.map((w, i) => (
        <div key={i} className="space-y-1">
          <div className="flex h-5 items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-8" />
          </div>
          <Skeleton className="h-2" style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  );
}
