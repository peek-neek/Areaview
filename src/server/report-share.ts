import "server-only";
import { randomBytes } from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import {
  ALL_SHAREABLE_TABS,
  ALWAYS_SHARED_SECTIONS,
  parseShareCookie,
  SHARE_COOKIE,
  SHARED_TAB_SECTIONS,
  type ShareableTab,
} from "@/lib/report-share";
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
  settings: { access: "anyone" | "restricted"; emails: string[]; tabs: ShareableTab[] },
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
    },
    update: { access: settings.access, emails, tabs },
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
  | { status: "ok"; reportId: string; ownerId: string; tabs: ShareableTab[] }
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
  });
  return JSON.parse(JSON.stringify(visible)) as typeof visible;
}

/**
 * The report if the current visitor may see it: its owner, or someone who
 * opened one of its share links (remembered in a cookie by the proxy) and
 * still has access. For the photo, map, voiceover and logo routes, which
 * the shared page loads the same way the owner's page does.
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
  // Only the shared tabs' data: a hidden tab's photos can't be fetched.
  return report && { ...report, sections: visibleSections(report.sections, access.tabs) };
}
