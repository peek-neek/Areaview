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
import { chatFeature, formatCad, reportsFeature } from "@/lib/billing";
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

/**
 * Shown when someone on Basic submits an address with both free analyses
 * used: choose a plan (Starter and Pro are unlimited, so subscribers never
 * see this). Every payment goes through Stripe; nothing is charged from
 * this dialog.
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
  const starter = status.plans.find((p) => p.id === "starter");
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
            <AlertDialogTitle>You&apos;ve used your free analyses</AlertDialogTitle>
            <AlertDialogDescription>
              Basic includes {status.reportsLimit ?? 0} free analyses to try
              things out. For unlimited analyses and AI chat, choose a plan:
              from {formatCad(cheapest)} a month, plus sales tax.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-sm text-foreground/65">
            {starter
              ? `${starter.name} is made for house hunting: ${reportsFeature(starter.reports).toLowerCase()} (${starter.newAreas} new neighbourhoods every 30 days; homes near a recent analysis are free), ${chatFeature(starter.chat).toLowerCase()} and every analysis tab. `
              : ""}
            Pro adds the marketing kit, playbook, map video, share links and
            leads for selling. Cancel anytime. Your address is kept, so you
            can create the analysis as soon as you&apos;re back.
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
        initialPlan="starter"
      />
    </>
  );
}
