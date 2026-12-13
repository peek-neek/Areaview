"use client";

import { useClerk } from "@clerk/nextjs";
import { GaugeIcon, MailWarningIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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
import { BILLING_ERRORS, isBillingError, type BillingError } from "@/lib/billing";
import { BILLING_REFUSALS, type Refusal } from "./billing-refusals";
import { PlansDialog, useBillingStatus } from "./plans-dialog";
import { ReportGateDialog } from "./report-gate-dialog";
import { useRetained } from "@/hooks/use-presence-open";

/**
 * Explains, in a popup, why an analysis was refused: /reports/new and
 * /compare/new send the user back to /dashboard?billing=<reason>. Drops the
 * parameter from the address bar, so a refresh doesn't show it again.
 */
export function BillingRefusalDialog() {
  const billing = useSearchParams().get("billing");
  const [reason, setReason] = useState<BillingError | null>(null);
  // Opens on each new ?billing= (a second refusal after the first was
  // closed), not just the first render.
  const [seen, setSeen] = useState<string | null>(null);
  if (billing !== seen) {
    setSeen(billing);
    if (isBillingError(billing)) setReason(billing);
  }
  const [plansOpen, setPlansOpen] = useState(false);
  const { data: status } = useBillingStatus({ fresh: true });
  const { openUserProfile } = useClerk();

  useEffect(() => {
    if (!billing) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("billing");
    window.history.replaceState(window.history.state, "", url);
  }, [billing]);

  const close = () => setReason(null);
  // The last reason stays on screen while the popup animates closed.
  const shown = useRetained(reason);

  // Out of free analyses: the plans gate the address box shows too.
  if (shown === BILLING_ERRORS.limit || shown === BILLING_ERRORS.required) {
    return (
      <ReportGateDialog
        gate={reason ? "limit" : null}
        status={status}
        address=""
        onClose={close}
      />
    );
  }

  const refusal: Refusal | null =
    shown === BILLING_ERRORS.compareLimit
      ? {
          title: "Not enough free analyses left for this comparison",
          body: `Each new address in a comparison uses an analysis, and you have ${status?.reportsLeft ?? 1} left. Nothing was used. Compare with a property you already have an analysis for (from the last 30 days), which is free, or choose a plan for unlimited analyses.`,
          action: "plans",
        }
      : shown
        ? (BILLING_REFUSALS[shown] ?? null)
        : null;
  if (!refusal) return null;
  const emailIssue =
    shown === BILLING_ERRORS.verifyEmail || shown === BILLING_ERRORS.disposableEmail;

  return (
    <>
      <AlertDialog open={reason !== null && !plansOpen} onOpenChange={(open) => !open && close()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="text-amber-600">
              {emailIssue ? <MailWarningIcon /> : <GaugeIcon />}
            </AlertDialogMedia>
            <AlertDialogTitle>{refusal.title}</AlertDialogTitle>
            <AlertDialogDescription>{refusal.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{refusal.action ? "Not now" : "OK"}</AlertDialogCancel>
            {refusal.action === "account" && (
              <Button
                onClick={() => {
                  close();
                  openUserProfile();
                }}
              >
                Open account settings
              </Button>
            )}
            {refusal.action === "plans" && status && (
              <Button onClick={() => setPlansOpen(true)}>Choose a plan</Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <PlansDialog
        open={plansOpen}
        onOpenChange={(open) => {
          setPlansOpen(open);
          if (!open) close();
        }}
        status={status}
        initialPlan="starter"
      />
    </>
  );
}
