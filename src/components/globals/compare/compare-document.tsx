"use client";

import { useSuspenseQueries, useSuspenseQuery } from "@tanstack/react-query";
import { ScrollArrows } from "@/components/globals/scroll-arrows";
import { useMutation } from "@tanstack/react-query";
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  CalendarIcon,
  GitCompareArrowsIcon,
  LoaderCircleIcon,
  PlusIcon,
  TimerIcon,
  XIcon,
} from "lucide-react";
import { useTabSwitchScroll } from "@/hooks/use-tab-switch-scroll";
import { cn } from "cn";
import { notFound, useSearchParams } from "next/navigation";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/** Horizontal gap between the heading blocks and "vs" (gap-x-3). */
const HEADING_GAP_PX = 12;

/**
 * Whether the A block, "vs" and the B block fit on one line of `row`
 * (two homes; with more they sit in a grid).
 * The blocks are content-width in both layouts, so their widths don't
 * change with the answer (no flip-flopping); re-checked when the row or a
 * block resizes (window, sidebar, edited details). Starts false: stacked
 * never looks broken, so it's the safe first paint.
 */
function useFitsOneLine(row: RefObject<HTMLElement | null>, count: number) {
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const blocks = [...el.querySelectorAll<HTMLElement>("[data-heading-block]")];
    const vs = el.querySelector<HTMLElement>("[data-heading-vs]");
    const check = () => {
      const needed =
        blocks.reduce((w, b) => w + b.scrollWidth, 0) +
        (vs ? vs.scrollWidth + 2 * HEADING_GAP_PX : 0);
      setFits(needed <= el.clientWidth);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    for (const b of blocks) observer.observe(b);
    return () => observer.disconnect();
  }, [row, count]);
  return fits;
}
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTravelMode } from "@/components/globals/travel-mode";
import { JOB_KINDS, type JobKind, SECTION_KEYS } from "@/lib/report-sections";
import { savedCalculatorsSchema } from "@/lib/finance/scenario";
import { PaymentEstimate } from "@/components/globals/report/payment-estimate";
import { getSection } from "@/components/globals/report/section-data";
import {
  EditHomeDetailsButton,
  HomeFactsLine,
} from "@/components/globals/report/home-facts";
import { StickyNote } from "@/components/globals/report/sticky-note";
import { ReportDashboard } from "@/components/globals/report/report-dashboard";
import {
  formatDuration,
  formatNumericDate,
  reportMapsUrl,
  type ReportData,
} from "@/components/globals/report/report-format";
import { getJob, isJobActive } from "@/components/globals/report/report-hooks";
import { trackComparisonBuild } from "@/components/globals/report/build-toasts";
import { useSellerTabHidden } from "@/components/globals/report/seller-tools";
import {
  parseTab,
  COMPARE_TABS,
  type TabId,
} from "@/components/globals/report/report-tabs";
import { useTRPC } from "@/trpc/client";
import { CompareAmenities } from "./compare-amenities";
import { CompareCalculators } from "./compare-calculators";
import { CompareCommute } from "./compare-commute";
import { CompareCopy } from "./compare-copy";
import { CompareNeighbourhood } from "./compare-neighbourhood";
import { CompareOverview, compareLeader } from "./compare-overview";
import { CompareSafety } from "./compare-safety";
import { CompareSchools } from "./compare-schools";
import {
  ComparePicker,
  type PickerTarget,
  useComparisonChanged,
} from "./compare-picker";
import {
  type CompareProperty,
  CrownedChip,
  MAX_HOMES,
  SIDE,
  SideChip,
  type Side,
  sideAt,
  streetsLine,
  toProperty,
} from "./compare-shared";
import { CompareUpside } from "./compare-upside";
import { notify } from "@/lib/notify";
import { TRPCClientError } from "@trpc/client";

/** Height of the sticky dashboard header the tab bar sits under. */
const STICKY_OFFSET = 56;

/**
 * The ticked properties from `?view=` (their letters, "ac"); none, or any
 * letter that isn't here, shows them all.
 */
function parseView(value: string | null, sides: readonly Side[]): Side[] {
  const letters = [...new Set((value ?? "").split(""))];
  const valid =
    letters.length > 0 && letters.every((l) => sides.includes(l as Side));
  return valid ? sides.filter((s) => letters.includes(s)) : [...sides];
}

/** Polls a report while any of its steps is still running. */
const poll = {
  refetchInterval: (query: { state: { data?: ReportData | null } }) =>
    query.state.data?.jobs.some((j) => isJobActive(j)) ? 2500 : false,
};

