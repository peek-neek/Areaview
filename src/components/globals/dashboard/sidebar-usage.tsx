"use client";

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
import { useReveal } from "@/hooks/use-presence-open";

const dateFormat = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" });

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
            onConfirmCredit={() => setLimitOpen(false)}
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

  // Reports left: this month's plan reports, or Basic's free report.
  const { reportsLeft: left, reportsLimit: limit, extraReportCredits: extras } = status;
  const basic = !status.subscribed;
  // Basic has a single free report: unused reads as fine, not "1 left" red.
  const tone = usageTone(basic && left > 0 ? 4 : left);
  const resets = status.reportsResetAt ? dateFormat.format(new Date(status.reportsResetAt)) : null;
  const summary = `${left} of ${limit} reports left${extras ? `, +${extras} extra` : ""}`;

  return (
    <>
      <SidebarMenu className={cn(COLLAPSED, reveal)}>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip={`${summary}${resets ? ` · resets ${resets}` : ""}`}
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
            {basic ? "Free report" : "Reports left"}
          </ProgressLabel>
          <span className={cn("ml-auto text-xs font-semibold tabular-nums", tone.text)}>
            {left} of {limit}
          </span>
        </Progress>
        <p className="text-xs text-foreground/55">
          {status.planName}
          {basic ? " · free" : ""}
          {resets ? ` · resets ${resets}` : ""}
          {extras ? ` · +${extras} extra` : ""}
        </p>
        {basic ? (
          <Button
            size="sm"
            variant={status.blocked ? "default" : "outline"}
            onClick={() => openPlans()}
          >
            Choose a plan
          </Button>
        ) : (
          status.blocked && (
            <Button size="sm" variant="outline" onClick={() => openLimit()}>
              Get more reports
            </Button>
          )
        )}
      </div>
    </>
  );
}
