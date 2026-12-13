"use client";

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  CalculatorIcon,
  CircleCheckIcon,
  ChartSplineIcon,
  ChevronDownIcon,
  FileTextIcon,
  GitCompareArrowsIcon,
  type LucideIcon,
  MoreVerticalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  type Transition,
  type Variants,
} from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MAX_HOMES } from "@/components/globals/compare/compare-shared";
import {
  createContext,
  Suspense,
  use,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Logo } from "@/components/globals/homepage/logo";
import { type SegmentOption, SegmentedChoice } from "@/components/globals/option-tiles";
import { startNavigationProgress } from "@/components/globals/top-progress";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { errorText, notify } from "@/lib/notify";
import { useTRPC } from "@/trpc/client";
import {
  DeleteReportDialog,
  type ReportToDelete,
} from "./delete-report-dialog";
import {
  RenameReportDialog,
  type ReportToRename,
} from "./rename-report-dialog";
import { SidebarUsage, UsageDialogsProvider } from "./sidebar-usage";
import { SidebarUser } from "./sidebar-user";

// Motion versions of the shadcn pieces (React 19 passes `ref` through props).
const MotionSidebarGroup = motion.create(SidebarGroup);
const MotionSidebarMenuItem = motion.create(SidebarMenuItem);

/** No overshoot: this is a work tool. */
const layoutTransition: Transition = {
  type: "spring",
  bounce: 0,
  visualDuration: 0.3,
};

/**
 * Rows fade in (staggered on first load) and fade out when deleted or
 * filtered away; the rest glide into the gap. No sliding.
 */
const rowVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (index: number) => ({
    opacity: 1,
    transition: {
      duration: 0.25,
      ease: "easeOut",
      delay: Math.min(index, 10) * 0.03,
    },
  }),
  exit: { opacity: 0, transition: { duration: 0.18, ease: "easeIn" } },
};

// Fixed widths: random ones break prerendering (cacheComponents).
const SKELETON_WIDTHS = ["78%", "62%", "85%", "70%", "56%", "74%"];

type HistoryItem = {
  id: string;
  name: string | null;
  inputAddress: string;
  createdAt?: Date | string;
  pinnedAt?: Date | string | null;
  /** "Your take": toured, and 1–5 stars. */
  touredAt?: Date | string | null;
  rating?: number | null;
  property: {
    formattedAddress: string | null;
    city: string | null;
    /** The home's location. */
    latitude?: number | null;
    longitude?: number | null;
    updatedAt?: Date | string;
  } | null;
};

const hasTake = (item: HistoryItem) => Boolean(item.touredAt) || item.rating != null;

/** After the place: a check once toured, and the stars as "★ 4". */
function TakeMarks({ item }: { item: HistoryItem }) {
  if (!hasTake(item)) return null;
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1.5">
      {item.touredAt && (
        <CircleCheckIcon aria-label="Toured" className="size-3 text-emerald-600" />
      )}
      {item.rating != null && (
        <span className="flex items-center gap-0.5 tabular-nums" aria-label={`${item.rating} out of 5 stars`}>
          <StarIcon aria-hidden className="size-3 fill-amber-400 text-amber-400" />
          {item.rating}
        </span>
      )}
    </span>
  );
}

/** A comparison in the history: its reports (two to five), in order. */
type ComparisonItem = {
  id: string;
  name: string | null;
  createdAt: Date | string;
  pinnedAt: Date | string | null;
  reports: HistoryItem[];
};

/** A history row: a report, or a comparison of several. */
type Entry =
  | {
      kind: "report";
      id: string;
      createdAt: Date | string;
      pinnedAt: Date | string | null;
      report: HistoryItem;
    }
  | {
      kind: "comparison";
      id: string;
      createdAt: Date | string;
      pinnedAt: Date | string | null;
      comparison: ComparisonItem;
    };

/**
 * A comparison's row: "12 Main St vs 4 Oak Ave" / "Toronto", or with a
 * custom name, the name over "12 Main St vs 4 Oak Ave". Three or more read
 * "12 Main St vs 4 Oak Ave +1".
 */
