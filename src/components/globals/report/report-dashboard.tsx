"use client";

import {
  AlertCircleIcon,
  CalendarIcon,
  LockIcon,
  type LucideIcon,
  MapPinIcon,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- used by the hidden Regenerate button (see the header)
  RefreshCwIcon,
  StarIcon,
  TimerIcon,
} from "lucide-react";
import { ScrollArrows } from "@/components/globals/scroll-arrows";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTabSwitchScroll } from "@/hooks/use-tab-switch-scroll";
import { ShortcutsRow } from "./shortcuts-pref";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  aiMetaSchema,
  AMENITY_CATEGORIES,
  JOB_KINDS,
  type JobKind,
  SECTION_KEYS,
  TRANSIT_KINDS,
  type TransitKind,
} from "@/lib/report-sections";
import { type AmenityFilter, AmenitiesTab } from "./amenities-tab";
import { AMENITY_ICONS } from "./amenity-icons";
import { CommuteTab, type StopFilter } from "./commute-tab";
import { NeighbourhoodTab } from "./neighbourhood-tab";
import { NewHomesCard } from "./new-homes-card";
import { RentCard } from "./rent-card";
import { SECTION_ACCENT } from "./section-theme";
import { EditHomeDetailsButton, HomeFactsLine } from "./home-facts";
import { PaymentEstimate } from "./payment-estimate";
import { OverviewTab } from "./overview-tab";
import { MarketingPanel, PlaybookPanel } from "./copy-panels";
import { DownloadPdfButton } from "./download-pdf-button";
import { ShareReportButton } from "./share-report-button";
import {
  formatDistance,
  formatDuration,
  formatNumericDate,
  reportMapsUrl,
  type ReportData,
} from "./report-format";
import {
  getJob,
  getReportSections,
  getSection,
  hasCopyForMode,
  isJobActive,
  useRerunJob,
} from "./report-hooks";
import { TRANSIT_ICONS } from "./transit-icons";
import { ModeSwap, useTravelMode } from "@/components/globals/travel-mode";
import type { TravelTimes } from "@/lib/travel";
import { LeadsTab } from "./leads-tab";
import {
  AGENT_TABS,
  BUYER_TABS,
  parseTab,
  tabAccent,
  type TabId,
} from "./report-tabs";
import { SectionAccentContext } from "./dash-card";
import { SafetyTab } from "./safety-tab";
import { UpsideTab } from "./upside-tab";
import {
  type CalculatorId,
  CalculatorsTab,
} from "./calculators/calculators-tab";
import { StickyNote } from "./sticky-note";
import { useMarkOpened, VisitSummary, YourTake } from "./your-take";
import { FitFact } from "./fit-score";
import { useReportAccess, useTabLocked, useTabVisible } from "./report-access";
import { LockedTabPanel } from "./locked-tab-panel";
import { useSellerTabHidden } from "./seller-tools";
import { areaRentFor, startingRent } from "@/lib/finance/market-rent";
import { savedCalculatorsSchema } from "@/lib/finance/scenario";
import { SchoolsTab } from "./schools-tab";
import { VideoTab } from "./video-tab";
import { SectionGate } from "./section-gate";
import {
  AmenitiesSkeleton,
  CommuteSkeleton,
  NeighbourhoodSkeleton,
  SafetySkeleton,
  SchoolsSkeleton,
  UpsideSkeleton,
} from "./report-skeletons";
import { trackReportBuild } from "./build-toasts";

/** Header shortcuts show places reachable within this many minutes. */
const REACH_MINUTES = 15;
const REACH_PHRASE = {
  walk: "walk",
  drive: "by car",
} as const;
/** Shortcut icons ease in and out as the travel mode changes. */
const SHORTCUT_MOTION = {
  layout: "position",
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.85 },
  transition: { duration: 0.2, ease: "easeOut" },
} as const;

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- used by the hidden Regenerate button (see the header)
const MODE_GERUND = {
  walk: "walking",
  drive: "driving",
} as const;

/** Height of the sticky dashboard header the tab bar sits under. */
const STICKY_OFFSET = 56;

/** Header shortcut: the place icon over its travel time. */
const SHORTCUT_TILE =
  "size-9 flex-col gap-0.5 bg-card p-0 [&_svg:not([class*='size-'])]:size-3.5";

