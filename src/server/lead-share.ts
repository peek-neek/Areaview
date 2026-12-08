import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { cache } from "react";
import { ALL_SHAREABLE_TABS, type ShareableTab } from "@/lib/report-share";
import { brandingFor } from "./branding";
import { db } from "./db";
import { checkShare } from "./report-share";

// Whether a shared report collects leads right now: the link works for this
// visitor, and its owner is on Pro with their name set (agent branding).
// Every lead request and every PDF download checks this again.

/**
 * The name visitors see for the agent: their account name, else their
 * brokerage (branding has no name field).
 */
export const agentDisplayName = cache(async (ownerId: string, brokerage: string) => {
  try {
    const user = await (await clerkClient()).users.getUser(ownerId);
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
    return name || brokerage;
  } catch (error) {
    console.warn("[leads] couldn't load the agent's name", error);
    return brokerage;
  }
});

export type LeadContext = {
  reportId: string;
  ownerId: string;
  tabs: ShareableTab[];
  agentName: string;
  address: string;
};

export type LeadContextResult =
  | { ok: true; context: LeadContext }
  | { ok: false; status: 403 | 404; error: string };

async function contextFor(reportId: string, ownerId: string, tabs: ShareableTab[]): Promise<LeadContextResult> {
  const [branding, property, report] = await Promise.all([
    brandingFor(ownerId, (pathname) => pathname),
    db.propertyIdentity.findUnique({
      where: { reportId },
      select: { formattedAddress: true },
    }),
    db.report.findUnique({ where: { id: reportId }, select: { inputAddress: true } }),
  ]);
  if (!report) return { ok: false, status: 404, error: "This analysis no longer exists." };
  if (branding.kind !== "agent") {
    return { ok: false, status: 403, error: "This analysis doesn't offer a download." };
  }
  return {
    ok: true,
    context: {
      reportId,
      ownerId,
      tabs,
      agentName: await agentDisplayName(ownerId, branding.brokerage),
      address: property?.formattedAddress ?? report.inputAddress,
    },
  };
}

/** For the lead form: from the share link's token. */
export async function leadContextForToken(token: string): Promise<LeadContextResult> {
  const access = await checkShare(token);
  if (access.status !== "ok") {
    return { ok: false, status: 404, error: "This link isn't active." };
  }
  return contextFor(access.reportId, access.ownerId, access.tabs);
}

/**
 * For a lead's PDF link: the report must still be shared (with its current
 * tabs) and its owner still on Pro.
 */
export async function leadContextForReport(reportId: string): Promise<LeadContextResult> {
  const share = await db.reportShare.findUnique({
    where: { reportId },
    include: { report: { select: { userId: true } } },
  });
  if (!share) return { ok: false, status: 404, error: "This analysis isn't shared anymore." };
  const tabs = share.tabs.filter((t): t is ShareableTab =>
    (ALL_SHAREABLE_TABS as string[]).includes(t),
  );
  return contextFor(reportId, share.report.userId, tabs);
}
