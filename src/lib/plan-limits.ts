// Plan allowances, shared by the server (which enforces them, see
// server/entitlements.ts) and the pricing page (which shows them). Plain
// data, safe in client bundles.

/** How long an AI chat window lasts before its message cap resets. */
export const CHAT_WINDOW_MS = 4 * 60 * 60 * 1000;

export type Limits = {
  /** New reports a month (Basic: ever). */
  reports: number;
  /** AI chat messages per 4-hour window; null is unlimited. */
  chat: number | null;
  /** AI rewrites or translations per report; null is unlimited. */
  rewritesPerReport: number | null;
};

/**
 * Allowances per plan, on both monthly and annual billing. Reports are
 * priced at C$21.99 each (plus tax); Pro's unlimited chat and rewrites add
 * C$5 a month. There are no extra reports to buy, so the allowance is the
 * whole month. Keep in step with the Stripe prices (lookup keys in
 * server/billing.ts) and pricingPlans in homepage/content.ts.
 */
export const PLAN_LIMITS = {
  starter: { reports: 5, chat: 10, rewritesPerReport: 3 },
  pro: { reports: 10, chat: null, rewritesPerReport: null },
} as const satisfies Record<"starter" | "pro", Limits>;

/**
 * Basic: every signed-in agent without a subscription. Its report is a
 * one-time trial (counted over all time, so reports from an earlier
 * subscription use it up too); chat and rewrites work like Starter's.
 */
export const BASIC_LIMITS = {
  reports: 1,
  chat: 10,
  rewritesPerReport: 3,
} as const satisfies Limits;