/**
 * Just the reports. Module-level, so the combined array keeps its identity
 * until a report changes (the tabs' maps and pins memoize on it).
 */
const reportsOnly = (results: { data: ReportData | null }[]) =>
  results.map((r) => r.data);

export function CompareDocument({ comparisonId }: { comparisonId: string }) {
  const trpc = useTRPC();
  // Suspends until the server prefetch arrives; errors go to QueryBoundary.
  const { data: comparison } = useSuspenseQuery(
    trpc.comparison.byId.queryOptions({ id: comparisonId }),
  );
  if (!comparison) notFound();
  const reports = useSuspenseQueries({
    queries: comparison.reportIds.map((id) =>
      trpc.report.byId.queryOptions({ id }, poll),
    ),
    combine: reportsOnly,
  });
  if (reports.some((r) => !r)) notFound();

  // Progress shows as one toast for every report (build-toasts).
  const working = reports.some((r) => r!.jobs.some((j) => isJobActive(j)));
  const idsKey = comparison.reportIds.join(",");
  useEffect(() => {
    if (working) trackComparisonBuild(comparisonId, idsKey.split(","));
  }, [working, comparisonId, idsKey]);

  const travel = useTravelMode();
  const props = useMemo(
    () => reports.map((r, i) => toProperty(sideAt(i), r!, travel.mode)),
    [reports, travel.mode],
  );
  const sides = props.map((p) => p.side);
  const leader = compareLeader(props, travel.mode);

  const searchParams = useSearchParams();
  // Which properties are ticked: two or more compare them; one shows its
  // own report.
  const shown = parseView(searchParams.get("view"), sides);
  // Native history API, like the report tabs: no server round trip.
  const setView = (next: readonly Side[], tab?: TabId) => {
    const url = new URL(window.location.href);
    if (next.length === 0 || next.length >= props.length) {
      url.searchParams.delete("view");
    } else url.searchParams.set("view", next.join(""));
    if (tab) {
      if (tab === "overview") url.searchParams.delete("tab");
      else url.searchParams.set("tab", tab);
    }
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const toggle = (side: Side, checked: boolean) => {
    const next = checked
      ? sides.filter((s) => s === side || shown.includes(s))
      : shown.filter((s) => s !== side);
    if (next.length === 0) return; // one always stays ticked
    setView(next);
  };
  const shownProps = props.filter((p) => shown.includes(p.side));
  const single = shownProps.length === 1 ? shownProps[0] : null;

  const headingRow = useRef<HTMLDivElement>(null);
  const sideBySide = useFitsOneLine(headingRow, props.length);
  const many = props.length > 2;

  // Adding, swapping and removing homes. The letters move, so the view
  // goes back to all of them afterwards.
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [removing, setRemoving] = useState<CompareProperty | null>(null);
  const changed = useComparisonChanged(comparisonId);
  const showAll = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("view");
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url);
  };
  // The start form opened a comparison they already have (same homes):
  // say so once, then drop the flag so a refresh doesn't repeat it.
  const toldExisting = useRef(false);
  useEffect(() => {
    if (toldExisting.current || searchParams.get("existing") !== "1") return;
    toldExisting.current = true;
    notify.info("You already compare these homes", {
      description: "We opened that comparison instead of making a copy.",
    });
    const url = new URL(window.location.href);
    url.searchParams.delete("existing");
    window.history.replaceState(null, "", url);
  }, [searchParams]);
  // "Add property" in the sidebar menu lands here with ?add=1.
  const addRequested =
    searchParams.get("add") === "1" && props.length < MAX_HOMES;
  const pickerTarget: PickerTarget | null =
    picker ?? (addRequested ? { kind: "add" } : null);
  const closePicker = () => {
    if (searchParams.has("add")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("add");
      window.history.replaceState(null, "", url);
    }
    setPicker(null);
  };
  const remove = useMutation(
    trpc.comparison.removeProperty.mutationOptions({
      onSuccess: async ({ reportIds }) => {
        await changed(reportIds);
        showAll();
        setRemoving(null);
      },
      onError: (error) =>
        notify.error("Couldn't remove that property", {
          description:
            error instanceof TRPCClientError ? error.message : undefined,
        }),
    }),
  );

  return (
    <div className="mx-auto w-full max-w-[90rem] space-y-4">
      <header className="space-y-4">
        <div className="min-w-0 space-y-1.5">
          {/* Name and date (as on the report page); adding a home on the
              right while there's room for one. */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5 text-xs font-medium text-foreground/55">
              <p className="flex min-w-0 items-center gap-1.5">
                <GitCompareArrowsIcon aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{comparison.name ?? "Comparison"}</span>
              </p>
              <p className="flex items-center gap-1.5 tabular-nums">
                <CalendarIcon aria-hidden className="size-3.5 shrink-0" />
                {formatNumericDate(comparison.createdAt)}
              </p>
            </div>
            {props.length < MAX_HOMES && (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 bg-card"
                onClick={() => setPicker({ kind: "add" })}
              >
                <PlusIcon data-icon="inline-start" />
                Add property
                <span className="text-foreground/50 tabular-nums">
                  {props.length}/{MAX_HOMES}
                </span>
              </Button>
            )}
          </div>
          {/* Each property is a block: chip + street + its checkbox and
              tools, the place under the street, then its home details.
              Ticked properties are shown: two or more compare them, one is
              that property's full report. */}
          <h1 className="sr-only">{streetsLine(props)}</h1>
          {/* Two homes: side by side (B at the right edge) only when both
              blocks fit on one line, else B stacks under A. Three or more:
              a grid of blocks, no "vs". */}
          <div
            ref={headingRow}
            className={cn(
              many
                ? "grid gap-x-8 gap-y-4 pt-1 md:grid-cols-2 2xl:grid-cols-3"
                : "flex flex-col items-start gap-y-2",
              !many &&
                sideBySide &&
                "md:flex-row md:justify-between md:gap-x-3 md:gap-y-3",
            )}
          >
            {props.map((p, i) => {
              const side = p.side;
              const checked = shown.includes(side);
              // At least one stays ticked: the last one can't be unticked.
              const last = checked && shown.length === 1;
              // B at the right edge, two homes side by side.
              const end = !many && i === 1 && sideBySide;
              return (
                <div key={side} className="contents">
                  {!many && i > 0 && (
                    <span
                      aria-hidden
                      data-heading-vs
                      className={cn(
                        "flex h-8 items-center self-center text-base font-medium text-foreground/40 sm:h-9 sm:text-lg md:self-auto",
                        // Stacked on desktop: under A's street, not centred.
                        !sideBySide && "md:pl-8",
                      )}
                    >
                      vs
                    </span>
                  )}
                  <div
                    data-heading-block
                    className={cn(
                      "flex max-w-full min-w-0 flex-col gap-1",
                      end && "md:items-end",
                    )}
                  >
                    <span className="flex max-w-full min-w-0 items-center gap-2">
                      <CrownedChip
                        side={side}
                        crowned={leader === side}
                        label="Leads overall"
                        className="size-6 text-sm"
                      />
                      <span className="flex min-w-0 items-center gap-2.5">
                        {/* Opens the address in Google Maps. */}
                        <a
                          href={reportMapsUrl(p.report)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in Google Maps"
                          aria-label={`${p.street} in Google Maps`}
                          className={cn(
                            "truncate font-semibold tracking-tight decoration-foreground/30 underline-offset-4 transition-opacity hover:underline focus-visible:underline focus-visible:outline-none",
                            many ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
                            !checked && "opacity-40",
                          )}
                        >
                          {p.street}
                        </a>
                        <Checkbox
                          checked={checked}
                          disabled={last}
                          onCheckedChange={(next) => toggle(side, next)}
                          aria-label={`Show ${p.street}`}
                          title={
                            last
                              ? "Tick another property to compare again"
                              : undefined
                          }
                          style={
                            {
                              "--side": SIDE[side].color,
                              "--side-on": SIDE[side].onColor,
                            } as React.CSSProperties
                          }
                          className={cn(
                            "data-checked:border-(--side) data-checked:bg-(--side) data-checked:text-(--side-on) disabled:opacity-100 [&_svg]:size-4! dark:data-checked:bg-(--side)",
                            many ? "size-6" : "size-6 sm:size-7",
                          )}
                        />
                        <StickyNote report={p.report} street={p.street} />
                        <EditHomeDetailsButton
                          report={p.report}
                          listing={p.data.listing}
                          onSaved={() => {}}
                        />
                        <span className="flex items-center">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Replace ${p.street}`}
                                  onClick={() =>
                                    setPicker({
                                      kind: "replace",
                                      index: i,
                                      property: p,
                                    })
                                  }
                                  className="text-foreground/55 hover:text-foreground"
                                />
                              }
                            >
                              <ArrowLeftRightIcon />
                            </TooltipTrigger>
                            <TooltipContent>Swap for another home</TooltipContent>
                          </Tooltip>
                          {many && (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Remove ${p.street} from the comparison`}
                                    onClick={() => setRemoving(p)}
                                    className="text-foreground/55 hover:text-foreground"
                                  />
                                }
                              >
                                <XIcon />
                              </TooltipTrigger>
                              <TooltipContent>Remove from comparison</TooltipContent>
                            </Tooltip>
                          )}
                        </span>
                      </span>
                    </span>
                    {/* Under the street: past the badge (1.5rem + gap). */}
                    <span
                      className={cn(
                        "max-w-full truncate pl-8 text-sm text-foreground/60",
                        end && "md:pl-0 md:text-right",
                      )}
                    >
                      {p.place}
                      {p.report.buildSeconds != null && (
                        <span title="How long this analysis took to build">
                          {" · "}
                          <TimerIcon
                            aria-hidden
                            className="inline size-3.5 -translate-y-px"
                          />{" "}
                          <span className="sr-only">Built in </span>
                          <span className="tabular-nums">
                            {formatDuration(p.report.buildSeconds)}
                          </span>
                        </span>
                      )}
                    </span>
                    {/* The property's details (type, price, beds…); the pen
                        or plus after the note edits or adds them. */}
                    <HomeFactsLine
                      report={p.report}
                      listing={p.data.listing}
                      afterPrice={
                        <PaymentEstimate
                          report={p.report}
                          listing={p.data.listing}
                          saved={getSection(
                            p.report,
                            SECTION_KEYS.calculators,
                            savedCalculatorsSchema,
                          )}
                        />
                      }
                      className={cn(
                        "mt-0 pl-8",
                        end && "md:justify-end md:pl-0",
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* An address that couldn't be placed: say so once, up front, rather
          than leaving its column empty in every tab. */}
      {!single &&
        shownProps.map((p) => {
          const identity = getJob(p.report, JOB_KINDS.identity);
          if (identity?.status !== "failed" || p.home) return null;
          return (
            <Alert key={p.side} className="border-destructive/30 px-4 py-3">
              <AlertCircleIcon className="text-destructive" />
              <AlertTitle className="flex items-center gap-2">
                <SideChip side={p.side} />
                We couldn&apos;t locate {p.street}
              </AlertTitle>
              <AlertDescription>
                {identity.error ??
                  "Check the street number and town, or drop a pin on the map."}{" "}
                Its column stays empty until it&apos;s fixed; swap it for the
                corrected address.
              </AlertDescription>
              <AlertAction className="top-1/2 right-3 -translate-y-1/2">
                <Button
                  size="sm"
                  onClick={() =>
                    setPicker({
                      kind: "replace",
                      index: props.indexOf(p),
                      property: p,
                    })
                  }
                >
                  Swap address
                </Button>
              </AlertAction>
            </Alert>
          );
        })}

      {single ? (
        // Keyed: switching property starts that report fresh. Embedded: the
        // header above already shows its address and details.
        <ReportDashboard key={single.side} report={single.report} embedded />
      ) : (
        <CompareDashboard
          props={shownProps}
          onOpen={(side, tab) => setView([side], tab)}
        />
      )}

      <ComparePicker
        comparisonId={comparisonId}
        reportIds={comparison.reportIds}
        target={pickerTarget}
        onClose={closePicker}
        onChanged={showAll}
      />

      <AlertDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setRemoving(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <XIcon />
            </AlertDialogMedia>
            <AlertDialogTitle>Remove this property?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">
                {removing?.street}
              </span>{" "}
              comes out of this comparison. Its analysis stays in your
              history, and you can add it back. The comparison chat starts
              afresh.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel>
            <Button
              disabled={!removing || remove.isPending}
              onClick={() => {
                if (!removing) return;
                remove.mutate({
                  id: comparisonId,
                  index: props.indexOf(removing),
                });
              }}
            >
              {remove.isPending && <Spinner data-icon="inline-start" />}
              Remove
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CompareDashboard({
  props,
  onOpen,
}: {
  props: readonly CompareProperty[];
  /** Opens one property's own report on a tab. */
  onOpen: (side: Side, tab: TabId) => void;
}) {
  const searchParams = useSearchParams();
  const requested = parseTab(searchParams.get("tab"));
  // Basic and Starter: Marketing, Playbook and Video are Pro, and hidden.
  const sellerTabHidden = useSellerTabHidden();
  const tabs = COMPARE_TABS.filter((t) => !sellerTabHidden(t.id));
  // Leads belong to a single report: not a comparison tab.
  const tab = tabs.some((t) => t.id === requested) ? requested : "overview";
  const tabsTopRef = useRef<HTMLDivElement>(null);
  const tabsListRef = useRef<HTMLDivElement>(null);
  const scrollOnSwitch = useTabSwitchScroll(tabsTopRef, tab, STICKY_OFFSET);

  const goTo = (next: TabId) => {
    if (!tabs.some((t) => t.id === next)) return;
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
    // Only scroll if the reader is already past the tab bar (once the new
    // tab is drawn).
    scrollOnSwitch();
  };


  const tabState = (tabKinds: readonly JobKind[]) => {
    const jobs = props.flatMap((p) =>
      tabKinds.map((k) => getJob(p.report, k)),
    );
    if (jobs.some((j) => isJobActive(j))) return "active";
    if (jobs.some((j) => j?.status === "failed")) return "failed";
    return null;
  };

  return (
    <>
      <div ref={tabsTopRef}>
        <Tabs
          value={tab}
          onValueChange={(value) => goTo(value as TabId)}
          className="gap-4"
        >
          {/* Sticky like a report's tab bar: every section one click away. */}
          <div className="sticky top-14 z-[15] -mx-4 bg-background sm:-mx-8">
            <div className="relative border-b bg-muted/50 px-4 pt-1 sm:px-8">
              <TabsList ref={tabsListRef} className="relative h-auto w-full scroll-fade-x no-scrollbar justify-start gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain bg-transparent p-0 group-data-horizontal/tabs:h-auto">
                {tabs.map((t) => {
                  const state = tabState(t.kinds);
                  return (
                    <TabsTrigger
                      key={t.id}
                      value={t.id}
                      className="relative h-11 flex-none gap-2 border-0 px-3 text-foreground/60 transition-colors after:hidden hover:bg-transparent hover:text-foreground data-active:bg-transparent data-active:text-foreground data-active:shadow-none group-data-[variant=default]/tabs-list:data-active:shadow-none"
                    >
                      <t.icon aria-hidden />
                      <span className="hidden sm:inline">{t.label}</span>
                      <span className="sr-only sm:hidden">{t.label}</span>
                      {state === "active" && (
                        <LoaderCircleIcon
                          aria-label="Preparing"
                          className="size-3.5 animate-spin"
                        />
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
                <TabsPrimitive.Indicator
                  renderBeforeHydration
                  className="absolute bottom-0 left-0 h-[3px] w-[calc(var(--active-tab-width)-16px)] translate-x-[calc(var(--active-tab-left)+8px)] bg-primary transition-[translate,width] duration-300 ease-out motion-reduce:transition-none"
                />
              </TabsList>
              {/* Arrows for anyone who can't swipe sideways. */}
              <ScrollArrows target={tabsListRef} />
            </div>
          </div>

          {tabs.map((t) => (
            <TabsContent key={t.id} value={t.id}>
              <div>
                {t.id === "overview" && (
                  <CompareOverview props={props} onNavigate={goTo} />
                )}
                {t.id === "amenities" && <CompareAmenities props={props} />}
                {t.id === "commute" && <CompareCommute props={props} />}
                {t.id === "schools" && <CompareSchools props={props} />}
                {t.id === "safety" && <CompareSafety props={props} />}
                {t.id === "neighbourhood" && (
                  <CompareNeighbourhood props={props} />
                )}
                {t.id === "upside" && <CompareUpside props={props} />}
                {t.id === "calculators" && (
                  <CompareCalculators
                    props={props}
                    onOpen={(side) => onOpen(side, "calculators")}
                  />
                )}
                {t.id === "marketing" && (
                  <CompareCopy props={props} kind="marketing" />
                )}
                {t.id === "playbook" && (
                  <CompareCopy props={props} kind="playbook" />
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <p className="pb-6 text-xs leading-relaxed text-foreground/50">
        Data from Google Maps, Statistics Canada, Ontario Ministry of Education,
        Ontario Builds, Alberta Major Projects, the BC Major Projects Inventory, Infrastructure Canada, the Ontario Road and Railway Networks, Transport Canada, the North American Rail Network, municipal open
        data, Toronto Police Service, conservation authorities and provincial flood maps. AI copy may contain errors:
        review before sharing. Each property&apos;s PDF lists the full sources.
      </p>
    </>
  );
}
