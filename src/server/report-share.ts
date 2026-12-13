import "server-only";
import { randomBytes } from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import {
  ALL_SHAREABLE_TABS,
  ALWAYS_SHARED_SECTIONS,
  parseShareCookie,
  parseUnlockCookie,
  PREVIEW_TABS,
  SHARE_COOKIE,
  SHARED_TAB_SECTIONS,
  type ShareableTab,
  type ShareAccess,
  UNLOCK_COOKIE,
} from "@/lib/report-share";
import type { ReportData } from "@/components/globals/report/report-format";
import { getReportSections } from "@/components/globals/report/section-data";
import { sectionTiles } from "@/components/globals/report/section-tiles";
import { travelModes, type TravelMode } from "@/lib/travel";
import { brandingFor } from "./branding";
import { db } from "./db";
import { forBrowser, reportStore } from "./report-store";

// Share links: a read-only view of a report at /share/{token}, open to
// anyone with the link or only to people whose verified email the agent
// listed. The agent's private notes never leave through a share.

/** Valid shared tabs from a stored list (unknown ids dropped). */
const asTabs = (tabs: string[]): ShareableTab[] =>
  tabs.filter((t): t is ShareableTab => (ALL_SHAREABLE_TABS as string[]).includes(t));

/**
 * Only the data the shared tabs need, plus the home's details: notes,
 * marketing, playbook, video and every unshared tab's data stay out.
 */
export function visibleSections<S extends { key: string }>(sections: S[], tabs: ShareableTab[]) {
  const keep = new Set<string>([
    ...ALWAYS_SHARED_SECTIONS,
    ...tabs.flatMap((t) => SHARED_TAB_SECTIONS[t]),
  ]);
  return sections.filter((s) => keep.has(s.key));
}

export function getShare(reportId: string) {
  return db.reportShare.findUnique({ where: { reportId } });
}

/** Creates the report's link (or updates who can open it). */
export function saveShare(
  reportId: string,
  settings: {
    access: "anyone" | "restricted";
    emails: string[];
    tabs: ShareableTab[];
    /** Normalized (normalizeListingUrl); null clears it, undefined keeps it. */
    listingUrl?: string | null;
  },
) {
  const emails = [...new Set(settings.emails.map((e) => e.trim().toLowerCase()))];
  // Stored in the report's order.
  const tabs = ALL_SHAREABLE_TABS.filter((t) => settings.tabs.includes(t));
  return db.reportShare.upsert({
    where: { reportId },
    // 128 random bits: the link can't be guessed.
    create: {
      token: randomBytes(16).toString("base64url"),
      reportId,
      access: settings.access,
      emails,
      tabs,
      listingUrl: settings.listingUrl ?? null,
    },
    update: {
      access: settings.access,
      emails,
      tabs,
      ...(settings.listingUrl !== undefined && { listingUrl: settings.listingUrl }),
    },
  });
}

/** Stops sharing: the old link stops working. */
export async function stopSharing(reportId: string) {
  await db.reportShare.deleteMany({ where: { reportId } });
}

