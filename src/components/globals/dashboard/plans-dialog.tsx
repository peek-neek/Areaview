"use client";

import { SparklesIcon } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogMedia,
  DialogTitle,
} from "@/components/ui/dialog";
import { NEIGHBOURHOOD_NOTE, PRICE_CHANGE_NOTE } from "@/lib/billing";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { PlanPicker } from "./plan-picker";

export type BillingStatus = inferRouterOutputs<AppRouter>["billing"]["status"];

/** The agent's plan and allowance (signed-in users only). */
export function useBillingStatus(opts: { fresh?: boolean } = {}) {
  const trpc = useTRPC();
  const { isSignedIn } = useAuth();
  return useQuery({
    ...trpc.billing.status.queryOptions(),
    enabled: Boolean(isSignedIn),
    retry: false,
    ...(opts.fresh ? { staleTime: 0, refetchOnMount: "always" as const } : {}),
  });
}

/**
 * Starter / Pro with a Monthly / Annual switch; "Choose" goes to Stripe
 * Checkout. `onLeave` runs just before that (e.g. to keep a typed address).
 */
export function PlansDialog({
  open,
  onOpenChange,
  status,
  onLeave,
  initialPlan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: BillingStatus | undefined;
  onLeave?: () => void;
  /** Preselected plan (e.g. Pro from a Pro-only tab). */
  initialPlan?: "starter" | "pro";
}) {
  if (!status) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-3xl sm:p-6">
        <DialogHeader>
          <DialogMedia>
            <SparklesIcon />
          </DialogMedia>
          <DialogTitle className="text-lg">Choose a plan</DialogTitle>
          <DialogDescription>
            Starter is for buyers: unlimited analyses and AI chat across every
            analysis tab, with {PLAN_LIMITS.starter.newAreasPer30Days} new
            neighbourhoods every 30 days. Pro is for sellers and their agents:
            everything in Starter with {PLAN_LIMITS.pro.newAreasPer30Days} new
            neighbourhoods, plus the marketing kit, playbook, map video, share
            links and leads. {NEIGHBOURHOOD_NOTE} Pay securely with Stripe;
            change plans or cancel anytime.
          </DialogDescription>
        </DialogHeader>
        <div onClickCapture={onLeave}>
          <PlanPicker
            initialPlan={initialPlan}
            plans={status.plans.map((p) => ({
              id: p.id,
              name: p.name,
              reports: p.reports,
              chat: p.chat,
              sellerTools: p.sellerTools,
              newAreas: p.newAreas,
              prices: { monthly: p.monthly, annual: p.annual },
            }))}
          />
        </div>
        <p className="text-center text-xs text-foreground/55">
          Prices in Canadian dollars, plus applicable sales tax.{" "}
          {PRICE_CHANGE_NOTE}
        </p>
      </DialogContent>
    </Dialog>
  );
}
