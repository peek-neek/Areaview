import { CHAT_REFUSAL } from "@/lib/billing";
import { db } from "@/server/db";
import type { BillingAccount, Plan } from "../generated/prisma/client";

// Shared by Next.js and the Trigger.dev chat agent, so no "server-only" or
// Stripe import here (see db.ts). Stripe-side billing is in billing.ts.

import { BASIC_LIMITS, CHAT_WINDOW_MS, type Limits, PLAN_LIMITS } from "@/lib/plan-limits";

export { BASIC_LIMITS, CHAT_WINDOW_MS, PLAN_LIMITS };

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

/** The plan's allowances for an agent: their plan's, or Basic's. */
export async function limitsFor(userId: string): Promise<{ plan: Plan | null; limits: Limits }> {
  const account = await db.billingAccount.findUnique({ where: { userId } });
  return hasActiveSubscription(account)
    ? { plan: account.plan, limits: PLAN_LIMITS[account.plan] }
    : { plan: null, limits: BASIC_LIMITS };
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

/** `limit` null: unlimited (Pro). `resetsAt`: when the open window closes. */
export type ChatAllowance =
  | { allowed: true; used: number; limit: number | null; resetsAt: Date | null }
  | {
      allowed: false;
      reason: "limit";
      used: number;
      limit: number;
      resetsAt: Date;
      /** The agent's plan, null on Basic (for the upgrade hint). */
      plan: Plan | null;
    };

/** Whether the agent can send another AI chat message in this window. */
export async function getChatAllowance(userId: string): Promise<ChatAllowance> {
  const [{ plan, limits }, usage] = await Promise.all([
    limitsFor(userId),
    chatWindowUsage(userId),
  ]);
  const limit = limits.chat;
  if (limit === null || usage.used < limit || !usage.resetsAt) {
    return { allowed: true, used: usage.used, limit, resetsAt: usage.resetsAt };
  }
  return { allowed: false, reason: "limit", used: usage.used, limit, resetsAt: usage.resetsAt, plan };
}

/** "2 hours 15 minutes", "40 minutes", "1 minute". */
function formatWait(ms: number): string {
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
  return `${CHAT_REFUSAL.limit} Wait ${wait} and your limit resets.${
    allowance.plan === "pro" ? "" : " Pro has unlimited messages."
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

/** Rewrites used on a report, and the plan's cap (null: unlimited). */
export async function getRewriteAllowance(userId: string, reportId: string) {
  const [{ limits }, used] = await Promise.all([
    limitsFor(userId),
    db.rewriteUsage.count({ where: { reportId } }),
  ]);
  const limit = limits.rewritesPerReport;
  return { used, limit, left: limit === null ? null : Math.max(0, limit - used) };
}

/** Counts one finished rewrite or translation against its report. */
export async function recordRewrite(opts: { userId: string; reportId: string }) {
  await db.rewriteUsage.create({ data: opts });
}