/** The travel mode's icon and the minutes, together under the place icon. */
function ShortcutTime({
  icon: ModeIcon,
  minutes,
}: {
  icon: LucideIcon;
  minutes: number;
}) {
  return (
    <span className="flex items-center gap-0.5 text-[9px] leading-none font-semibold text-foreground/60 tabular-nums">
      <ModeSwap className="gap-0.5">
        <ModeIcon aria-hidden className="size-2 text-foreground/45" />
        {Math.max(1, Math.round(minutes))}
      </ModeSwap>
    </span>
  );
}

export function ReportDashboard({
  report,
  embedded = false,
}: {
  report: ReportData;
  /**
   * Inside a comparison: its header already shows the address, the note
   * and the home details, so they're left out here.
   */
  embedded?: boolean;
}) {
  const searchParams = useSearchParams();
  const requestedTab = parseTab(searchParams.get("tab"));
  const [amenityFilter, setAmenityFilter] = useState<AmenityFilter>("all");
  const [stopFilter, setStopFilter] = useState<StopFilter>("all");
  const travel = useTravelMode();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- used by the hidden Regenerate button (see the header)
  const [detailsChanged, setDetailsChanged] = useState(false);
  const tabsTopRef = useRef<HTMLDivElement>(null);
  const tabsListRef = useRef<HTMLDivElement>(null);
  const rerun = useRerunJob(report.id);
  // A shared link: view only (no edits, refreshes, exports or private notes),
  // and only the tabs the agent chose to share.
  const { readOnly, listingUrl } = useReportAccess();
  const tabVisible = useTabVisible();
  // Pro links: shared tabs held back until the buyer confirms their contact.
  const tabLocked = useTabLocked();
  // Basic and Starter: Marketing, Playbook, Video and Leads are Pro, and
  // hidden altogether.
  const sellerTabHidden = useSellerTabHidden();
  // Ordered for whoever's looking: the agent's page, or the buyer's link
  // (what they can open first, then the locked ones).
  const ordered = readOnly ? BUYER_TABS : AGENT_TABS;
  const tabs = [
    ...ordered.filter((t) => tabVisible(t.id)),
    ...ordered.filter((t) => tabLocked(t.id)),
  ].filter((t) => !sellerTabHidden(t.id));
  const tab = tabs.some((t) => t.id === requestedTab)
    ? requestedTab
    : (tabs[0]?.id ?? "overview");
  const scrollOnSwitch = useTabSwitchScroll(tabsTopRef, tab, STICKY_OFFSET);

  // Native history API: Next keeps useSearchParams in sync, with no
  // server round trip (the report data is already on the client).
  // "Run the rental numbers" and similar: open the Calculators tab on one.
  const [calcFocus, setCalcFocus] = useState<{ id: CalculatorId } | null>(null);
  const openCalculator = (id: CalculatorId) => {
    setCalcFocus({ id });
    goTo("calculators");
  };

  const goTo = (next: TabId, focus?: string) => {
    if (!tabs.some((t) => t.id === next)) return;
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);

    if (focus) {
      // Header shortcut: open that amenity category or transit stop kind.
      if (next === "commute") setStopFilter(focus as StopFilter);
      else setAmenityFilter(focus as AmenityFilter);
      return;
    }
    // Plain tab switch: if the reader is already past the tab bar, back to
    // where the content starts, once the new tab is drawn.
    scrollOnSwitch();
  };

  const data = getReportSections(report, travel.mode);
  // CMHC's rents for the area: the rent calculators start from them.
  const rentArgs = {
    place: data.demographics?.place,
    city: report.property?.city,
    province: report.property?.province,
    bedrooms: data.listing?.bedrooms,
    propertyType: data.listing?.propertyType,
  };
  const working = Object.values(JOB_KINDS).some((kind) =>
    isJobActive(getJob(report, kind)),
  );
  // Progress shows as a toast (build-toasts), which keeps polling if the
  // agent leaves. A comparison tracks its two reports itself.
  useEffect(() => {
    if (working && !readOnly && !embedded) trackReportBuild(report.id);
  }, [working, readOnly, embedded, report.id]);
  useMarkOpened(report.id, !readOnly && !embedded);
  const visit = { touredAt: report.touredAt, rating: report.rating };
  const aiJob = getJob(report, JOB_KINDS.ai);
  const identityJob = getJob(report, JOB_KINDS.identity);
  const unlocated =
    identityJob?.status === "failed" && report.property?.latitude == null;

  // Older reports aren't re-fetched for photos or newer amenity categories:
  // each refresh is a paid set of Google lookups.

  // Reports from before Ontario-wide crime and noise data: refresh safety once.
  const safetyJob = getJob(report, JOB_KINDS.safety);
  const safetyBackfilled = useRef(false);
  // Also reports without highway/rail distances: a failed lookup, or older
  // reports outside Ontario from before the data covered all of Canada.
  const needsAreaCrime =
    data.safety != null &&
    (data.safety.areaCrime === undefined || !data.safety.noise.roadsCovered);
  useEffect(() => {
    if (
      readOnly ||
      !needsAreaCrime ||
      safetyBackfilled.current ||
      isJobActive(safetyJob)
    )
      return;
    safetyBackfilled.current = true;
    rerun.mutate({ id: report.id, kind: JOB_KINDS.safety });
  }, [readOnly, needsAreaCrime, safetyJob, rerun, report.id]);

  // Reports from when development applications were Toronto-only: refresh
  // upside once so connected municipalities fill in.
  const upsideJob = getJob(report, JOB_KINDS.upside);
  const upsideBackfilled = useRef(false);
  const needsDevelopment =
    data.upside != null &&
    data.upside.development == null &&
    /Toronto only/i.test(data.upside.developmentNote ?? "");
  useEffect(() => {
    if (
      readOnly ||
      !needsDevelopment ||
      upsideBackfilled.current ||
      isJobActive(upsideJob)
    )
      return;
    upsideBackfilled.current = true;
    rerun.mutate({ id: report.id, kind: JOB_KINDS.upside });
  }, [readOnly, needsDevelopment, upsideJob, rerun, report.id]);

  const regenerate = () => {
    setDetailsChanged(false);
    rerun.mutate({ id: report.id, kind: JOB_KINDS.ai });
  };
  const regenerating = isJobActive(aiJob) || rerun.isPending;
  // AI copy written for another travel mode (older copy: walk).
  // Older copy written for one mode only: offer to write it for this one.
  const copyMeta = getSection(report, SECTION_KEYS.marketing, aiMetaSchema);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- used by the hidden Regenerate button (see the header)
  const copyModeStale =
    copyMeta != null &&
    !hasCopyForMode(report, SECTION_KEYS.marketing, travel.mode) &&
    (copyMeta.travelMode ?? "walk") !== travel.mode;

  // Header shortcuts: only what's reachable within REACH_MINUTES in the
  // selected mode, so walking shows a few, driving more.
  const quickest = <T extends TravelTimes>(places: T[]) =>
    places.reduce<T | undefined>(
      (best, p) =>
        !best || travel.time(p).minutes < travel.time(best).minutes ? p : best,
      undefined,
    );
  const reachable = <T extends TravelTimes>(places: T[]) => {
    const best = quickest(places);
    return best && travel.time(best).minutes <= REACH_MINUTES ? best : null;
  };
  /** How many of these places are within REACH_MINUTES (for the tooltip). */
  const countInReach = (places: TravelTimes[]) =>
    places.filter((p) => travel.time(p).minutes <= REACH_MINUTES).length;
  const amenityShortcuts = (
    tabVisible("amenities") ? AMENITY_CATEGORIES : []
  ).flatMap((category) => {
    const places = data.amenities?.categories[category.id] ?? [];
    const nearest = reachable(places);
    return nearest ? [{ category, nearest, count: countInReach(places) }] : [];
  });
  const transitShortcuts = (
    tabVisible("commute") ? (Object.keys(TRANSIT_KINDS) as TransitKind[]) : []
  ).flatMap((kind) => {
    const places = data.commute?.stations.filter((s) => s.kind === kind) ?? [];
    const nearest = reachable(places);
    return nearest ? [{ kind, nearest, count: countInReach(places) }] : [];
  });
  const shortcutsLoading =
    (!data.amenities && isJobActive(getJob(report, JOB_KINDS.amenities))) ||
    (!data.commute && isJobActive(getJob(report, JOB_KINDS.commute)));

  const full = report.property?.formattedAddress ?? report.inputAddress;
  const [street, ...rest] = full.split(",").map((s) => s.trim());
  const place = rest.filter((s) => s !== "Canada").join(", ");
  // A share link opens the listing the agent gave; otherwise Google Maps.
  const addressLink = listingUrl
    ? { href: listingUrl, label: "Open the listing", sr: "opens the listing" }
    : { href: reportMapsUrl(report), label: "Open in Google Maps", sr: "opens Google Maps" };

  const tabState = (kinds: readonly JobKind[]) => {
    const states = kinds.map((k) => getJob(report, k));
    if (states.some((j) => isJobActive(j))) return "active";
    if (states.some((j) => j?.status === "failed")) return "failed";
    return null;
  };

  return (
    <div className="mx-auto w-full max-w-[90rem] space-y-4">
      {/* Address with the home's details, actions; amenities underneath. */}
      <header className="space-y-4">
        {/* Address with the actions on its right (every screen size, so they
            never jump above the address on phones); details underneath. */}
        <div className="space-y-3">
          <div className="flex items-start gap-3 sm:gap-6">
            {embedded ? (
              // The comparison header shows the address; keep the PDF right.
              <div className="flex-1" />
            ) : (
              // A grid, so the note, pen and star sit beside the address on
              // wider screens but drop to the date line's right on phones,
              // where the address needs the room.
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 sm:grid-cols-[minmax(0,max-content)_1fr]">
                  {/* Opens the listing (share links) or Google Maps. */}
                  <h1 className="col-span-2 row-start-1 min-w-0 truncate text-xl font-semibold tracking-tight sm:col-span-1 sm:text-3xl">
                    <a
                      href={addressLink.href}
                      // Counted on share links (share-visit-tracker).
                      data-track={listingUrl ? "listing" : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={addressLink.label}
                      className="underline-offset-4 decoration-foreground/30 transition-colors hover:underline focus-visible:underline focus-visible:outline-none"
                    >
                      {street}
                      <span className="sr-only"> ({addressLink.sr})</span>
                    </a>
                  </h1>
                  {/* The agent's private note, then the pen for the home's
                      details: never on a shared link. */}
                  {!readOnly && (
                    <div className="col-start-2 row-start-4 flex items-center gap-2 justify-self-end max-sm:mt-2 sm:row-start-1 sm:gap-2.5 sm:justify-self-start">
                      <StickyNote
                        key={report.id}
                        report={report}
                        street={street}
                      />
                      <EditHomeDetailsButton
                        report={report}
                        listing={data.listing}
                        onSaved={() => setDetailsChanged(true)}
                      />
                      <YourTake reportId={report.id} visit={visit} />
                    </div>
                  )}
                <p className="col-span-2 row-start-2 mt-0.5 flex items-center gap-1.5 text-[13px] text-foreground/60 sm:text-sm">
                  <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">{place || "Canada"}</span>
                </p>
                {/* The home's details, in the place line's colour. */}
                <HomeFactsLine
                  className="col-span-2 row-start-3"
                  report={report}
                  listing={data.listing}
                  afterPrice={
                    <PaymentEstimate
                      report={report}
                      listing={data.listing}
                      saved={
                        readOnly
                          ? null
                          : getSection(report, SECTION_KEYS.calculators, savedCalculatorsSchema)
                      }
                      onOpenCalculators={() => goTo("calculators")}
                    />
                  }
                  // The owner's own priorities: never on a shared link.
                  after={!readOnly && <FitFact report={report} data={data} />}
                />
                {/* Date and build time on their own line, so the place
                    isn't squeezed on phones. */}
                <p className="col-start-1 row-start-4 mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-foreground/60 max-sm:mt-2 sm:col-span-2 sm:text-sm">
                  <CalendarIcon aria-hidden className="size-3.5 shrink-0" />
                  <span className="shrink-0 tabular-nums">
                    {formatNumericDate(report.createdAt)}
                  </span>
                  {report.buildSeconds != null && (
                    <>
                      <span aria-hidden>·</span>
                      <span
                        className="flex shrink-0 items-center gap-1 tabular-nums"
                        title="How long this analysis took to build"
                      >
                        <TimerIcon aria-hidden className="size-3.5" />
                        <span className="sr-only">Built in </span>
                        {formatDuration(report.buildSeconds)}
                      </span>
                    </>
                  )}
                  {!readOnly && <VisitSummary visit={visit} />}
                </p>
              </div>
            )}

            <div className="flex shrink-0 items-center gap-2">
              {/* Regenerate AI copy: hidden for now. The logic (regenerate,
                  detailsChanged, copyModeStale) is still wired up; uncomment
                  this block to bring the button back.
              {detailsChanged || (copyModeStale && !regenerating) ? (
                <Button
                  onClick={regenerate}
                  disabled={regenerating}
                  className="h-10 px-4"
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  {detailsChanged
                    ? "Regenerate copy"
                    : `Rewrite copy for ${MODE_GERUND[travel.mode]}`}
                </Button>
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={regenerate}
                        disabled={regenerating}
                        aria-label="Regenerate AI copy"
                        className="size-10 bg-card"
                      />
                    }
                  >
                    <RefreshCwIcon
                      className={regenerating ? "animate-spin" : undefined}
                    />
                  </TooltipTrigger>
                  <TooltipContent>Regenerate AI copy</TooltipContent>
                </Tooltip>
              )}
              */}
              {/* Owner only: share the report, or download it as a PDF. */}
              {!readOnly && (
                <>
                  <ShareReportButton reportId={report.id} />
                  {/* Fixed width: "PDF" / progress / "Try again" don't shift the row; icon-only on phones. */}
                  <DownloadPdfButton
                    reportId={report.id}
                    disabled={working}
                    iconOnlyOnPhones
                    className="size-10 px-0 sm:w-32 sm:px-4"
                  />
                </>
              )}
            </div>
          </div>
        </div>

        {/* "Within 15 min walk" on its own line, the tiles underneath. Shown
            unless "Amenity tiles" is turned off in this browser's account
            menu (shared links included).
            Instant tooltips; moving along the row switches them at once. */}
        {(tabVisible("amenities") || tabVisible("commute")) && (
          <TooltipProvider delay={0} closeDelay={0}>
            <ShortcutsRow
              label={
                !shortcutsLoading &&
                amenityShortcuts.length + transitShortcuts.length === 0
                  ? `Nothing within ${REACH_MINUTES} min ${REACH_PHRASE[travel.mode]}`
                  : `Within ${REACH_MINUTES} min ${REACH_PHRASE[travel.mode]}`
              }
            >
              <ul
                aria-labelledby="reach-heading"
                className="flex min-h-9 flex-wrap items-center gap-1.5"
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {amenityShortcuts.map(({ category, nearest, count }) => {
                    const Icon = AMENITY_ICONS[category.id];
                    const tip = `${category.label} · ${travel.minutes(nearest)} ${travel.verb} · ${nearest.name}`;
                    return (
                      <motion.li key={category.id} {...SHORTCUT_MOTION}>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="outline"
                                size="icon"
                                aria-label={tip}
                                onClick={() => goTo("amenities", category.id)}
                                className={SHORTCUT_TILE}
                              />
                            }
                          >
                            <Icon
                              aria-hidden
                              style={{ color: category.color }}
                            />
                            <ShortcutTime
                              icon={travel.icon}
                              minutes={travel.time(nearest).minutes}
                            />
                          </TooltipTrigger>
                          <TooltipContent className="p-0">
                            <ShortcutTip
                              icon={Icon}
                              color={category.color}
                              label={category.label}
                              place={nearest}
                              time={`${travel.minutes(nearest)} ${travel.verb}`}
                              count={count}
                              reach={`${REACH_MINUTES} min ${REACH_PHRASE[travel.mode]}`}
                              rating={nearest.rating}
                              action="See all on the Amenities tab"
                            />
                          </TooltipContent>
                        </Tooltip>
                      </motion.li>
                    );
                  })}

                  {/* Transit overview; the Commute tab has the detail. */}
                  {amenityShortcuts.length > 0 &&
                    transitShortcuts.length > 0 && (
                      <motion.li
                        key="divider"
                        aria-hidden
                        className="flex h-9 px-1"
                        {...SHORTCUT_MOTION}
                      >
                        <Separator orientation="vertical" />
                      </motion.li>
                    )}
                  {transitShortcuts.map(({ kind, nearest, count }) => {
                    const meta = TRANSIT_KINDS[kind];
                    const Icon = TRANSIT_ICONS[kind];
                    const tip = `${meta.label} · ${travel.minutes(nearest)} ${travel.verb} · ${nearest.name}`;
                    return (
                      <motion.li key={kind} {...SHORTCUT_MOTION}>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="outline"
                                size="icon"
                                aria-label={tip}
                                onClick={() => goTo("commute", kind)}
                                className={SHORTCUT_TILE}
                              />
                            }
                          >
                            <Icon aria-hidden style={{ color: meta.color }} />
                            <ShortcutTime
                              icon={travel.icon}
                              minutes={travel.time(nearest).minutes}
                            />
                          </TooltipTrigger>
                          <TooltipContent className="p-0">
                            <ShortcutTip
                              icon={Icon}
                              color={meta.color}
                              label={meta.label}
                              place={nearest}
                              time={`${travel.minutes(nearest)} ${travel.verb}`}
                              count={count}
                              reach={`${REACH_MINUTES} min ${REACH_PHRASE[travel.mode]}`}
                              action="See all on the Commute tab"
                            />
                          </TooltipContent>
                        </Tooltip>
                      </motion.li>
                    );
                  })}

                  {/* Placeholder tiles while the places load. */}
                  {shortcutsLoading &&
                    amenityShortcuts.length + transitShortcuts.length === 0 && (
                      <motion.li
                        key="loading"
                        className="flex gap-1.5"
                        aria-label="Finding places nearby"
                        {...SHORTCUT_MOTION}
                      >
                        {Array.from({ length: 8 }, (_, i) => (
                          <Skeleton key={i} className="size-9" />
                        ))}
                      </motion.li>
                    )}
                </AnimatePresence>
              </ul>
            </ShortcutsRow>
          </TooltipProvider>
        )}
      </header>

      {/* The address couldn't be placed: say so once, with the way forward,
          rather than leaving every tab to fail on its own. */}
      {unlocated && (
        <Alert className="border-destructive/30 px-4 py-3">
          <AlertCircleIcon className="text-destructive" />
          <AlertTitle>We couldn&apos;t locate this address</AlertTitle>
          <AlertDescription>
            {identityJob?.error ??
              "Check the street number and town, or drop a pin on the map."}
          </AlertDescription>
          <AlertAction className="top-1/2 right-3 -translate-y-1/2">
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              New search
            </Button>
          </AlertAction>
        </Alert>
      )}

      {/* The ref marks where the tab bar starts (for scroll-on-switch). */}
      <div ref={tabsTopRef}>
        <Tabs
          value={tab}
          onValueChange={(value) => goTo(value as TabId)}
          className="gap-4"
        >
          {/* Sticky, so every section stays one click away. */}
          {/* z-[15]: above page content (focused chips and map pins use
              z-10) as it scrolls under, below the app header (z-20). */}
          <div className="sticky top-14 z-[15] -mx-4 bg-background sm:-mx-8">
            {/* Same tint as the page behind, so the bar doesn't show as a band. */}
            <div className="relative border-b bg-muted/50 px-4 pt-1 sm:px-8">
              <TabsList ref={tabsListRef} className="relative h-auto w-full scroll-fade-x no-scrollbar justify-start gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain bg-transparent p-0 group-data-horizontal/tabs:h-auto">
                {tabs.map((t) => {
                  const locked = tabLocked(t.id);
                  const state = locked ? null : tabState(t.kinds);
                  return (
                    <TabsTrigger
                      key={t.id}
                      value={t.id}
                      className="group/tab relative h-12 flex-none gap-2 border-0 px-3 font-medium text-foreground/55 transition-colors after:hidden hover:bg-transparent hover:text-foreground data-active:bg-transparent data-active:text-foreground data-active:shadow-none group-data-[variant=default]/tabs-list:data-active:shadow-none"
                      style={{ "--tab-accent": tabAccent(t.id) } as React.CSSProperties}
                    >
                      {/* Always in the section's colour, so the colour
                          becomes the section's name at a glance. */}
                      <span
                        aria-hidden
                        className="relative grid size-6 place-items-center bg-[color-mix(in_oklch,var(--tab-accent)_10%,transparent)] text-(--tab-accent) opacity-75 transition-[opacity,background-color] group-hover/tab:opacity-100 group-data-active/tab:bg-(--tab-accent) group-data-active/tab:text-white group-data-active/tab:opacity-100 [&_svg]:size-3.5"
                      >
                        <t.icon />
                        {/* Preparing: a light runs around the square's
                            inner edge, in the icon's colour. */}
                        {state === "active" && (
                          <span className="border-spinner" />
                        )}
                      </span>
                      <span className="hidden sm:inline">{t.label}</span>
                      <span className="sr-only sm:hidden">{t.label}</span>
                      {locked && (
                        <LockIcon
                          aria-label="Locked"
                          className="-ml-0.5 size-3 text-foreground/45"
                        />
                      )}
                      {state === "active" && (
                        <span className="sr-only">(preparing)</span>
                      )}
                      {state === "failed" && (
                        <span
                          aria-label="Needs attention"
                          className="size-1.5 bg-destructive"
                        />
                      )}
                    </TabsTrigger>
                  );
                })}
                {/* Underline: Base UI positions it with CSS variables, so it
                    only slides sideways. It stays inside the list (the
                    hairline is on the wrapper). Nothing may poke out below
                    the list (hence after:hidden on the triggers: shadcn's
                    unused line-variant underline sits 5px under each tab).
                    A list that can scroll vertically, even by a few px,
                    jumps when the browser scrolls a focused tab into view. */}
                <TabsPrimitive.Indicator
                  renderBeforeHydration
                  style={{ backgroundColor: tabAccent(tab) }}
                  className="absolute bottom-0 left-0 h-[3px] w-[calc(var(--active-tab-width)-16px)] translate-x-[calc(var(--active-tab-left)+8px)] transition-[translate,width,background-color] duration-300 ease-out motion-reduce:transition-none"
                />
              </TabsList>
              {/* Arrows for anyone who can't swipe sideways. */}
              <ScrollArrows target={tabsListRef} />
            </div>
          </div>

          {tabs.map((t) => (
            <TabsContent key={t.id} value={t.id}>
              <SectionAccentContext.Provider value={tabAccent(t.id)}>
              {tabLocked(t.id) ? (
                <LockedTabPanel tab={t.id} label={t.label} />
              ) : (
              <div>
                {t.id === "overview" && (
                  <OverviewTab report={report} data={data} onNavigate={goTo} />
                )}

                {t.id === "amenities" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.amenities}
                      skeleton={<AmenitiesSkeleton />}
                      data={data.amenities}
                      labels={{
                        pending: "Finding nearby amenities…",
                        failed: "We couldn't load nearby amenities",
                        empty:
                          "Nearby amenities will appear once the address is resolved.",
                      }}
                    >
                      {(amenities) => (
                        <AmenitiesTab
                          reportId={report.id}
                          amenities={amenities}
                          home={{
                            lat: report.property!.latitude!,
                            lng: report.property!.longitude!,
                          }}
                          filter={amenityFilter}
                          onFilterChange={setAmenityFilter}
                        />
                      )}
                    </SectionGate>
                  </>
                )}

                {t.id === "schools" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.schools}
                      skeleton={<SchoolsSkeleton />}
                      data={data.schools}
                      labels={{
                        pending: "Finding nearby schools…",
                        failed: "We couldn't load nearby schools",
                        empty:
                          "Nearby schools will appear once the address is resolved.",
                        missing: "school results",
                      }}
                    >
                      {(schools) => (
                        <SchoolsTab
                          reportId={report.id}
                          schools={schools}
                          home={{
                            lat: report.property!.latitude!,
                            lng: report.property!.longitude!,
                          }}
                          city={report.property?.city}
                          province={report.property?.province}
                        />
                      )}
                    </SectionGate>
                  </>
                )}

                {t.id === "safety" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.safety}
                      skeleton={<SafetySkeleton />}
                      data={data.safety}
                      labels={{
                        pending:
                          "Checking crime, flood, noise and air quality…",
                        failed: "We couldn't load safety and environment data",
                        empty:
                          "Safety data will appear once the address is resolved.",
                        missing: "safety and environment checks",
                      }}
                    >
                      {(safety) => <SafetyTab safety={safety} />}
                    </SectionGate>
                  </>
                )}

                {t.id === "neighbourhood" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.demographics}
                      skeleton={<NeighbourhoodSkeleton />}
                      data={data.demographics}
                      labels={{
                        pending: "Reading the census profile…",
                        failed: "We couldn't load census data",
                        empty:
                          "Census figures will appear once the address is resolved.",
                        missing: "census figures",
                      }}
                    >
                      {(demographics) => (
                        <NeighbourhoodTab
                          data={demographics}
                          rentCard={
                            <>
                            <RentCard
                              report={report}
                              listing={data.listing}
                              demographics={demographics}
                              saved={
                                readOnly
                                  ? null
                                  : getSection(
                                      report,
                                      SECTION_KEYS.calculators,
                                      savedCalculatorsSchema,
                                    )
                              }
                              accent={SECTION_ACCENT.neighbourhood}
                              onOpenRental={() => openCalculator("rental")}
                              className="lg:col-span-12"
                            />
                            {/* New-home prices and starts for the metro. */}
                            <NewHomesCard
                              place={demographics.place}
                              province={report.property?.province}
                              accent={SECTION_ACCENT.neighbourhood}
                              className="lg:col-span-12"
                            />
                            </>
                          }
                        />
                      )}
                    </SectionGate>
                  </>
                )}

                {t.id === "commute" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.commute}
                      skeleton={<CommuteSkeleton />}
                      data={data.commute}
                      labels={{
                        pending: "Calculating commute times…",
                        failed: "We couldn't calculate commute times",
                        empty:
                          "Commute times will appear once the address is resolved.",
                      }}
                    >
                      {(commute) => (
                        <CommuteTab
                          reportId={report.id}
                          commute={commute}
                          home={{
                            lat: report.property!.latitude!,
                            lng: report.property!.longitude!,
                          }}
                          stopFilter={stopFilter}
                          onStopFilterChange={setStopFilter}
                        />
                      )}
                    </SectionGate>
                  </>
                )}

                {t.id === "upside" && (
                  <>
                    <SectionGate
                      report={report}
                      kind={JOB_KINDS.upside}
                      skeleton={<UpsideSkeleton />}
                      data={data.upside}
                      labels={{
                        pending: "Checking projects and development nearby…",
                        failed: "We couldn't load nearby projects",
                        empty:
                          "Nearby projects will appear once the address is resolved.",
                        missing: "nearby projects and development",
                      }}
                    >
                      {(upside) => (
                        <UpsideTab
                          upside={upside}
                          home={{
                            lat: report.property!.latitude!,
                            lng: report.property!.longitude!,
                          }}
                        />
                      )}
                    </SectionGate>
                  </>
                )}

                {t.id === "calculators" && (
                  <CalculatorsTab
                    // Shared link: the agent's figures to explore, not saved.
                    reportId={readOnly ? undefined : report.id}
                    listPrice={data.listing?.listPrice ?? null}
                    city={report.property?.city ?? null}
                    province={report.property?.province ?? null}
                    propertyType={data.listing?.propertyType ?? null}
                    focus={calcFocus}
                    rent={startingRent(rentArgs)}
                    areaRent={areaRentFor(rentArgs)}
                    squareFeet={data.listing?.squareFeet ?? null}
                    condoFee={data.listing?.condoFee ?? null}
                    condoFeeIncludes={data.listing?.condoFeeIncludes ?? null}
                    sellerTools={!sellerTabHidden("marketing")}
                    address={[street, place].filter(Boolean).join(", ")}
                    saved={
                      readOnly
                        ? null
                        : getSection(
                            report,
                            SECTION_KEYS.calculators,
                            savedCalculatorsSchema,
                          )
                    }
                  />
                )}

                {t.id === "marketing" && (
                  <MarketingPanel
                    report={report}
                    data={data}
                    regenerating={regenerating}
                    onGenerate={regenerate}
                  />
                )}

                {t.id === "video" && <VideoTab report={report} data={data} />}

                {t.id === "leads" && <LeadsTab reportId={report.id} />}

                {t.id === "playbook" && (
                  <PlaybookPanel
                    report={report}
                    data={data}
                    regenerating={regenerating}
                    onGenerate={regenerate}
                  />
                )}
              </div>
              )}
              </SectionAccentContext.Provider>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <p className="pb-6 text-xs leading-relaxed text-foreground/50">
        Data from Google Maps, Statistics Canada, Ontario Ministry of Education,
        Ontario Builds, Alberta Major Projects, the BC Major Projects Inventory,
        Infrastructure Canada, the Ontario Road and Railway Networks, Transport
        Canada, the North American Rail Network, municipal open data, Toronto
        Police Service, conservation authorities and provincial flood maps. AI copy may contain errors: review before
        sharing. Full sources are listed in the PDF.
      </p>
    </div>
  );
}

