import { NEIGHBOURHOOD_METERS } from "./plan-limits";

export const BILLING_INTERVALS = ["monthly", "annual"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export function isBillingInterval(value: unknown): value is BillingInterval {
  return BILLING_INTERVALS.includes(value as BillingInterval);
}

/** Reasons report creation is blocked; also the dashboard's ?billing= values. */
export const BILLING_ERRORS = {
  required: "subscription_required",
  limit: "report_limit_reached",
  /** A comparison needs more new reports than are left (it makes none). */
  compareLimit: "compare_needs_more_reports",
  /** Over the fair-use ceiling on unlimited analyses (see FAIR_USE). */
  fairUse: "fair_use_limit",
  /** Free analyses need a verified email address. */
  verifyEmail: "free_needs_verified_email",
  /** Free analyses need a real inbox, not a throwaway one. */
  disposableEmail: "free_needs_real_email",
  /** This inbox used its free analyses on another account. */
  inboxUsed: "free_used_by_inbox",
} as const;

export type BillingError = (typeof BILLING_ERRORS)[keyof typeof BILLING_ERRORS];

export function isBillingError(value: unknown): value is BillingError {
  return Object.values(BILLING_ERRORS).includes(value as BillingError);
}

/** Start of every AI chat refusal message (see server/entitlements.ts). */
export const CHAT_REFUSAL = {
  noPlan: "AI chat needs an active plan.",
  limit: "You've hit your message limit.",
} as const;

/**
 * Whether a chat error is a plan/allowance refusal rather than a failure:
 * the agent-side refusal carries the message, the first-message (Head Start)
 * refusal arrives as an HTTP 402 whose body the transport drops.
 */
export function isChatRefusal(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if ((error as { status?: number }).status === 402 || /\b402\b/.test(error.message)) {
    return true;
  }
  return Object.values(CHAT_REFUSAL).some((p) => error.message.startsWith(p));
}

/** Cookie holding a partner's code from a ?ref= link, read at Checkout. */
export const PARTNER_COOKIE = "av_ref";
/** What a partner code may look like (Stripe promotion codes are wider). */
export const PARTNER_CODE = /^[A-Za-z0-9_-]{2,40}$/;
/** Coupon auto-applied on a first subscription (20% off the first payment). */
export const WELCOME_COUPON = "WELCOME20";

/** "C$49", or "C$87.96" when there are cents. */
export function formatCad(amount: number): string {
  return `C$${amount.toLocaleString("en-CA", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** A plan's chat allowance in words (null: unlimited). */
export function chatFeature(perWindow: number | null): string {
  return perWindow === null
    ? "Unlimited AI chat"
    : `${perWindow} AI chat messages every 4 hours`;
}

/** A plan's analysis allowance in words (null: unlimited). */
export function reportsFeature(reports: number | null, free = false): string {
  if (reports === null) return "Unlimited property analyses";
  return `${reports} ${free ? "free " : ""}${reports === 1 ? "analysis" : "analyses"}`;
}

/** A plan's new-neighbourhood allowance in words. */
export function newAreasFeature(perMonth: number): string {
  return `${perMonth} new neighbourhoods every 30 days`;
}

/** Why homes near a recent analysis don't use up a new neighbourhood. */
export const NEIGHBOURHOOD_NOTE = `Homes within ${NEIGHBOURHOOD_METERS} m of any analysis from the last 30 days share its map data and don't count.`;

/** What the seller's tools (Pro) add, in words. */
export const SELLER_TOOLS_FEATURE =
  "Marketing kit, showing playbook, map video, share links and leads";

/** A plan's headline features, for the plan pickers. */
export function planFeatures(plan: {
  reports: number | null;
  chat: number | null;
  sellerTools: boolean;
  /** New neighbourhoods per 30 days; absent or null: no separate cap. */
  newAreas?: number | null;
  newAreasPer30Days?: number | null;
}): string[] {
  const newAreas = plan.newAreas ?? plan.newAreasPer30Days ?? null;
  return [
    reportsFeature(plan.reports),
    ...(newAreas != null ? [newAreasFeature(newAreas)] : []),
    chatFeature(plan.chat),
    "Every analysis tab, Compare and PDF",
    ...(plan.sellerTools ? [SELLER_TOOLS_FEATURE] : []),
  ];
}

/**
 * Shown wherever plan prices are, so no agent is surprised by a later rise.
 * No date or amount is promised; the notice period matches the Terms
 * ("Price changes").
 */
export const PRICE_CHANGE_NOTE =
  "Prices may increase in the future; we'll tell you at least 30 days before a new price applies to your plan.";