function describeComparison(item: ComparisonItem) {
  const homes = item.reports.map(describe);
  const titles = homes.map((h) => h.title);
  const pair =
    titles.length > 2
      ? `${titles.slice(0, 2).join(" vs ")} +${titles.length - 2}`
      : titles.join(" vs ");
  const full = homes.map((h) => h.full).join(" vs ");
  const places = [...new Set(homes.map((h) => h.subtitle).filter(Boolean))].join(
    " · ",
  );
  return item.name
    ? { full, title: item.name, subtitle: pair }
    : { full, title: pair, subtitle: places };
}

const describeEntry = (entry: Entry) =>
  entry.kind === "report"
    ? describe(entry.report)
    : describeComparison(entry.comparison);

/**
 * Title and subtitle for a history row. Without a custom name:
 * "12 Main St" / "Toronto". With one: "Smith listing" / "12 Main St · Toronto".
 */
function describe(item: HistoryItem) {
  const full = item.property?.formattedAddress ?? item.inputAddress;
  const [street, ...rest] = full.split(",").map((s) => s.trim());
  const place =
    item.property?.city ??
    rest
      .filter((s) => s !== "Canada")
      .slice(0, 1)
      .join(", ");
  return item.name
    ? {
        full,
        title: item.name,
        subtitle: [street, place].filter(Boolean).join(" · "),
      }
    : { full, title: street, subtitle: place };
}

/** A report's icon, in a small square (comparisons: the compare icon). */
function EntryIcon({ icon: Icon }: { icon: typeof FileTextIcon }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center bg-sidebar-accent">
      <Icon aria-hidden className="text-foreground/50" />
    </span>
  );
}

const time = (d: Date | string | null | undefined) =>
  d ? new Date(d).getTime() : 0;

/**
 * Pinned (newest pin first), then everything else, newest first, in one
 * section (`label`: "Analyses" or "Comparisons").
 */
function groupEntries(items: Entry[], label: string) {
  const pinned = items
    .filter((e) => e.pinnedAt)
    .sort((x, y) => time(y.pinnedAt) - time(x.pinnedAt));
  const groups = [
    { label: "Pinned", items: pinned },
    { label, items: items.filter((e) => !e.pinnedAt) },
  ];
  return groups.filter((g) => g.items.length > 0);
}

/*
 * Which history sections (Pinned, Analyses, Comparisons) the agent has collapsed,
 * remembered in this browser by label.
 */
const COLLAPSED_KEY = "areaview:sidebar-collapsed-groups";
const collapsedListeners = new Set<() => void>();
const subscribeCollapsed = (cb: () => void) => {
  collapsedListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    collapsedListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};

function useCollapsedGroups() {
  // The raw string is the snapshot (stable between reads); the server and
  // hydration render everything open.
  const raw = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => "[]");
  let collapsed: string[] = [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) collapsed = parsed.filter((x) => typeof x === "string");
  } catch {}
  const setOpen = (label: string, open: boolean) => {
    const next = open
      ? collapsed.filter((l) => l !== label)
      : [...new Set([...collapsed, label])];
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
    } catch {}
    collapsedListeners.forEach((l) => l());
  };
  return { isOpen: (label: string) => !collapsed.includes(label), setOpen };
}

/** A section's rows sliding open and closed (its height eases). */
const GROUP_PANEL =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none";

/**
 * The history's two lists: every property analysis (those made for a
 * comparison too), or the comparisons.
 */
type HistoryView = "single" | "compare";

const HISTORY_VIEWS = [
  { id: "single", label: "Single", icon: FileTextIcon },
  { id: "compare", label: "Compare", icon: GitCompareArrowsIcon },
] as const satisfies readonly SegmentOption<HistoryView>[];

/*
 * Which list (Single or Compare) the agent last chose, remembered in this
 * browser. Null until they've picked one.
 */
const VIEW_KEY = "areaview:sidebar-history-view";
const viewListeners = new Set<() => void>();
const subscribeView = (cb: () => void) => {
  viewListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    viewListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readView = (): HistoryView | null => {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v === "single" || v === "compare" ? v : null;
  } catch {
    return null;
  }
};

function useHistoryView() {
  // The server and hydration render Single; the saved choice follows.
  const saved = useSyncExternalStore(subscribeView, readView, () => null);
  const setView = (next: HistoryView) => {
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {}
    viewListeners.forEach((l) => l());
  };
  return { view: saved ?? "single", setView };
}

