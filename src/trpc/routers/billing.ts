import { getEntitlement, getPlanPrices, PLANS } from "@/server/billing";
import { createTRPCRouter, protectedProcedure } from "../init";

export const billingRouter = createTRPCRouter({
  /**
   * What the agent can do right now, for the UI's gates (the server checks
   * again on every report and chat turn). Agents without a subscription are
   * on Basic (a free report and a few chat messages, never reset). Dates are
   * ISO strings: no superjson transformer here.
   */
  status: protectedProcedure.query(async ({ ctx }) => {
    const [entitlement, planPrices] = await Promise.all([
      getEntitlement(ctx.userId),
      getPlanPrices(),
    ]);
    const plans = (Object.keys(PLANS) as (keyof typeof PLANS)[]).map((id) => ({
      id,
      name: PLANS[id].name,
      reports: PLANS[id].reports,
      /** Messages per 4 hours; null is unlimited. */
      chat: PLANS[id].chat as number | null,
      /** Rewrites per report; null is unlimited. */
      rewritesPerReport: PLANS[id].rewritesPerReport as number | null,
      monthly: planPrices[id].monthly.amount,
      annual: planPrices[id].annual.amount,
    }));
    const reportsLeft = Math.max(
      0,
      entitlement.reportsLimit - entitlement.reportsUsed,
    );
    return {
      /** False on Basic (free, no Stripe subscription). */
      subscribed: entitlement.subscribed,
      plan: entitlement.plan,
      planName: entitlement.planName,
      interval: entitlement.interval,
      /** Stripe status of the subscription, or of a past one on Basic. */
      status: entitlement.status,
      reportsUsed: entitlement.reportsUsed,
      reportsLimit: entitlement.reportsLimit,
      reportsLeft,
      /** No plan (or free) reports left: a report is refused. */
      blocked: reportsLeft === 0,
      reportsResetAt: entitlement.reportsResetAt?.toISOString() ?? null,
      /** Messages in the open 4-hour window. */
      chatUsed: entitlement.chatUsed,
      /** Messages per 4-hour window; null is unlimited (Pro). */
      chatLimit: entitlement.chatLimit,
      /** When the open window's cap resets; null when no window is open. */
      chatResetsAt: entitlement.chatResetsAt?.toISOString() ?? null,
      rewritesPerReport: entitlement.rewritesPerReport,
      plans,
    };
  }),
});
