"use client";

import { GaugeIcon } from "lucide-react";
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
import { useState } from "react";
import { chatFeature, formatCad } from "@/lib/billing";
import { type BillingStatus, PlansDialog } from "./plans-dialog";
import { useRetained } from "@/hooks/use-presence-open";

export type { BillingStatus };

/** Why the address box is asking before making a report: none are left. */
export type Gate = "limit";

const PENDING_KEY = "pending-report-address";

/**
 * Keeps the typed address across a trip to Stripe Checkout, so the agent
 * doesn't retype it after paying. Per-tab, best effort.
 */
export function savePendingAddress(address: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, address);
  } catch {}
}
export function takePendingAddress(): string | null {
  try {
    const value = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    return value;
  } catch {
    return null;
  }
}

const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium" });

/**
 * Shown when the agent submits an address but the allowance is used up:
 * Basic's free report (choose a plan), or this month's plan reports (Starter
 * can upgrade to Pro; otherwise they come back on the reset date). Every
 * payment goes through Stripe; nothing is charged from this dialog.
 */
export function ReportGateDialog({
  gate,
  status,
  address,
  onClose,
}: {
  gate: Gate | null;
  status: BillingStatus | undefined;
  address: string;
  onClose: () => void;
}) {
  const keepAddress = () => savePendingAddress(address);
  const [plansOpen, setPlansOpen] = useState(false);
  // The last gate stays on screen while the dialog animates closed.
  const shown = useRetained(gate);
  const isOpen = gate !== null;

  if (!status || !shown) return null;
  const basic = !status.subscribed;

  const resets = status.reportsResetAt
    ? dateFormat.format(new Date(status.reportsResetAt))
    : null;
  const pro = status.plans.find((p) => p.id === "pro");

  if (basic) {
    const cheapest = Math.min(...status.plans.map((p) => p.monthly));
    return (
      <>
        <AlertDialog
          open={isOpen && !plansOpen}
          onOpenChange={(open) => !open && onClose()}
        >
          <AlertDialogContent className="sm:max-w-lg">
            <AlertDialogHeader>
              <AlertDialogMedia className="text-amber-600">
                <GaugeIcon />
              </AlertDialogMedia>
              <AlertDialogTitle>
                You&apos;ve used your free analysis
              </AlertDialogTitle>
              <AlertDialogDescription>
                Basic includes {status.reportsLimit} free analysis to try things
                out. To run this one, choose a plan: from {formatCad(cheapest)}{" "}
                a month, plus sales tax.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <p className="text-sm text-foreground/65">
              {status.plans
                .map(
                  (p) =>
                    `${p.name}: ${p.reports} analyses a month and ${chatFeature(p.chat).replace(/^U/, "u")}`,
                )
                .join(". ")}
              . Cancel anytime. Your address is kept, so you can create the
              analysis as soon as you&apos;re back.
            </p>
            <AlertDialogFooter>
              <AlertDialogCancel>Not now</AlertDialogCancel>
              <Button onClick={() => setPlansOpen(true)}>Choose a plan</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <PlansDialog
          open={plansOpen}
          onOpenChange={(open) => {
            setPlansOpen(open);
            if (!open) onClose();
          }}
          status={status}
          onLeave={keepAddress}
        />
      </>
    );
  }

  const upgrade = status.plan === "starter" ? pro : undefined;
  const annual = status.interval === "annual";
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogMedia className="text-amber-600">
            <GaugeIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>
            You&apos;ve used your {status.reportsLimit} {status.planName}{" "}
            analyses this month
          </AlertDialogTitle>
          <AlertDialogDescription>
            {resets
              ? `Your analyses reset on ${resets}.`
              : "Your analyses reset at the start of your next billing month."}
            {upgrade &&
              ` Need this one now? Pro has ${upgrade.reports} analyses a month for ${formatCad(
                annual ? upgrade.annual : upgrade.monthly,
              )} / ${annual ? "year" : "month"}. You pay only the prorated difference for the rest of this billing period, and the higher allowance applies straight away.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{upgrade ? "Not now" : "OK"}</AlertDialogCancel>
          {upgrade && (
            <Button
              nativeButton={false}
              render={<a href="/billing/portal" onClick={keepAddress} />}
            >
              Upgrade to Pro
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
