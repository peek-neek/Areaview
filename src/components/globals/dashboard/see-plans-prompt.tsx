"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlansDialog, useBillingStatus } from "./plans-dialog";

/**
 * A "See plans" button that opens the plans popup. Usable from server
 * components (the billing panel) and the chat.
 */
export function SeePlansButton({
  label = "See plans",
  variant = "outline",
  size = "sm",
  plan,
}: {
  label?: string;
  variant?: "outline" | "default";
  size?: "sm" | "default";
  /** Preselected plan in the popup. */
  plan?: "starter" | "pro";
}) {
  const [open, setOpen] = useState(false);
  const { data: status } = useBillingStatus();
  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        disabled={!status}
      >
        {label}
      </Button>
      <PlansDialog
        open={open}
        onOpenChange={setOpen}
        status={status}
        initialPlan={plan}
      />
    </>
  );
}

/**
 * The way to Pro from a Pro-only feature: subscribers (Starter) switch plans
 * in Stripe's Customer Portal (prorated); Basic picks a plan, Pro preselected.
 */
export function UpgradeToProButton({
  label = "Upgrade to Pro",
  variant = "default",
  size = "sm",
}: {
  label?: string;
  variant?: "outline" | "default";
  size?: "sm" | "default";
}) {
  const { data: status } = useBillingStatus();
  if (status?.subscribed) {
    // Plain <a>: the route creates a Stripe session, so no prefetch.
    return (
      <Button
        variant={variant}
        size={size}
        nativeButton={false}
        render={<a href="/billing/portal" />}
      >
        {label}
      </Button>
    );
  }
  return <SeePlansButton label={label} variant={variant} size={size} plan="pro" />;
}
