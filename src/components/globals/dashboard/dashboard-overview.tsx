"use client";

// The dashboard home under the address search: what the agent has made and
// what it brought in. Four numbers with their own mini trend, the weekly
// chart, top cities and the latest reports, each in its own colour.
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  BarChart3Icon,
  FileTextIcon,
  InboxIcon,
  type LucideIcon,
  MapPinnedIcon,
  Share2Icon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { cn } from "cn";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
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

const shortDate = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });

/** A steady colour per city, so the same city always looks the same. */
const CITY_COLORS = ["#2563eb", "#7c3aed", "#0f766e", "#b45309", "#db2777", "#ea580c", "#16a34a", "#4f46e5"];
const hashColor = (city: string | null) =>
  city ? CITY_COLORS[[...city].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % CITY_COLORS.length] : "#64748b";

/** Top cities get distinct colours by rank; any other city a hashed one. */
function cityColors(cities: DashboardSummary["cities"]) {
  const ranked = new Map(cities.map((c, i) => [c.city, CITY_COLORS[i % CITY_COLORS.length]]));
  return (city: string | null) => (city && ranked.get(city)) || hashColor(city);
}

export function DashboardOverview() {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.report.summary.queryOptions());
  if (!data) return <DashboardOverviewSkeleton />;
  if (data.totals.reports === 0) return null;
  return <DashboardOverviewView data={data} />;
}

export function DashboardOverviewView({ data }: { data: DashboardSummary }) {
  const { totals, weekly, cities, recent } = data;
  const sharePct = totals.reports ? Math.round((totals.shares / totals.reports) * 100) : 0;
  const cityColor = cityColors(cities);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={FileTextIcon}
          color={COLORS.reports}
          label="Reports"
          value={totals.reports}
          note={`${totals.reportsThisMonth} this month`}
          spark={weekly.map((w) => w.reports)}
        />
        <Kpi
          icon={InboxIcon}
          color={COLORS.leads}
          label="Buyer leads"
          value={totals.leads}
          note={`${totals.leads30d} in 30 days`}
          spark={weekly.map((w) => w.leads)}
        />
        <Kpi
          icon={Share2Icon}
          color={COLORS.shares}
          label="Shared links"
          value={totals.shares}
          note={`${sharePct}% of reports`}
          meter={sharePct / 100}
        />
        <Kpi
          icon={MapPinnedIcon}
          color={COLORS.cities}
          label="Cities"
          value={cities.length}
          note={cities[0] ? `Most in ${cities[0].city}` : "—"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <WeeklyChart weekly={weekly} className="lg:col-span-8" />
        <TopCities cities={cities} colorOf={cityColor} className="lg:col-span-4" />
      </div>

      <section className="space-y-2">
        <div className="flex items-center gap-2.5 pt-2">
          <IconTile icon={FileTextIcon} accent={COLORS.reports} size="sm" />
          <h2 className="text-sm font-semibold tracking-tight">Latest reports</h2>
        </div>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((r, i) => (
            <motion.li
              key={r.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <Item
                render={<Link href={`/reports/${r.id}`} />}
                className={cn(WIDGET, "group/rep h-full gap-3 p-3 transition-shadow hover:shadow-[0_12px_28px_-14px_rgb(0_0_0/0.3)]")}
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
                      <Badge variant="outline" className="gap-1 px-1.5 text-[10px]" style={{ color: COLORS.shares }}>
                        <Share2Icon aria-hidden />
                        Shared
                      </Badge>
                    )}
                    {r.leads > 0 && (
                      <Badge variant="outline" className="gap-1 px-1.5 text-[10px]" style={{ color: COLORS.leads }}>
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
      </section>
    </div>
  );
}

function Kpi({
  icon,
  color,
  label,
  value,
  note,
  spark,
  meter,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  value: number;
  note: string;
  /** Weekly counts: a row of tiny columns. */
  spark?: number[];
  /** 0–1: a thin bar. */
  meter?: number;
}) {
  const top = Math.max(1, ...(spark ?? []));
  return (
    <div className={cn(WIDGET, "relative flex flex-col gap-3 overflow-hidden p-4")}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5" style={{ backgroundColor: color }} />
      <div className="flex items-center gap-2">
        <IconTile icon={icon} accent={color} size="sm" />
        <span className="text-xs font-medium text-foreground/65">{label}</span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums">
          {value.toLocaleString("en-CA")}
        </span>
        {spark && (
          <span aria-hidden className="flex h-8 items-end gap-0.5">
            {spark.map((v, i) => (
              <motion.span
                key={i}
                className="w-1.5"
                style={{ backgroundColor: v ? color : tint(color, 18) }}
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(8, (v / top) * 100)}%` }}
                transition={{ duration: 0.4, delay: i * 0.03 }}
              />
            ))}
          </span>
        )}
      </div>
      {meter != null && (
        <span aria-hidden className="h-1.5" style={{ backgroundColor: tint(color, 15) }}>
          <motion.span
            className="block h-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(1, meter) * 100}%` }}
            transition={{ duration: 0.6 }}
          />
        </span>
      )}
      <span className="text-xs text-foreground/50">{note}</span>
    </div>
  );
}

function WeeklyChart({ weekly, className }: { weekly: DashboardSummary["weekly"]; className?: string }) {
  const config = {
    reports: { label: "Reports", color: COLORS.reports },
    leads: { label: "Leads", color: COLORS.leads },
  } satisfies ChartConfig;
  const rows = weekly.map((w) => ({ ...w, week: shortDate.format(new Date(w.weekStart)) }));
  return (
    <DashCard
      title="Last 8 weeks"
      icon={BarChart3Icon}
      accent={COLORS.reports}
      className={className}
      action={
        <span className="flex items-center gap-3 text-[11px] text-foreground/60">
          {Object.values(config).map((c) => (
            <span key={c.label} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5" style={{ backgroundColor: c.color }} />
              {c.label}
            </span>
          ))}
        </span>
      }
    >
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <BarChart data={rows} margin={{ left: -20, right: 4, top: 8, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" strokeOpacity={0.5} />
          <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <ChartTooltip cursor={{ fillOpacity: 0.05 }} content={<ChartTooltipContent />} />
          <Bar dataKey="reports" fill="var(--color-reports)" maxBarSize={18} animationDuration={700} />
          <Bar dataKey="leads" fill="var(--color-leads)" maxBarSize={18} animationDuration={700} />
        </BarChart>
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
    <DashCard title="Where you work" icon={MapPinnedIcon} accent={COLORS.cities} className={className}>
      {cities.length === 0 ? (
        <p className="text-sm text-foreground/55">Cities show up once reports finish.</p>
      ) : (
        <ul className="space-y-3">
          {cities.map((c, i) => (
            <li key={c.city} className="space-y-1">
              <span className="flex items-center justify-between text-[13px]">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className="size-2.5 shrink-0" style={{ backgroundColor: cityColor(c.city) }} />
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
          <div className="flex h-56 items-end gap-3 px-4 pb-4">
            {[40, 65, 30, 80, 55, 70, 45, 90].map((h, i) => (
              <Skeleton key={i} className="flex-1" style={{ height: `${h}%` }} />
            ))}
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
