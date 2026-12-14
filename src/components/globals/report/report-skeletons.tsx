"use client";

import { useBillingStatus } from "@/components/globals/dashboard/plans-dialog";
import { isSellerTab } from "@/lib/plan-limits";

// Loading placeholders that match the real report components' sizes, so
// nothing jumps when data arrives. Card chrome (titles, icons) renders for
// real; only the contents shimmer.
import {
  CircleCheckIcon,
  SparklesIcon,
  FootprintsIcon,
  GraduationCapIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  CalendarCheckIcon,
  ClapperboardIcon,
  ClipboardCheckIcon,
  GalleryHorizontalIcon,
  HeadingIcon,
  MapIcon,
  MegaphoneIcon,
  UsersRoundIcon,
  ZapIcon,
  ConstructionIcon,
  GaugeIcon,
  TimerIcon,
  BarChart3Icon,
  FileTextIcon,
  HardHatIcon,
  InboxIcon,
  KeyRoundIcon,
  type LucideIcon,
  MapPinnedIcon,
  MessageCircleQuestionIcon,
  MessagesSquareIcon,
  QuoteIcon,
  Share2Icon,
  ShieldCheckIcon,
  UsersIcon,
  Volume2Icon,
  WavesIcon,
  WindIcon,
} from "lucide-react";
import { cn } from "cn";
import { LoadingSignal } from "@/components/globals/top-progress";
import { Skeleton } from "@/components/ui/skeleton";
import { AMENITY_CATEGORIES } from "@/lib/report-sections";
import { ALL_SHAREABLE_TABS } from "@/lib/report-share";
import { AGENT_TABS, BUYER_TABS, tabAccent } from "./report-tabs";
import { DashCard } from "./dash-card";
import { SECTION_ACCENT, tint } from "./section-theme";
import { HIDDEN_UNLESS_TILES } from "./shortcuts-pref-script";
import { WIDGET } from "./widget-styles";

/** A share link's tab bar while it loads: the tabs a link can show. */
const SHARED_TABS = BUYER_TABS.filter((t) =>
  (ALL_SHAREABLE_TABS as readonly string[]).includes(t.id),
);

/** Text-line placeholder that keeps the line's box height (no shrink). */
function Line({
  box = "h-5",
  bar = "h-3.5",
  className,
}: {
  /** Height of the real text line, e.g. h-5 for text-sm. */
  box?: string;
  bar?: string;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center", box)}>
      <Skeleton className={cn(bar, className)} />
    </span>
  );
}

const WIDTHS = ["w-3/5", "w-4/5", "w-1/2", "w-2/3", "w-3/4", "w-2/5"];
const width = (i: number) => WIDTHS[i % WIDTHS.length];

/**
 * A widget tile (StatTile / KpiTile): label, number, the caption's two
 * reserved lines and, when the tab shows one, the micro-visual underneath.
 * `visual` is that visual's height (e.g. h-9 for a CompareMeter).
 */
export function TileSkeleton({ visual }: { visual?: string }) {
  return (
    <div className={cn(WIDGET, "flex min-h-[8.5rem] flex-col p-4")}>
      <span className="flex h-6 items-center gap-2">
        <Skeleton className="size-6 shrink-0" />
        <Skeleton className="h-3.5 w-24" />
      </span>
      <Skeleton className="mt-2 h-8 w-16" />
      <span className="mt-1.5 flex h-[2.25rem] flex-col justify-center gap-1.5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-16" />
      </span>
      {visual && (
        <span className="mt-auto block pt-3">
          <Skeleton className={cn("w-full", visual)} />
        </span>
      )}
    </div>
  );
}

export function TileGridSkeleton({
  count,
  className,
  visual,
}: {
  count: number;
  className?: string;
  visual?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      {Array.from({ length: count }, (_, i) => (
        <TileSkeleton key={i} visual={visual} />
      ))}
    </div>
  );
}

/** Micro-visual heights, as the tabs draw them once loaded. */
const PROXIMITY_METER = "h-[1.6875rem]"; // bar + "Far / Close" scale
const COMPARE_METER = "h-9"; // "Here" and "City" bars

