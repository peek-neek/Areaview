import { CHAT_REFUSAL } from "@/lib/billing";
import { db } from "@/server/db";
import type { BillingAccount, Plan } from "../generated/prisma/client";

// Shared by Next.js and the Trigger.dev chat agent, so no "server-only" or
// Stripe import here (see db.ts). Stripe-side billing is in billing.ts.

import {
  BASIC_LIMITS,
  CHAT_WINDOW_MS,
  FAIR_USE,
  type Limits,
  NEIGHBOURHOOD_METERS,
  PLAN_LIMITS,
} from "@/lib/plan-limits";

export { BASIC_LIMITS, CHAT_WINDOW_MS, FAIR_USE, PLAN_LIMITS };

/**
 * Statuses that grant access. past_due keeps access while Stripe retries the
 * renewal (Smart Retries); the subscription moves to canceled/unpaid if
 * every retry fails, which removes access.
 */
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export function hasActiveSubscription(
  account: Pick<BillingAccount, "status" | "plan"> | null,
): account is BillingAccount & { plan: Plan } {
  return !!account?.plan && ACTIVE_STATUSES.has(account.status ?? "");
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  // Jan 31 + 1 month → Feb 28/29, not Mar 3.
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

/**
 * The monthly quota window containing `now`, counted in whole months from the
 * billing period start. For a monthly plan that's the billing period itself;
 * for an annual plan it's the current month of the year.
 */
export function quotaWindow(periodStart: Date, now = new Date()) {
  let months = 0;
  while (addMonths(periodStart, months + 1) <= now) months++;
  return { start: addMonths(periodStart, months), end: addMonths(periodStart, months + 1) };
}

type Window = { start: Date; end: Date };
/** A window as a Prisma createdAt filter; none (Basic) counts all time. */
const inWindow = (window: Window | null) =>
  window ? { createdAt: { gte: window.start, lt: window.end } } : {};

/**
 * Plan reports created in a window, or ever with no window (Basic). Not
 * those paid with extra-report credits, which were sold before plans
 * covered every report. Read from ReportUsage, so deleting a report doesn't
 * refund it.
 */
export function countPlanReports(userId: string, window: Window | null) {
  return db.reportUsage.count({
    where: { userId, usedCredit: false, ...inWindow(window) },
  });
}

/** Logs a newly created report against the allowance (idempotent). */
export async function recordReportUsage(opts: {
  reportId: string;
  userId: string;
  usedCredit: boolean;
}) {
  await db.reportUsage.upsert({
    where: { reportId: opts.reportId },
    create: opts,
    update: {},
  });
}

/** The plan's allowances for a user: their plan's, or Basic's. */
export async function limitsFor(userId: string): Promise<{ plan: Plan | null; limits: Limits }> {
  const account = await db.billingAccount.findUnique({ where: { userId } });
  return hasActiveSubscription(account)
    ? { plan: account.plan, limits: PLAN_LIMITS[account.plan] }
    : { plan: null, limits: BASIC_LIMITS };
}

/**
 * Whether the user has the seller's tools (Pro): Marketing, Playbook and
 * Video, rewrites, share links and leads.
 */
export async function hasSellerTools(userId: string): Promise<boolean> {
  return (await limitsFor(userId)).limits.sellerTools;
}

const DAY = 24 * 60 * 60 * 1000;
const MONTH = 30 * DAY;

/** The newest `take` timestamps since `since`, newest first. */
type RecentTimes = (since: Date, take: number) => Promise<{ createdAt: Date }[]>;

/**
 * How long until a ceiling of `limit` uses per `spanMs` frees one up, or
 * null while there's room. Several (limit, span) pairs: the longest wait.
 */
async function ceilingWait(
  recent: RecentTimes,
  rules: { limit: number; spanMs: number }[],
  now = new Date(),
): Promise<number | null> {
  let wait: number | null = null;
  for (const { limit, spanMs } of rules) {
    const times = await recent(new Date(now.getTime() - spanMs), limit);
    if (times.length < limit) continue;
    // The oldest of the last `limit` uses leaves the window first.
    const frees = times[limit - 1].createdAt.getTime() + spanMs - now.getTime();
    wait = Math.max(wait ?? 0, frees);
  }
  return wait;
}

/**
 * When the fair-use ceiling on new analyses stops this one, how long until
 * one frees up; null when it's within the ceiling. Applies to every plan.
 */
export function fairUseWait(userId: string, now = new Date()): Promise<number | null> {
  return ceilingWait(
    (since, take) =>
      db.reportUsage.findMany({
        where: { userId, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
        take,
      }),
    [
      { limit: FAIR_USE.perDay, spanMs: DAY },
      { limit: FAIR_USE.per30Days, spanMs: MONTH },
    ],
    now,
  );
}

// ---------------------------------------------------------------------------
// New neighbourhoods: analyses that paid for their own map lookups.
// ---------------------------------------------------------------------------

/**
 * The plan's new-neighbourhood allowance over the last 30 days: analyses
 * that paid for their own lookups (`exceptReportId` left out, so a report's
 * second step doesn't count the first). `limit` null: no cap. `freesAt`:
 * when the oldest one leaves the window.
 */
export async function newAreaAllowance(userId: string, exceptReportId?: string) {
  const { limits } = await limitsFor(userId);
  const limit = limits.newAreasPer30Days;
  const paid = await db.reportUsage.findMany({
    where: {
      userId,
      paidLookups: true,
      createdAt: { gte: new Date(Date.now() - MONTH) },
      ...(exceptReportId && { reportId: { not: exceptReportId } }),
    },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  const used = paid.length;
  return {
    used,
    limit,
    left: limit === null ? null : Math.max(0, limit - used),
    freesAt: limit !== null && used >= limit ? new Date(paid[0].createdAt.getTime() + MONTH) : null,
  };
}

/**
 * Why `reportId` may not pay for fresh map lookups, or null when it may: its
 * owner has used every new neighbourhood their plan allows this 30 days
 * (and this report hasn't already paid). Shown as the section's error.
 * Basic has no such limit: its two analyses are the cap.
 */
export async function newAreaRefusal(reportId: string): Promise<string | null> {
  const usage = await db.reportUsage.findUnique({
    where: { reportId },
    select: { userId: true, paidLookups: true },
  });
  if (!usage || usage.paidLookups) return null;
  const [{ used, left, freesAt }, { plan }] = await Promise.all([
    newAreaAllowance(usage.userId, reportId),
    limitsFor(usage.userId),
  ]);
  if (left === null || left > 0) return null;
  // A day count, not a date: this runs on servers far from the agent.
  const days = Math.max(1, Math.ceil(((freesAt?.getTime() ?? Date.now()) - Date.now()) / DAY));
  const planLabel = plan === "pro" ? "Pro" : "Starter";
  return [
    `This home is in a new neighbourhood, and you've analysed ${used} new neighbourhoods in the last 30 days, your ${planLabel} plan's limit.`,
    `Homes within ${NEIGHBOURHOOD_METERS} m of any recent analysis are still unlimited.`,
    `Another new neighbourhood opens up in ${days} day${days === 1 ? "" : "s"}${
      plan === "starter" ? `, or Pro includes ${PLAN_LIMITS.pro.newAreasPer30Days} every 30 days` : ""
    }.`,
  ].join(" ");
}

/** Marks a report as having paid for its own lookups (a new neighbourhood). */
export async function markPaidLookups(reportId: string) {
  await db.reportUsage.updateMany({ where: { reportId }, data: { paidLookups: true } });
}

// ---------------------------------------------------------------------------
// Capped paid features: chat map lookups, Pro's videos and rewrites.
// ---------------------------------------------------------------------------

export const USAGE_KINDS = {
  chatMaps: "chat-maps",
  video: "video",
  videoRender: "video-render",
} as const;
export type UsageKind = (typeof USAGE_KINDS)[keyof typeof USAGE_KINDS];

/** Ms until another `kind` use fits under `limit` per 30 days; null: room now. */
export function usageWait(userId: string, kind: UsageKind, limit: number) {
  return ceilingWait(
    (since, take) =>
      db.usageEvent.findMany({
        where: { userId, kind, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
        take,
      }),
    [{ limit, spanMs: MONTH }],
  );
}

export async function recordUsage(userId: string, kind: UsageKind) {
  await db.usageEvent.create({ data: { userId, kind } });
}

/** The chat's map lookups (find_places, travel_time) left this month. */
export async function chatMapLookupsLimit(userId: string) {
  const { plan } = await limitsFor(userId);
  return plan ? FAIR_USE.chatMapLookupsPer30Days.plan : FAIR_USE.chatMapLookupsPer30Days.basic;
}

/** Ms until another rewrite fits under the 30-day ceiling; null: room now. */
export function rewriteWait(userId: string) {
  return ceilingWait(
    (since, take) =>
      db.rewriteUsage.findMany({
        where: { userId, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
        take,
      }),
    [{ limit: FAIR_USE.rewritesPer30Days, spanMs: MONTH }],
  );
}

/**
 * Messages in the agent's open chat window, and when it closes. A window
 * opens with the first message after the last one closed and lasts 4 hours,
 * so hitting the cap means waiting at most 4 hours for a full reset. No open
 * window: nothing used, nothing to reset.
 */
export async function chatWindowUsage(
  userId: string,
  now = new Date(),
): Promise<{ used: number; resetsAt: Date | null }> {
  const window = await db.chatWindow.findUnique({ where: { userId } });
  const resetsAt = window ? new Date(window.startedAt.getTime() + CHAT_WINDOW_MS) : null;
  if (!window || !resetsAt || resetsAt <= now) return { used: 0, resetsAt: null };
  const used = await db.chatMessageUsage.count({
    where: { userId, createdAt: { gte: window.startedAt } },
  });
  return { used, resetsAt };
}

/** `limit` null: unlimited (Starter, Pro). `resetsAt`: when the open window closes. */
export type ChatAllowance =
  | { allowed: true; used: number; limit: number | null; resetsAt: Date | null }
  | {
      allowed: false;
      /** limit: Basic's 4-hour cap. fairUse: the daily or monthly ceiling. */
      reason: "limit" | "fairUse";
      used: number;
      limit: number;
      resetsAt: Date;
      /** The agent's plan, null on Basic (for the upgrade hint). */
      plan: Plan | null;
    };

/** Ms until the daily and monthly chat ceilings allow another message. */
function chatFairUseWait(userId: string, now = new Date()) {
  return ceilingWait(
    (since, take) =>
      db.chatMessageUsage.findMany({
        where: { userId, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
        take,
      }),
    [
      { limit: FAIR_USE.chatPerDay, spanMs: DAY },
      { limit: FAIR_USE.chatPer30Days, spanMs: MONTH },
    ],
    now,
  );
}

/** Whether the agent can send another AI chat message in this window. */
export async function getChatAllowance(userId: string): Promise<ChatAllowance> {
  const now = new Date();
  const [{ plan, limits }, usage, fairWait] = await Promise.all([
    limitsFor(userId),
    chatWindowUsage(userId, now),
    chatFairUseWait(userId, now),
  ]);
  const limit = limits.chat;
  if (limit !== null && usage.used >= limit && usage.resetsAt) {
    return { allowed: false, reason: "limit", used: usage.used, limit, resetsAt: usage.resetsAt, plan };
  }
  if (fairWait !== null) {
    return {
      allowed: false,
      reason: "fairUse",
      used: usage.used,
      limit: FAIR_USE.chatPerDay,
      resetsAt: new Date(now.getTime() + fairWait),
      plan,
    };
  }
  return { allowed: true, used: usage.used, limit, resetsAt: usage.resetsAt };
}

/** "2 hours 15 minutes", "40 minutes", "1 minute". */
export function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  return [h && part(h, "hour"), m && part(m, "minute")].filter(Boolean).join(" ");
}

/**
 * What to tell the agent when a chat message is refused. A wait, not a
 * clock time: this also runs on servers in UTC, far from the agent.
 */
export function chatRefusalMessage(
  allowance: Extract<ChatAllowance, { allowed: false }>,
  now = new Date(),
) {
  const wait = formatWait(allowance.resetsAt.getTime() - now.getTime());
  if (allowance.reason === "fairUse") {
    return `${CHAT_REFUSAL.limit} You've reached the fair-use ceiling (${FAIR_USE.chatPerDay} messages a day, ${FAIR_USE.chatPer30Days} every 30 days). Wait ${wait} to send more.`;
  }
  // Only Basic has a 4-hour cap; any plan lifts it.
  return `${CHAT_REFUSAL.limit} Wait ${wait} and your limit resets.${
    allowance.plan ? "" : " Starter and Pro have unlimited messages."
  }`;
}

/**
 * Counts one answered chat turn (idempotent per assistant message), and
 * opens a new 4-hour window if none is open. The window starts at the
 * message's own timestamp, from the database clock, so it's always counted.
 */
export async function recordChatMessage(opts: {
  messageId: string;
  userId: string;
  reportId: string;
}) {
  const usage = await db.chatMessageUsage.upsert({
    where: { messageId: opts.messageId },
    create: opts,
    update: {},
  });
  const window = await db.chatWindow.findUnique({ where: { userId: opts.userId } });
  const open =
    window && window.startedAt.getTime() + CHAT_WINDOW_MS > usage.createdAt.getTime();
  if (!open) {
    await db.chatWindow.upsert({
      where: { userId: opts.userId },
      create: { userId: opts.userId, startedAt: usage.createdAt },
      update: { startedAt: usage.createdAt },
    });
  }
}

/**
 * Rewrites used on a report, and the cap: unlimited (null) with the seller's
 * tools (Pro), none without them (rewrites edit the Marketing and Playbook
 * copy, which are Pro).
 */
export async function getRewriteAllowance(userId: string, reportId: string) {
  const [{ limits }, used] = await Promise.all([
    limitsFor(userId),
    db.rewriteUsage.count({ where: { reportId } }),
  ]);
  const limit: number | null = limits.sellerTools ? null : 0;
  return { used, limit, left: limit === null ? null : Math.max(0, limit - used) };
}

/** Counts one finished rewrite or translation against its report. */
export async function recordRewrite(opts: { userId: string; reportId: string }) {
  await db.rewriteUsage.create({ data: opts });
}