/** Search text, list shown and mobile-close handler, shared with the history slot. */
const HistoryContext = createContext<{
  search: string;
  view: HistoryView;
  setView: (view: HistoryView) => void;
  onNavigate: () => void;
}>({ search: "", view: "single", setView: () => {}, onNavigate: () => {} });

export function HistorySkeleton() {
  // Same box as a loaded row: p-2 around a size-9 icon beside the title
  // (text-sm line) and the subtitle (text-xs line); groups are py-1.
  return (
    <SidebarGroup className="py-1">
      <SidebarGroupLabel>Analyses</SidebarGroupLabel>
      <SidebarMenu className="gap-2">
        {SKELETON_WIDTHS.map((width) => (
          <SidebarMenuItem key={width} className="flex items-center gap-2 p-2">
            <Skeleton className="size-9 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="flex h-5 items-center">
                <Skeleton className="h-3.5" style={{ width }} />
              </span>
              <span className="flex h-4 items-center">
                <Skeleton className="h-2.5 w-1/3" />
              </span>
            </span>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/**
 * Pins or unpins a report or comparison. The row moves to (or out of)
 * Pinned at once; if the server says no, it moves back with an error toast.
 */
function usePinToggle() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const reportKey = trpc.report.list.queryKey();
  const comparisonKey = trpc.comparison.list.queryKey();
  const report = useMutation(trpc.report.pin.mutationOptions());
  const comparison = useMutation(trpc.comparison.pin.mutationOptions());

  return (kind: Entry["kind"], id: string, pinned: boolean) => {
    const pinnedAt = pinned ? new Date() : null;
    const setPinned = <T extends { id: string; pinnedAt: Date | string | null }>(
      rows: T[] | undefined,
      value: Date | string | null,
    ) => rows?.map((r) => (r.id === id ? { ...r, pinnedAt: value } : r));
    const onError = (error: unknown) =>
      notify.error(pinned ? "Couldn't pin it" : "Couldn't unpin it", {
        description: errorText(error),
      });

    if (kind === "report") {
      const before = queryClient.getQueryData(reportKey);
      queryClient.setQueryData(reportKey, (old) => setPinned(old, pinnedAt));
      report.mutate(
        { id, pinned },
        {
          onSuccess: (res) =>
            queryClient.setQueryData(reportKey, (old) =>
              setPinned(old, res.pinnedAt),
            ),
          onError: (error) => {
            queryClient.setQueryData(reportKey, before);
            onError(error);
          },
        },
      );
    } else {
      const before = queryClient.getQueryData(comparisonKey);
      queryClient.setQueryData(comparisonKey, (old) =>
        setPinned(old, pinnedAt),
      );
      comparison.mutate(
        { id, pinned },
        {
          onSuccess: (res) =>
            queryClient.setQueryData(comparisonKey, (old) =>
              setPinned(old, res.pinnedAt),
            ),
          onError: (error) => {
            queryClient.setQueryData(comparisonKey, before);
            onError(error);
          },
        },
      );
    }
  };
}

/**
 * The agent's reports. Reads the list prefetched by the dashboard layout
 * (suspends until it streams in); loading and errors are handled by the
 * surrounding QueryBoundary.
 */
export function ReportHistory() {
  const trpc = useTRPC();
  const pathname = usePathname();
  const { search, view, setView, onNavigate } = use(HistoryContext);
  const router = useRouter();
  // Opening a comparison shows the Compare list, and a property analysis the
  // Single one, so the open item is always in the list shown. Not on first
  // load when the agent already chose a list: a refresh keeps their choice.
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    const first = lastPath.current === null;
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (first && readView()) return;
    if (pathname.startsWith("/compare/")) setView("compare");
    else if (pathname.startsWith("/reports/")) setView("single");
  }, [pathname, setView]);
  const { data } = useSuspenseQuery(trpc.report.list.queryOptions());
  const { data: comparisons } = useSuspenseQuery(
    trpc.comparison.list.queryOptions(),
  );
  const [toDelete, setToDelete] = useState<ReportToDelete | null>(null);
  const [toRename, setToRename] = useState<ReportToRename | null>(null);
  const { isMobile } = useSidebar();
  const togglePin = usePinToggle();
  const groupsOpen = useCollapsedGroups();

  const term = search.trim().toLowerCase();
  // Single: every property analysis, including those made for a
  // comparison. Compare: every comparison, of new or existing analyses.
  // How many comparisons each analysis is in (deleting it takes it out).
  const comparisonCount = new Map<string, number>();
  for (const c of comparisons) {
    for (const { id } of c.reports) {
      comparisonCount.set(id, (comparisonCount.get(id) ?? 0) + 1);
    }
  }
  const entries: Entry[] = (
    view === "single"
      ? data.map((report) => ({
          kind: "report" as const,
          id: report.id,
          createdAt: report.createdAt,
          pinnedAt: report.pinnedAt,
          report,
        }))
      : comparisons.map((comparison) => ({
          kind: "comparison" as const,
          id: comparison.id,
          createdAt: comparison.createdAt,
          pinnedAt: comparison.pinnedAt,
          comparison,
        }))
  ).sort(
    (x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime(),
  );
  const reports = entries.filter((entry) => {
    if (!term) return true;
    const { title, full } = describeEntry(entry);
    return `${title} ${full}`.toLowerCase().includes(term);
  });
  if (reports.length === 0) {
    return (
      // Fades in over the skeleton it replaces (no swap).
      <p className="animate-content-in px-5 py-3 text-sm text-foreground/60 motion-reduce:animate-none">
        {term
          ? view === "single"
            ? "No analyses match your search."
            : "No comparisons match your search."
          : view === "single"
            ? "No analyses yet. Enter an address to create your first one."
            : "No comparisons yet. Compare two properties from any analysis."}
      </p>
    );
  }

  let rowIndex = 0;
  return (
    <>
      {/* Fades in over the skeleton it replaces (no swap). */}
      <div className="flex flex-col animate-content-in motion-reduce:animate-none">
      <AnimatePresence initial={false}>
        {groupEntries(reports, view === "single" ? "Analyses" : "Comparisons").map((group) => (
          <MotionSidebarGroup
            key={group.label}
            layout="position"
            transition={layoutTransition}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="py-1"
          >
            <Collapsible
              open={groupsOpen.isOpen(group.label)}
              onOpenChange={(open) => groupsOpen.setOpen(group.label, open)}
            >
            {/* The heading opens and closes its section. */}
            <SidebarGroupLabel
              render={<CollapsibleTrigger />}
              className="w-full cursor-pointer gap-1 hover:text-sidebar-foreground"
            >
              {group.label}
              {!groupsOpen.isOpen(group.label) && (
                <span className="text-sidebar-foreground/45 tabular-nums">
                  {group.items.length}
                </span>
              )}
              <ChevronDownIcon
                aria-hidden
                className="ml-auto -rotate-90 transition-transform duration-200 [[data-panel-open]>&]:rotate-0"
              />
            </SidebarGroupLabel>
            <CollapsibleContent className={GROUP_PANEL}>
            <SidebarMenu className="relative gap-2">
              <AnimatePresence mode="popLayout">
                {group.items.map((entry) => {
                  const href =
                    entry.kind === "report"
                      ? `/reports/${entry.id}`
                      : `/compare/${entry.id}`;
                  const { full, title, subtitle } = describeEntry(entry);
                  const name =
                    entry.kind === "report"
                      ? entry.report.name
                      : entry.comparison.name;
                  return (
                    <MotionSidebarMenuItem
                      key={`${entry.kind}:${entry.id}`}
                      layout
                      custom={rowIndex++}
                      variants={rowVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      transition={{ layout: layoutTransition }}
                    >
                      <SidebarMenuButton
                        size="lg"
                        // The report and its sub-pages (e.g. /chat).
                        isActive={
                          pathname === href || pathname.startsWith(`${href}/`)
                        }
                        render={
                          <Link
                            href={href}
                            title={full}
                            onClick={onNavigate}
                            onNavigate={startNavigationProgress}
                          />
                        }
                        className="h-auto py-2"
                      >
                        <EntryIcon
                          icon={
                            entry.kind === "report"
                              ? FileTextIcon
                              : GitCompareArrowsIcon
                          }
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            {title}
                          </span>
                          {(subtitle || (entry.kind === "report" && hasTake(entry.report))) && (
                            <span className="flex items-center gap-1.5 text-xs text-foreground/55">
                              <span className="min-w-0 truncate">{subtitle}</span>
                              {entry.kind === "report" && <TakeMarks item={entry.report} />}
                            </span>
                          )}
                        </span>
                      </SidebarMenuButton>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            // Not `showOnHover`: it also shows on focus-within, so
                            // the dots stuck around after a mouse dismiss (focus
                            // returns to the trigger). :focus-visible only
                            // matches keyboard focus.
                            // Hidden until hover only where hovering exists (a
                            // mouse or trackpad): phones and tablets can't
                            // hover, so there the dots always show.
                            <SidebarMenuAction
                              aria-label={`More actions for ${title}`}
                              className="-translate-y-1/2 peer-data-[size=lg]/menu-button:top-1/2 group-hover/menu-item:opacity-100 focus-visible:opacity-100 data-popup-open:bg-sidebar-accent data-popup-open:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
                            />
                          }
                        >
                          <MoreVerticalIcon />
                        </DropdownMenuTrigger>
                        {/* Beside the row; below it on phones, where the
                            sidebar is a drawer with no room to its right. */}
                        <DropdownMenuContent
                          side={isMobile ? "bottom" : "right"}
                          align={isMobile ? "end" : "start"}
                          className="w-40"
                        >
                          <DropdownMenuItem
                            onClick={() =>
                              togglePin(entry.kind, entry.id, !entry.pinnedAt)
                            }
                          >
                            {entry.pinnedAt ? <PinOffIcon /> : <PinIcon />}
                            {entry.pinnedAt ? "Unpin" : "Pin"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setToRename({
                                id: entry.id,
                                name,
                                address: full,
                                kind: entry.kind,
                              })
                            }
                          >
                            <PencilIcon />
                            Rename
                          </DropdownMenuItem>
                          {/* An analysis: start a comparison with it as A.
                              A comparison: add a home while there's room. */}
                          {entry.kind === "report" ? (
                            <DropdownMenuItem
                              onClick={() => {
                                const params = new URLSearchParams({
                                  compareWith: entry.id,
                                  address: full,
                                });
                                onNavigate();
                                if (pathname !== "/dashboard") {
                                  startNavigationProgress();
                                }
                                router.push(`/dashboard?${params}`);
                              }}
                            >
                              <GitCompareArrowsIcon />
                              Compare
                            </DropdownMenuItem>
                          ) : (
                            entry.comparison.reports.length < MAX_HOMES && (
                              <DropdownMenuItem
                                onClick={() => {
                                  const path = `/compare/${entry.id}`;
                                  onNavigate();
                                  if (pathname !== path) {
                                    startNavigationProgress();
                                  }
                                  router.push(`${path}?add=1`);
                                }}
                              >
                                <PlusIcon />
                                Add property
                              </DropdownMenuItem>
                            )
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() =>
                              setToDelete({
                                id: entry.id,
                                label: title,
                                kind: entry.kind,
                                comparisons:
                                  entry.kind === "report"
                                    ? (comparisonCount.get(entry.id) ?? 0)
                                    : 0,
                              })
                            }
                          >
                            <Trash2Icon />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </MotionSidebarMenuItem>
                  );
                })}
              </AnimatePresence>
            </SidebarMenu>
            </CollapsibleContent>
            </Collapsible>
          </MotionSidebarGroup>
        ))}
      </AnimatePresence>
      </div>
      <RenameReportDialog report={toRename} onClose={() => setToRename(null)} />
      <DeleteReportDialog report={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}

/**
 * A page link under New report (Calculators, Analytics): icon and label
 * centred, icon only collapsed.
 */
function NavLink({
  href,
  label,
  icon: Icon,
  active = false,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  onNavigate: () => void;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={label}
        isActive={active}
        render={
          <Link
            href={href}
            onClick={onNavigate}
            onNavigate={startNavigationProgress}
          />
        }
        className="flex h-10 items-center justify-start px-4"
      >
        <Icon />
        {/* Removed when collapsed: its gap would push the icon off-centre. */}
        <span className="group-data-[collapsible=icon]:hidden">{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

const PAGE_LINKS = [
  { href: "/calculators", label: "Calculators", icon: CalculatorIcon },
  { href: "/analytics", label: "Analytics", icon: ChartSplineIcon },
] as const;

/** The page links, none highlighted (the fallback while the path loads). */
function PageLinks({
  pathname,
  onNavigate,
}: {
  pathname?: string;
  onNavigate: () => void;
}) {
  return PAGE_LINKS.map((link) => (
    <NavLink
      key={link.href}
      {...link}
      active={pathname === link.href}
      onNavigate={onNavigate}
    />
  ));
}

/** The page links, the current one highlighted; reads the path, so render it in Suspense. */
function PageLinksLive({ onNavigate }: { onNavigate: () => void }) {
  return <PageLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

/**
 * `history` is a slot rendered by the (server) dashboard layout, so the
 * report list can be prefetched on the server and streamed in.
 */
export function DashboardSidebar({ history }: { history: React.ReactNode }) {
  const { isMobile, setOpenMobile, setOpen } = useSidebar();
  const [search, setSearch] = useState("");
  const { view, setView } = useHistoryView();
  const searchRef = useRef<HTMLInputElement>(null);
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    // Collapses to an icon rail; the state persists in the `sidebar_state`
    // cookie (see PersistedSidebarProvider). The usage popups live beside
    // it, so they open over the page once the sidebar has closed.
    <UsageDialogsProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="gap-3 p-3 group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:p-2">
          <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
            <Logo
              href="/dashboard"
              onClick={closeOnMobile}
              className="px-1 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:[&>[data-slot=wordmark]]:hidden"
            />
            {/* Phones (a drawer): the same sidebar button as the header's,
              to close it. */}
            {isMobile && <SidebarTrigger aria-label="Close sidebar" />}
          </div>
          {/* Search first, above New report. Hidden when collapsed (the
            search button below stands in for it). */}
          <InputGroup className="h-9 bg-background group-data-[collapsible=icon]:hidden">
            <InputGroupInput
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search analyses"
              aria-label="Search analyses"
              className="pl-4"
            />
            <InputGroupAddon align="inline-end" className="pr-3">
              <SearchIcon aria-hidden />
            </InputGroupAddon>
          </InputGroup>
          <SidebarMenu className="gap-2">
            {/* Collapsed only: expand and jump straight into search. */}
            <SidebarMenuItem className="hidden group-data-[collapsible=icon]:block">
              <SidebarMenuButton
                tooltip="Search analyses"
                onClick={() => {
                  setOpen(true);
                  // After the expand transition starts, so the input exists.
                  setTimeout(() => searchRef.current?.focus(), 220);
                }}
              >
                <SearchIcon />
                <span>Search analyses</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="New analysis"
                render={
                  <Link
                    href="/dashboard"
                    onClick={closeOnMobile}
                    onNavigate={startNavigationProgress}
                  />
                }
                className="h-10 flex items-center justify-start bg-primary px-4 text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              >
                <PlusIcon />
                {/* Removed when collapsed: its gap would push the icon off-centre. */}
                <span className="group-data-[collapsible=icon]:hidden">
                  New analysis
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {/* Every calculator without opening a report, then the agent's
              analytics. The path is runtime data, so it streams in; until
              then the same links, just not highlighted (no layout shift).
              One boundary for both. */}
            <Suspense fallback={<PageLinks onNavigate={closeOnMobile} />}>
              <PageLinksLive onNavigate={closeOnMobile} />
            </Suspense>
          </SidebarMenu>
          {/* Which history shows below: analyses or comparisons. Hidden
            when collapsed, like the history itself. */}
          <SegmentedChoice
            options={HISTORY_VIEWS}
            value={view}
            onChange={setView}
            label="Show in history"
            size="sm"
            className="group-data-[collapsible=icon]:hidden"
          />
        </SidebarHeader>

        <SidebarContent className="pb-4 group-data-[collapsible=icon]:hidden">
          <HistoryContext value={{ search, view, setView, onNavigate: closeOnMobile }}>
            {history}
          </HistoryContext>
        </SidebarContent>

        {/* The signed-in agent: name, email, account and sign out. mt-auto
          keeps it at the bottom when collapsed (the history list is hidden
          then, so nothing else fills the space). */}
        {/* Basic's free analyses left, above the account menu. Empty (no
          padding) on paid plans. */}
        <div className="mt-auto p-2 empty:p-0 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:empty:p-0">
          <SidebarUsage />
        </div>
        <SidebarFooter className="border-t p-2">
          <SidebarUser />
        </SidebarFooter>
      </Sidebar>
    </UsageDialogsProvider>
  );
}
