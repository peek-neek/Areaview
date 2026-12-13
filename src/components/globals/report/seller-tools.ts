"use client";

import { useBillingStatus } from "@/components/globals/dashboard/plans-dialog";
import { isSellerTab } from "@/lib/plan-limits";
import { useReportAccess } from "./report-access";

/**
 * Whether the signed-in owner has the seller's tools (Pro): true or false,
 * or undefined while the plan loads. A share link never asks (its tabs are
 * the agent's choice).
 */
export function useSellerTools(): boolean | undefined {
  const { readOnly } = useReportAccess();
  const { data } = useBillingStatus();
  if (readOnly) return true;
  return data?.sellerTools;
}

/**
 * A tab hidden on this plan: Marketing, Playbook, Video and Leads are Pro
 * only, and stay out of sight (not just locked) on Basic and Starter, and
 * while the plan loads, so they never flash in for someone without them.
 */
export function useSellerTabHidden() {
  const seller = useSellerTools();
  return (tab: string) => seller !== true && isSellerTab(tab);
}