/** Filter chips (amenities, commute, schools): 38 px tall, varied widths. */
export function ChipRowSkeleton({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap gap-1" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="flex h-[2.375rem] items-center gap-2 border bg-card pr-3 pl-1.5"
          style={{ width: `${6.5 + ((i * 37) % 5)}rem` }}
        >
          <Skeleton className="size-6 shrink-0" />
          <Skeleton className="h-3 flex-1" />
        </span>
      ))}
    </div>
  );
}

/** Two-line list rows (title + detail) as used across dashboard cards. */
export function ListSkeleton({
  rows,
  icon = true,
  trailing = false,
  detailLines = 1,
}: {
  rows: number;
  icon?: boolean;
  /** A value on the right (e.g. "6 min", "48%"). */
  trailing?: boolean;
  /** Muted text-xs lines under each title (e.g. 2 for a line-clamp-2). */
  detailLines?: number;
}) {
  return (
    <ul className="divide-y" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-start gap-3 py-2.5">
          {icon && <Skeleton className="mt-0.5 size-4 shrink-0" />}
          <span className="min-w-0 flex-1">
            <Line bar={cn("h-3.5", width(i))} />
            {Array.from({ length: detailLines }, (_, l) => (
              <Line
                key={l}
                box="h-4"
                bar={cn("h-3", l === detailLines - 1 ? width(i + 2) : "w-full")}
              />
            ))}
          </span>
          {trailing && <Line bar="h-4 w-10" />}
        </li>
      ))}
    </ul>
  );
}

/** A paragraph of `lines` lines (text-sm unless `box` says otherwise). */
export function ParagraphSkeleton({
  lines,
  box,
  bar = "h-3.5",
}: {
  lines: number;
  /** Height of one real line, e.g. h-[1.375rem] for text-base leading-snug. */
  box?: string;
  bar?: string;
}) {
  return (
    <div aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Line
          key={i}
          box={box}
          bar={cn(bar, i === lines - 1 ? "w-2/5" : "w-full")}
        />
      ))}
    </div>
  );
}

/** A map card: map area plus its one-line footer. */
export function MapCardSkeleton({ height }: { height: string }) {
  return (
    <div className={cn(WIDGET, "overflow-hidden")}>
      <Skeleton className={cn("w-full", height)} />
      <div className="flex h-[2.3125rem] items-center border-t px-4">
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}

/** Place / stop / school card: 4:3 thumbnail, name, facts, link. */
export function PlaceCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div className={cn(WIDGET, "flex gap-3 p-2.5")}>
      <Skeleton className="aspect-[4/3] w-28 shrink-0 sm:w-32" />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 py-0.5">
        <div>
          <Line bar={cn("h-3.5", width(index))} />
          <Line box="mt-0.5 h-4" bar="h-3 w-1/3" />
        </div>
        <Line box="h-4" bar={cn("h-3", width(index + 3))} />
      </div>
    </div>
  );
}

/** A DashCard with real chrome and shimmering contents. */
function CardShell({
  title,
  icon,
  accent,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  icon: LucideIcon;
  /** The section's colour (defaults to the surrounding tab's). */
  accent?: string;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <DashCard
      title={title}
      icon={icon}
      accent={accent}
      className={className}
      bodyClassName={bodyClassName}
    >
      <div aria-hidden>{children}</div>
    </DashCard>
  );
}

/** Rows of a chart: name on the left, a mark on a track. */
function ChartRowsSkeleton({ rows, diverging = false }: { rows: number; diverging?: boolean }) {
  return (
    <div className="space-y-3">
      <div className="mb-4 flex items-center gap-4">
        <Skeleton className="h-7 w-14" />
        <Skeleton className="h-3 w-32" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid grid-cols-[10rem_minmax(0,1fr)_3rem] items-center gap-3">
          <Skeleton className={cn("h-3", width(i))} />
          <div className="relative h-6">
            <span className={cn("absolute inset-y-0 w-px bg-foreground/10", diverging ? "left-1/2" : "left-0")} />
            <Skeleton
              className="absolute top-1/2 h-3.5 -translate-y-1/2"
              style={
                diverging
                  ? { left: "50%", width: `${12 + ((i * 23) % 30)}%` }
                  : { left: `${10 + ((i * 17) % 25)}%`, width: `${20 + ((i * 29) % 35)}%` }
              }
            />
          </div>
          <Skeleton className="h-3 w-10 justify-self-end" />
        </div>
      ))}
    </div>
  );
}

