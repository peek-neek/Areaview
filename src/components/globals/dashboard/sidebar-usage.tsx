"use client";

import { InfinityIcon } from "lucide-react";
import { cn } from "cn";
import { createContext, use, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { PlansDialog, useBillingStatus } from "./plans-dialog";
import { ReportGateDialog } from "./report-gate-dialog";
import { UpgradeToProButton } from "./see-plans-prompt";
import { useReveal } from "@/hooks/use-presence-open";

/*
 * Expanded vs collapsed is chosen with CSS (the sidebar's
 * data-collapsible="icon"), never in JS: the collapsed state is restored by
 * an inline script before hydration, so branching on it in render would
 * make the server HTML and the first client render differ.
 */
const EXPANDED = "group-data-[collapsible=icon]:hidden";
const COLLAPSED = "hidden group-data-[collapsible=icon]:block";

/**
 * Colours by reports left, shared by the ring (collapsed) and the bar
 * (expanded): 4+ green, 2–3 orange, 0–1 red. Full class names so Tailwind
 * picks them up.
 */
function usageTone(left: number) {
  if (left >= 4)
    return {
      stroke: "stroke-emerald-600 dark:stroke-emerald-500",
      text: "text-emerald-600 dark:text-emerald-500",
      bar: "**:data-[slot=progress-indicator]:bg-emerald-600 dark:**:data-[slot=progress-indicator]:bg-emerald-500",
    };
  if (left >= 2)
    return {
      stroke: "stroke-orange-500",
      text: "text-orange-600 dark:text-orange-500",
      bar: "**:data-[slot=progress-indicator]:bg-orange-500",
    };
  return {
    stroke: "stroke-destructive",
    text: "text-destructive",
    bar: "**:data-[slot=progress-indicator]:bg-destructive",
  };
}

/**
 * The collapsed sidebar's usage badge, styled like the market badge: the
 * count in a square whose border is a progress bar for the share of reports
 * left (clockwise from the top). `tone` is the expanded bar's colour, so the
 * two always agree. The SVG needs `size-full!`: the sidebar button forces
 * every nested svg to 16px (`[&_svg]:size-4`).
 */
function UsageRing({
  left,
  limit,
  tone,
}: {
  left: number;
  limit: number;
  tone: ReturnType<typeof usageTone>;
}) {
  const fill = limit > 0 ? Math.min(1, left / limit) * 100 : 0;
  // Starts at the top centre; pathLength 100 makes the fill a percentage.
  const square = "M14 1.5 H26.5 V26.5 H1.5 V1.5 Z";
  return (
    <span className="relative grid size-7 shrink-0 place-items-center">
      <svg viewBox="0 0 28 28" className="absolute inset-0 size-full!" aria-hidden>
        <path
          d={square}
          pathLength={100}
          fill="none"
          strokeWidth={3}
          className="stroke-foreground/15"
        />
        <path
          d={square}
          pathLength={100}
          fill="none"
          strokeWidth={3}
          strokeDasharray="100 100"
          strokeDashoffset={100 - fill}
          className={cn("transition-[stroke-dashoffset] duration-500", tone.stroke)}
        />
      </svg>
      <span
        className={cn(
          "relative leading-none font-semibold tabular-nums",
          left >= 10 ? "text-[9px] tracking-tighter" : "text-[11px]",
          tone.text,
        )}
      >
        {left}
      </span>
    </span>
  );
}

/** How long the sidebar takes to close before a popup opens over the page. */
const SIDEBAR_CLOSE_MS = 300;

type UsageDialogs = { openPlans: () => void; openLimit: () => void };
const UsageDialogsContext = createContext<UsageDialogs | null>(null);

/**
 * The usage widget's popups (plans, monthly limit), mounted beside the
 * sidebar rather than inside it: opening one first closes the sidebar (the
 * phone sheet, or the expanded rail on desktop), then shows the popup over
 * the page. Inside the phone sheet they'd unmount as it closes.
 */
export function UsageDialogsProvider({ children }: { children: React.ReactNode }) {
  const { data: status } = useBillingStatus();
  const { isMobile, openMobile, setOpenMobile, open, setOpen } = useSidebar();
  const [plansOpen, setPlansOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);

  /** Closes the sidebar, then runs `show` once it's out of the way. */
  const afterClosingSidebar = useCallback(
    (show: () => void) => {
      const wasOpen = isMobile ? openMobile : open;
      if (isMobile) setOpenMobile(false);
      else setOpen(false);
      if (wasOpen) window.setTimeout(show, SIDEBAR_CLOSE_MS);
      else show();
    },
    [isMobile, openMobile, open, setOpenMobile, setOpen],
  );
  const value = {
    openPlans: () => afterClosingSidebar(() => setPlansOpen(true)),
    openLimit: () => afterClosingSidebar(() => setLimitOpen(true)),
  };

  return (
    <UsageDialogsContext value={value}>
      {children}
      {status && (
        <>
          <PlansDialog open={plansOpen} onOpenChange={setPlansOpen} status={status} />
          <ReportGateDialog
            gate={limitOpen ? "limit" : null}
            status={status}
            address=""
            onClose={() => setLimitOpen(false)}
          />
        </>
      )}
    </UsageDialogsContext>
  );
}

/**
 * Above the account menu: reports left this month (a bar, or a ring when the
 * sidebar is collapsed), or a prompt to pick a plan. Both open a popup.
 */
export function SidebarUsage() {
  const { data: status, isPending } = useBillingStatus();
  const { setOpen } = useSidebar();
  const dialogs = use(UsageDialogsContext);
  const openPlans = () => dialogs?.openPlans();
  const openLimit = () => dialogs?.openLimit();
  const reveal = useReveal(isPending || !status);

  if (isPending || !status) {
    // Both states drawn, CSS shows the right one (no hydration mismatch):
    // the 32px ring button collapsed; expanded, the card's own rows (label
    // and count, the bar, the plan line) in its border and padding.
    return (
      <>
        <Skeleton className={cn("mx-auto size-8", COLLAPSED)} />
        <div className={cn("grid gap-2 border bg-background p-3", EXPANDED)}>
          <span className="flex h-4 items-center justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-10" />
          </span>
          <Skeleton className="h-1 w-full" />
          <span className="flex h-4 items-center">
            <Skeleton className="h-3 w-32" />
          </span>
        </div>
      </>
    );
  }

  // Starter and Pro: unlimited homes; the count to watch is new
  // neighbourhoods (homes near a recent analysis don't use one).
  if (status.reportsLeft === null || status.reportsLimit === null) {
    const areas = status.newAreas;
    const summary =
      `${status.planName} · unlimited analyses` +
      (areas.left != null ? ` · ${areas.left} of ${areas.limit} new neighbourhoods left` : "");
    return (
      <>
        <SidebarMenu className={cn(COLLAPSED, reveal)}>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={summary}
              onClick={() => setOpen(true)}
              className="justify-center group-data-[collapsible=icon]:p-0!"
            >
              <InfinityIcon aria-hidden className="text-emerald-600 dark:text-emerald-500" />
              <span className="sr-only">{summary}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className={cn("grid gap-2 border bg-background p-3", EXPANDED, reveal)}>
          <p className="flex items-center justify-between text-xs font-medium text-foreground/70">
            Analyses
            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-500">
              <InfinityIcon aria-hidden className="size-3.5" />
              Unlimited
            </span>
          </p>
          {areas.left != null && areas.limit != null && (
            <Progress
              value={areas.limit > 0 ? (areas.left / areas.limit) * 100 : 0}
              className={cn("gap-2", usageTone(areas.left).bar)}
            >
              <ProgressLabel className="text-xs font-medium text-foreground/70">
                New neighbourhoods
              </ProgressLabel>
              <span
                className={cn(
                  "ml-auto text-xs font-semibold tabular-nums",
                  usageTone(areas.left).text,
                )}
              >
                {areas.left} of {areas.limit}
              </span>
            </Progress>
          )}
          <p className="text-xs text-foreground/55">
            {status.planName}
            {status.sellerTools ? "" : " · for buyers"}
          </p>
          {!status.sellerTools && <UpgradeToProButton label="Get Pro for selling" variant="outline" />}
        </div>
      </>
    );
  }

  // Basic: the free analyses left.
  const { reportsLeft: left, reportsLimit: limit } = status;
  // Any free analysis left reads as fine, not "1 left" red.
  const tone = usageTone(left > 0 ? 4 : left);
  const summary = `${left} of ${limit} free analyses left`;

  return (
    <>
      <SidebarMenu className={cn(COLLAPSED, reveal)}>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip={summary}
            onClick={() => (status.blocked ? openLimit() : setOpen(true))}
            // No padding when collapsed: the 28px ring sits centred in the
            // 32px button instead of overflowing its 16px content box.
            className="justify-center group-data-[collapsible=icon]:p-0!"
          >
            <UsageRing left={left} limit={limit} tone={tone} />
            <span className="sr-only">{summary}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      <div className={cn("grid gap-2 border bg-background p-3", EXPANDED, reveal)}>
        <Progress
          value={limit > 0 ? (left / limit) * 100 : 0}
          className={cn("gap-2", tone.bar)}
        >
          <ProgressLabel className="text-xs font-medium text-foreground/70">
            Free analyses
          </ProgressLabel>
          <span className={cn("ml-auto text-xs font-semibold tabular-nums", tone.text)}>
            {left} of {limit}
          </span>
        </Progress>
        <p className="text-xs text-foreground/55">{status.planName} · free</p>
        <Button
          size="sm"
          variant={status.blocked ? "default" : "outline"}
          onClick={() => openPlans()}
        >
          Choose a plan
        </Button>
      </div>
    </>
  );
}
