import { BILLING_ERRORS, type BillingError } from "@/lib/billing";
import { FAIR_USE } from "@/lib/plan-limits";

/** What the user can do about a refused analysis. */
export type RefusalAction = "plans" | "account" | null;

export type Refusal = { title: string; body: string; action: RefusalAction };

/**
 * Why an analysis was refused (the dashboard's ?billing= value), in plain
 * words. "report_limit_reached" is the plans gate (ReportGateDialog), and
 * the comparison shortfall needs the count left, so neither is here.
 */
export const BILLING_REFUSALS: Partial<Record<BillingError, Refusal>> = {
  [BILLING_ERRORS.fairUse]: {
    title: "That's a lot of analyses in a short time",
    body: `Unlimited analyses have a fair-use ceiling of ${FAIR_USE.perDay} a day and ${FAIR_USE.per30Days} every 30 days, to keep the service fast for everyone. Nothing was used. Try again later, or contact us if you need more.`,
    action: null,
  },
  [BILLING_ERRORS.verifyEmail]: {
    title: "Verify your email to use your free analyses",
    body: "Verify your email address in your account settings, then try again. Nothing was used.",
    action: "account",
  },
  [BILLING_ERRORS.disposableEmail]: {
    title: "Free analyses need a permanent email address",
    body: "Temporary inboxes can't use the free analyses. Add your regular email in your account settings and make it your primary address, or choose a plan. Nothing was used.",
    action: "account",
  },
  [BILLING_ERRORS.inboxUsed]: {
    title: "This email has already used its free analyses",
    body: "The free analyses come once per email inbox, and another account with this inbox has used them. Choose a plan for unlimited analyses. Nothing was used.",
    action: "plans",
  },
};