const MAP_TALL = "h-[28rem] lg:h-[34rem]";
const MAP_SIDE = "h-[24rem] lg:h-[30rem]";

// ---------------------------------------------------------------------------
// One skeleton per tab, mirroring its layout.
// ---------------------------------------------------------------------------

function Busy({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 print:hidden" aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

/**
 * The Overview tab before the report arrives: six score tiles, the
 * neighbourhood map, the selling points, the four quick-look cards and Leads, at
 * the sizes OverviewTab draws them (owner view).
 */
export function OverviewSkeleton({ readOnly = false }: { readOnly?: boolean }) {
  // Without Pro: the buyer cards, and no leads (as the loaded Overview).
  const seller = useBillingStatus().data?.sellerTools === true;
  const buyerCards = readOnly || !seller;
  return (
    <div className="space-y-4">
      <TileGridSkeleton count={6} className="md:grid-cols-3 xl:grid-cols-6" visual="h-1.5" />
      <div className="grid gap-4 lg:grid-cols-12">
        <CardShell
          title="Neighbourhood map"
          icon={MapIcon}
          className="lg:col-span-12"
          bodyClassName="p-0"
        >
          <Skeleton className="h-[22rem] w-full sm:h-[26rem] lg:h-[30rem]" />
          <div className="flex h-[2.3125rem] items-center border-t px-4">
            <Skeleton className="h-3 w-2/3 max-w-md" />
          </div>
        </CardShell>
        {buyerCards ? (
          <>
            <CardShell
              title="Fast facts"
              icon={SparklesIcon}
              className="lg:col-span-7"
            >
              <div className="grid gap-x-6 sm:grid-cols-2">
                <ListSkeleton rows={4} />
                <ListSkeleton rows={4} />
              </div>
            </CardShell>
            <CardShell
              title="A day in the neighbourhood"
              icon={FootprintsIcon}
              className="lg:col-span-5"
            >
              <ParagraphSkeleton lines={2} box="h-[1.375rem]" bar="h-4" />
              <div className="mt-3">
                <ParagraphSkeleton lines={6} box="h-[1.40625rem]" />
              </div>
            </CardShell>
          </>
        ) : (
          <>
            <CardShell
              title="Selling points"
              icon={CircleCheckIcon}
              className="lg:col-span-7"
            >
              <ParagraphSkeleton lines={2} box="h-[1.375rem]" bar="h-4" />
              <div className="mt-3">
                <ListSkeleton rows={5} />
              </div>
            </CardShell>
            <CardShell
              title="Buyers may ask"
              icon={TriangleAlertIcon}
              className="lg:col-span-5"
            >
              <ListSkeleton rows={3} detailLines={2} />
            </CardShell>
          </>
        )}
        {(
          [
            ["Neighbourhood", UsersIcon],
            ["Schools", GraduationCapIcon],
            ["Environment", WavesIcon],
            ["Coming soon", TrendingUpIcon],
          ] as const
        ).map(([title, icon]) => (
          <CardShell
            key={title}
            title={title}
            icon={icon}
            className="lg:col-span-6 xl:col-span-3"
            bodyClassName="py-1"
          >
            <ListSkeleton rows={4} trailing />
          </CardShell>
        ))}
        {!readOnly && seller && (
          <CardShell title="Leads" icon={InboxIcon} className="lg:col-span-12">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border px-3 py-2.5">
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <span className="flex-1 space-y-2 py-0.5">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </span>
                </div>
              ))}
            </div>
          </CardShell>
        )}
      </div>
    </div>
  );
}

