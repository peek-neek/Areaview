import "server-only";
import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { ALL_SHAREABLE_TABS, type ShareableTab } from "@/lib/report-share";
import {
  MAX_VISIT_SECONDS,
  VISIT_RESUME_MS,
  VISITOR_COOKIE,
  visitDevice,
  visitSource,
} from "@/lib/share-visits";
import { db } from "./db";
import { checkShare } from "./report-share";

// Visits to share links, counted for the agent's analytics (see ShareVisit).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const asTabs = (value: unknown): ShareableTab[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((t): t is ShareableTab => ALL_SHAREABLE_TABS.includes(t)))]
    : [];

/** A non-negative whole number no bigger than `max`, from untrusted input. */
const clampInt = (value: unknown, max: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(0, Math.round(value)))
    : 0;

/** This browser's anonymous visitor id; set for a year the first time. */
async function visitorId() {
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE)?.value;
  if (existing && UUID.test(existing)) return existing;
  const id = randomUUID();
  jar.set(VISITOR_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 365 * 24 * 3600,
  });
  return id;
}

/**
 * A visitor opened a share link: starts a visit, or continues theirs from
 * the last half hour (a reload, or back from another app). Returns its id
 * for the pings, or null when it isn't counted: the link is gone or not
 * theirs to see, or it's the agent looking at their own link.
 */
export async function startVisit(input: {
  token: string;
  referrer: string | null;
  tag: string | null;
  tab: unknown;
  userAgent: string | null;
  ownHost: string | null;
}): Promise<string | null> {
  const share = await checkShare(input.token);
  if (share.status !== "ok") return null;
  const { userId } = await auth();
  if (userId === share.ownerId) return null;

  const visitor = await visitorId();
  const tabs = asTabs([input.tab]);
  const now = new Date();
  const recent = await db.shareVisit.findFirst({
    where: {
      reportId: share.reportId,
      visitorId: visitor,
      lastSeenAt: { gte: new Date(now.getTime() - VISIT_RESUME_MS) },
    },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true, tabs: true },
  });
  if (recent) {
    await db.shareVisit.update({
      where: { id: recent.id },
      data: { lastSeenAt: now, tabs: [...new Set([...recent.tabs, ...tabs])] },
    });
    return recent.id;
  }
  const visit = await db.shareVisit.create({
    data: {
      reportId: share.reportId,
      visitorId: visitor,
      source: visitSource(input.referrer, input.tag, input.ownHost),
      device: visitDevice(input.userAgent),
      tabs,
    },
    select: { id: true },
  });
  return visit.id;
}

/**
 * The tracker's update for a visit: time on screen and taps since its last
 * one, and the tabs opened. Only for a visit of this link's report.
 */
export async function recordVisitPing(input: {
  token: string;
  visitId: string;
  body: unknown;
}): Promise<boolean> {
  if (!UUID.test(input.visitId)) return false;
  const body = (input.body ?? {}) as Record<string, unknown>;
  const [share, visit] = await Promise.all([
    db.reportShare.findUnique({ where: { token: input.token }, select: { reportId: true } }),
    db.shareVisit.findUnique({
      where: { id: input.visitId },
      select: { reportId: true, tabs: true, seconds: true },
    }),
  ]);
  if (!share || !visit || visit.reportId !== share.reportId) return false;

  // A ping never adds more than the time since the last one could hold.
  const seconds = Math.min(MAX_VISIT_SECONDS, visit.seconds + clampInt(body.seconds, 15 * 60));
  await db.shareVisit.update({
    where: { id: input.visitId },
    data: {
      lastSeenAt: new Date(),
      seconds,
      tabs: [...new Set([...visit.tabs, ...asTabs(body.tabs)])],
      listingClicks: { increment: clampInt(body.listing, 20) },
      contactClicks: { increment: clampInt(body.contact, 20) },
    },
  });
  return true;
}