/**
 * Hover card for a header shortcut: the nearest place, how far it is in the
 * selected mode, and how many more are within reach.
 */
function ShortcutTip({
  icon: Icon,
  color,
  label,
  place,
  time,
  count,
  reach,
  rating,
  action,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  place: { name: string; distanceMeters: number };
  /** "~5 min walk" */
  time: string;
  count: number;
  /** "15 min walk" */
  reach: string;
  rating?: number | null;
  action: string;
}) {
  return (
    <div className="w-60 space-y-1.5 px-3 py-2.5 text-left">
      <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-background/60 uppercase">
        <Icon aria-hidden className="size-3.5" style={{ color }} />
        {label}
        <span className="ml-auto font-normal tracking-normal normal-case tabular-nums">
          {count} within {reach}
        </span>
      </p>
      <p className="text-sm leading-snug font-semibold text-pretty">
        {place.name}
      </p>
      <p className="flex items-center gap-1.5 text-xs text-background/75 tabular-nums">
        {time}
        <span aria-hidden>·</span>
        {formatDistance(place.distanceMeters)}
        {rating != null && (
          <>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-0.5">
              {rating.toFixed(1)}
              <StarIcon
                aria-hidden
                className="size-3 fill-amber-400 text-amber-400"
              />
            </span>
          </>
        )}
      </p>
      <p className="text-[11px] text-background/50">{action}</p>
    </div>
  );
}