export function AmenitiesSkeleton() {
  return (
    <Busy label="Finding nearby amenities">
      <ChipRowSkeleton count={AMENITY_CATEGORIES.length + 1} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <CardShell title="What's close" icon={GaugeIcon} accent={SECTION_ACCENT.amenities} className="lg:col-span-5">
          <div className="flex items-baseline gap-2">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-40" />
          </div>
          <div className="mt-5 grid h-36 grid-cols-5 items-end gap-2">
            {[55, 100, 30, 15, 40].map((h, i) => (
              <Skeleton key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-2 border-t pt-1.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="mx-auto h-2.5 w-8" />
            ))}
          </div>
        </CardShell>
        <CardShell title="Everyday essentials" icon={SparklesIcon} accent={SECTION_ACCENT.amenities} className="lg:col-span-7">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex h-[5.75rem] flex-col justify-between border p-3">
                <span className="flex justify-between">
                  <Skeleton className="size-7" />
                  <Skeleton className="h-5 w-10" />
                </span>
                <span className="space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-2.5 w-24" />
                </span>
              </div>
            ))}
          </div>
        </CardShell>
      </div>
      <MapCardSkeleton height={MAP_TALL} />
    </Busy>
  );
}

export function CommuteSkeleton() {
  return (
    <Busy label="Calculating commute times">
      <TileGridSkeleton count={3} className="md:grid-cols-2 lg:grid-cols-3" />
      <Line box="h-4" bar="h-3 w-64" />
      <CardShell title="Car vs transit" icon={TimerIcon} accent={SECTION_ACCENT.commute}>
        <ChartRowsSkeleton rows={3} />
      </CardShell>
      <Line box="mt-4 h-5" bar="h-3.5 w-32" />
      <ChipRowSkeleton count={6} />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MapCardSkeleton height={MAP_SIDE} />
        </div>
        <div className="space-y-2 lg:col-span-7">
          {Array.from({ length: 5 }, (_, i) => (
            <PlaceCardSkeleton key={i} index={i} />
          ))}
        </div>
      </div>
    </Busy>
  );
}

