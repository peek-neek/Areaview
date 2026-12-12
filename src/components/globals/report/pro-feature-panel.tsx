"use client";

import { LockIcon } from "lucide-react";
import { cn } from "cn";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { UpgradeToProButton } from "@/components/globals/dashboard/see-plans-prompt";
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

/** A tab locked to Pro on this plan (Leads shows its own prompt). */
export function useSellerTabLocked() {
  const seller = useSellerTools();
  return (tab: string) => seller === false && isSellerTab(tab);
}

const COPY: Record<string, { title: string; description: string }> = {
  marketing: {
    title: "The marketing kit is part of Pro",
    description:
      "MLS descriptions in four tones, social posts, a buyer email and a full listing campaign, all written from this analysis.",
  },
  playbook: {
    title: "The showing playbook is part of Pro",
    description:
      "Talking points, buyer objections with answers, buyer personas and an open house plan for this home.",
  },
  video: {
    title: "The map video is part of Pro",
    description:
      "A 30-second video of the neighbourhood with voiceover and captions, ready for Reels and listing pages.",
  },
};

/**
 * In place of a Pro tab (Marketing, Playbook, Video) on Basic and Starter:
 * what the tab does, and the way to Pro. Nothing is generated for it.
 */
export function ProFeaturePanel({
  tab,
  className,
}: {
  tab: string;
  className?: string;
}) {
  const copy = COPY[tab] ?? {
    title: "This is part of Pro",
    description: "Pro adds the marketing kit, playbook, map video, share links and leads.",
  };
  return (
    <Empty className={cn("border bg-card", className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <LockIcon />
        </EmptyMedia>
        <EmptyTitle>{copy.title}</EmptyTitle>
        <EmptyDescription>
          {copy.description} Pro is for selling a home: it also adds share
          links and the leads they bring in.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <UpgradeToProButton />
      </EmptyContent>
    </Empty>
  );
}