/** The signed-in person's verified emails, lowercased (none when signed out). */
async function viewerEmails() {
  const user = await currentUser();
  return (user?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
}

export type ShareAccessResult =
  | {
      status: "ok";
      reportId: string;
      ownerId: string;
      tabs: ShareableTab[];
      /** Where the address links (Google Maps when null). */
      listingUrl: string | null;
      /** Anyone with the link, or only the people it names. */
      access: ShareAccess;
    }
  | { status: "not-found" }
  | { status: "sign-in" }
  | { status: "forbidden"; email: string | null };

/**
 * Whether the current visitor may open this share: anyone, the report's
 * owner, or (restricted) someone signed in with a listed, verified email.
 */
export async function checkShare(token: string): Promise<ShareAccessResult> {
  const share = await db.reportShare.findUnique({
    where: { token },
    include: { report: { select: { userId: true } } },
  });
  if (!share) return { status: "not-found" };
  const ok = {
    status: "ok",
    reportId: share.reportId,
    ownerId: share.report.userId,
    tabs: asTabs(share.tabs),
    listingUrl: share.listingUrl,
    access: (share.access === "anyone" ? "anyone" : "restricted") as ShareAccess,
  } as const;
  if (share.access === "anyone") return ok;

  const { userId } = await auth();
  if (!userId) return { status: "sign-in" };
  if (userId === share.report.userId) return ok;
  const emails = await viewerEmails();
  if (emails.some((e) => share.emails.includes(e))) return ok;
  return { status: "forbidden", email: emails[0] ?? null };
}

/**
 * The shared tabs this visitor can't open yet. A link that collects leads
 * (its agent is on Pro with branding: the lead form shows) opens only the
 * preview tabs (Overview, Calculators) until the visitor confirms an email
 * or phone, which this browser then remembers (UNLOCK_COOKIE). The agent
 * viewing their own link, and links without the lead form, see every tab.
 */
export async function lockedTabs(share: {
  token: string;
  reportId: string;
  ownerId: string;
  tabs: ShareableTab[];
}): Promise<ShareableTab[]> {
  const locked = share.tabs.filter((t) => !PREVIEW_TABS.includes(t));
  if (locked.length === 0) return [];
  const { userId } = await auth();
  if (userId === share.ownerId) return [];
  const downloadToken = parseUnlockCookie(
    (await cookies()).get(UNLOCK_COOKIE)?.value,
  ).get(share.token);
  if (downloadToken) {
    const lead = await db.reportLead.findUnique({
      where: { downloadToken },
      select: { reportId: true, verifiedAt: true },
    });
    if (lead?.verifiedAt && lead.reportId === share.reportId) return [];
  }
  const branding = await brandingFor(share.ownerId, (pathname) => pathname);
  return branding.kind === "agent" ? locked : [];
}

/** Locked tabs' 1–5 scores, per travel mode (the Overview tiles follow it). */
export type LockedScores = Record<TravelMode, Partial<Record<ShareableTab, number>>>;

/**
 * The scores of the locked tabs, without their data: the hook that makes a
 * buyer want the details. Only the numbers leave the server.
 */
export async function lockedScores(
  reportId: string,
  locked: ShareableTab[],
): Promise<LockedScores | null> {
  if (locked.length === 0) return null;
  const full = await sharedReport(reportId, locked);
  if (!full) return null;
  const report = full as unknown as ReportData;
  return Object.fromEntries(
    travelModes.map((mode) => [
      mode,
      Object.fromEntries(
        sectionTiles(getReportSections(report, mode), mode)
          .filter((t) => t.score && (locked as string[]).includes(t.tab))
          .map((t) => [t.tab, Math.round(t.score!.score * 10) / 10]),
      ),
    ]),
  ) as LockedScores;
}

/** The shared tabs minus the locked ones: what this visitor may load. */
export const openTabs = (tabs: ShareableTab[], locked: ShareableTab[]) =>
  tabs.filter((t) => !locked.includes(t));

/**
 * The report as a shared view sees it: everything the owner's page shows,
 * limited to the shared tabs' data. JSON round trip: dates as strings, the same
 * shape the app's tRPC queries return.
 */
export async function sharedReport(reportId: string, tabs: ShareableTab[]) {
  const report = await reportStore.findWithDetails(reportId);
  if (!report) return null;
  const visible = forBrowser({
    ...report,
    sections: visibleSections(report.sections, tabs),
    // The owner's own take and activity stay private.
    touredAt: null,
    rating: null,
    lastOpenedAt: null,
  });
  return JSON.parse(JSON.stringify(visible)) as typeof visible;
}

/**
 * The report if the signed-in visitor owns it. For the Google photo routes:
 * Google bills every photo, again for each new viewer, so a shared link
 * doesn't show them (useGooglePhotos) and its viewers can't fetch them.
 */
export async function findOwnReport(reportId: string) {
  const { userId } = await auth();
  return userId ? reportStore.findForUser(reportId, userId) : null;
}

/**
 * The report if the current visitor may see it: its owner, or someone who
 * opened one of its share links (remembered in a cookie by the proxy) and
 * still has access. For the map, voiceover and logo routes, which the
 * shared page loads the same way the owner's page does.
 */
export async function findViewableReport(reportId: string) {
  const { userId } = await auth();
  if (userId) {
    const own = await reportStore.findForUser(reportId, userId);
    if (own) return own;
  }
  const tokens = parseShareCookie((await cookies()).get(SHARE_COOKIE)?.value);
  if (tokens.length === 0) return null;
  const share = await db.reportShare.findFirst({
    where: { reportId, token: { in: tokens } },
  });
  if (!share) return null;
  const access = await checkShare(share.token);
  if (access.status !== "ok") return null;
  const report = await reportStore.findWithDetails(reportId);
  // Only the open tabs' data: a hidden or locked tab's photos can't be
  // fetched.
  const locked = await lockedTabs({ token: share.token, ...access });
  return (
    report && {
      ...report,
      sections: visibleSections(report.sections, openTabs(access.tabs, locked)),
    }
  );
}