export function SchoolsSkeleton() {
  return (
    <Busy label="Finding nearby schools">
      <ChipRowSkeleton count={5} />
      <CardShell title="Schools vs provincial average" icon={BarChart3Icon} accent={SECTION_ACCENT.schools}>
        <ChartRowsSkeleton rows={6} diverging />
      </CardShell>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <MapCardSkeleton height={MAP_SIDE} />
          <Skeleton className="h-28 w-full" />
        </div>
        <div className="space-y-5 lg:col-span-7">
          {[0, 1].map((group) => (
            <div key={group}>
              <Line box="mb-2 h-4" bar="h-3 w-40" />
              <div className="space-y-2">
                {Array.from({ length: 3 }, (_, i) => (
                  <PlaceCardSkeleton key={i} index={group * 3 + i} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Busy>
  );
}

export function SafetySkeleton() {
  return (
    <Busy label="Checking crime, flood, noise and air quality">
      <TileGridSkeleton
        count={4}
        className="md:grid-cols-4"
        visual={PROXIMITY_METER}
      />
      <div className="grid gap-4 lg:grid-cols-12">
        <CardShell
          title="Crime"
          icon={ShieldCheckIcon}
          accent={SECTION_ACCENT.safety}
          className="lg:col-span-8"
        >
          <Line box="mb-3 h-4" bar="h-3 w-3/4" />
          <ListSkeleton rows={6} icon={false} trailing />
        </CardShell>
        <div className="space-y-4 lg:col-span-4">
          <CardShell title="Flood & erosion" icon={WavesIcon} accent={SECTION_ACCENT.safety}>
            <div className="grid grid-cols-3 gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="space-y-1.5">
                  <Skeleton className="h-2" />
                  <Skeleton className="h-2.5 w-12" />
                </span>
              ))}
            </div>
            <div className="mt-3">
              <ParagraphSkeleton lines={2} />
            </div>
          </CardShell>
          <CardShell title="Air quality" icon={WindIcon} accent={SECTION_ACCENT.safety}>
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 shrink-0" />
              <div className="flex-1">
                <Line bar="h-3.5 w-24" />
                <Line box="h-4" bar="h-3 w-32" />
              </div>
            </div>
            <Skeleton className="mt-4 h-2.5 w-full" />
          </CardShell>
        </div>
        <CardShell
          title="Noise sources"
          icon={Volume2Icon}
          className="lg:col-span-12"
        >
          <div className="relative mx-3 mt-9 mb-8 h-10">
            <span className="absolute inset-y-0 left-0 w-1/2 bg-muted/70" />
            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-foreground/10" />
            <Skeleton className="absolute top-1/2 left-0 size-8 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-44" />
            <Skeleton className="h-9 w-40" />
          </div>
        </CardShell>
      </div>
    </Busy>
  );
}

export function NeighbourhoodSkeleton() {
  return (
    <Busy label="Loading census figures">
      <TileGridSkeleton count={6} className="md:grid-cols-3" visual={COMPARE_METER} />
      <div className="grid gap-4 lg:grid-cols-12">
        <CardShell
          title="At a glance"
          icon={MapPinnedIcon}
          className="lg:col-span-4"
        >
          <ListSkeleton rows={4} />
        </CardShell>
        <CardShell title="Tenure" icon={KeyRoundIcon} className="lg:col-span-8">
          {[0, 1].map((i) => (
            <div key={i} className="mb-4">
              <Line box="mb-1.5 h-4" bar="h-3 w-1/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </CardShell>
        {Array.from({ length: 4 }, (_, i) => (
          <CardShell
            key={i}
            title="Census"
            icon={UsersIcon}
            className="lg:col-span-4"
          >
            <ListSkeleton rows={3} icon={false} trailing />
          </CardShell>
        ))}
      </div>
    </Busy>
  );
}

export function UpsideSkeleton() {
  return (
    <Busy label="Looking for nearby projects">
      <TileGridSkeleton count={4} className="md:grid-cols-4" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <MapCardSkeleton height={MAP_SIDE} />
        </div>
        <div className="space-y-4 lg:col-span-7">
          <CardShell title="Being built or planned" icon={ConstructionIcon}>
            <ListSkeleton rows={4} trailing />
          </CardShell>
          <CardShell title="Development applications" icon={HardHatIcon}>
            <ListSkeleton rows={4} trailing />
          </CardShell>
        </div>
      </div>
    </Busy>
  );
}

export function MarketingSkeleton() {
  return (
    <Busy label="Writing the marketing kit">
      <div className="grid gap-4 lg:grid-cols-12">
        <div
          className={cn(WIDGET, "flex h-12 items-center px-4 lg:col-span-12")}
        >
          <Skeleton className="h-4 w-80" />
        </div>
        <CardShell title="The pitch" icon={QuoteIcon} className="lg:col-span-7">
          <Line box="h-7" bar="h-5 w-3/4" />
          <div className="mt-2">
            <ParagraphSkeleton lines={3} />
          </div>
        </CardShell>
        <CardShell
          title="Headline options"
          icon={HeadingIcon}
          className="lg:col-span-5"
        >
          <ListSkeleton rows={5} icon={false} trailing />
        </CardShell>
        <CardShell
          title="Listing description"
          icon={FileTextIcon}
          className="lg:col-span-7"
        >
          <ParagraphSkeleton lines={8} />
        </CardShell>
        <CardShell
          title="Social posts"
          icon={Share2Icon}
          className="lg:col-span-5"
        >
          <ParagraphSkeleton lines={8} />
        </CardShell>
        <CardShell
          title="Campaign timeline"
          icon={MegaphoneIcon}
          className="lg:col-span-12"
        >
          <ParagraphSkeleton lines={4} />
        </CardShell>
        <CardShell
          title="Reel & TikTok script"
          icon={ClapperboardIcon}
          className="lg:col-span-7"
        >
          <ListSkeleton rows={6} />
        </CardShell>
        <CardShell
          title="Instagram carousel"
          icon={GalleryHorizontalIcon}
          className="lg:col-span-5"
        >
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        </CardShell>
      </div>
    </Busy>
  );
}

export function PlaybookSkeleton() {
  return (
    <Busy label="Writing the showing playbook">
      <div className="grid gap-4 lg:grid-cols-12">
        <CardShell title="Fast facts" icon={ZapIcon} className="lg:col-span-7">
          <ListSkeleton rows={8} icon={false} />
        </CardShell>
        <CardShell
          title="Neighbourhood tour"
          icon={MapIcon}
          className="lg:col-span-5"
        >
          <Skeleton className="h-[18rem] w-full" />
          <div className="mt-3">
            <ListSkeleton rows={4} trailing />
          </div>
        </CardShell>
        <CardShell
          title="Buyer personas"
          icon={UsersRoundIcon}
          className="lg:col-span-12"
        >
          <div className="grid gap-3 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        </CardShell>
        <CardShell
          title="Talking points"
          icon={MessagesSquareIcon}
          className="lg:col-span-5"
        >
          <ListSkeleton rows={6} />
        </CardShell>
        <CardShell
          title="Tough questions"
          icon={MessageCircleQuestionIcon}
          className="lg:col-span-7"
        >
          <ListSkeleton rows={6} />
        </CardShell>
        <CardShell
          title="Open house plan"
          icon={CalendarCheckIcon}
          className="lg:col-span-7"
        >
          <ListSkeleton rows={5} />
        </CardShell>
        <CardShell
          title="Showing checklist"
          icon={ClipboardCheckIcon}
          className="lg:col-span-5"
        >
          <ListSkeleton rows={6} />
        </CardShell>
      </div>
    </Busy>
  );
}

/**
 * Mirrors the report dashboard at its loaded sizes: address and actions,
 * home details, the "within 15 min" shortcuts, the tab bar and the Overview.
 * Shared links (`readOnly`) have no Share / PDF buttons or edit button.
 */
export function ReportPageSkeleton({
  readOnly = false,
}: {
  /** A shared link: no actions or editing, buyer-facing overview cards. */
  readOnly?: boolean;
}) {
  // Without Pro: no Share button or Pro tabs (as the loaded page).
  const seller = useBillingStatus().data?.sellerTools === true;
  const tabs = readOnly
    ? SHARED_TABS
    : AGENT_TABS.filter((t) => seller || !isSellerTab(t.id));
  return (
    <div
      className="mx-auto w-full max-w-[90rem] space-y-4"
      aria-busy="true"
      aria-label="Loading analysis"
    >
      <LoadingSignal />
      <header className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-start gap-3 sm:gap-6">
            <div className="min-w-0 flex-1">
              {/* h1: text-2xl / sm:text-3xl line boxes. */}
              <div className="flex h-8 items-center sm:h-9">
                <Skeleton className="h-6 w-64 max-w-full sm:h-7 sm:w-80" />
              </div>
              {/* Place, the home's details, then date and build time. */}
              <div className="mt-0.5 flex h-5 items-center">
                <Skeleton className="h-3.5 w-52 max-w-full" />
              </div>
              <div className="mt-0.5 flex h-5 items-center">
                <Skeleton className="h-3.5 w-60 max-w-full" />
              </div>
              <div className="mt-0.5 flex h-5 items-center">
                <Skeleton className="h-3.5 w-36 max-w-full" />
              </div>
            </div>
            {/* Share, then PDF (icon-only squares on phones). */}
            {!readOnly && (
              <div className="flex shrink-0 items-center gap-2">
                {seller && <Skeleton className="size-10 sm:w-[5.5rem]" />}
                <Skeleton className="size-10 sm:w-32" />
              </div>
            )}
          </div>
        </div>
        {/* The "Within 15 min" tiles: shown, like the loaded header, unless
            the agent turned them off. */}
        <div className={cn("space-y-1", HIDDEN_UNLESS_TILES)}>
          <div className="flex h-6 items-center">
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="flex min-h-9 flex-wrap items-center gap-1.5">
            {Array.from({ length: SHORTCUTS }, (_, i) => (
              <Skeleton key={i} className="size-9" />
            ))}
          </div>
        </div>
      </header>

      {/* Tab bar. */}
      <div className="-mx-4 border-b bg-muted/50 px-4 pt-1 sm:-mx-8 sm:px-8">
        <div className="flex gap-1 overflow-hidden">
          {tabs.map((t) => (
            <span
              key={t.id}
              className="flex h-12 flex-none items-center gap-2 px-3 text-sm font-medium text-foreground/35"
            >
              <span
                aria-hidden
                className="grid size-6 place-items-center opacity-60 [&_svg]:size-3.5"
                style={{ backgroundColor: tint(tabAccent(t.id), 10), color: tabAccent(t.id) }}
              >
                <t.icon />
              </span>
              <span className="hidden sm:inline">{t.label}</span>
            </span>
          ))}
        </div>
      </div>

      <OverviewSkeleton readOnly={readOnly} />
    </div>
  );
}

/** Amenity categories plus the transit shortcuts after them. */
const SHORTCUTS = AMENITY_CATEGORIES.length + 3;
