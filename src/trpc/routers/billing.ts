import { getEntitlement, getPlanPrices, PLANS, reportsLeft } from "@/server/billing";
import { newAreaAllowance } from "@/server/entitlements";
import { createTRPCRouter, protectedProcedure } from "../init";

export const billingRouter = createTRPCRouter({
  /**
   * What the agent can do right now, for the UI's gates (the server checks
   * again on every report and chat turn). Users without a subscription are
   * on Basic (two free analyses ever, capped chat). Dates are ISO strings:
   * no superjson transformer here.
   */
  status: protectedProcedure.query(async ({ ctx }) => {
    const [entitlement, planPrices, newAreas] = await Promise.all([
      getEntitlement(ctx.userId),
      getPlanPrices(),
      newAreaAllowance(ctx.userId),
    ]);
    const plans = (Object.keys(PLANS) as (keyof typeof PLANS)[]).map((id) => ({
      id,
      name: PLANS[id].name,
      /** Null: unlimited. */
      reports: PLANS[id].reports as number | null,
      /** Messages per 4 hours; null is unlimited. */
      chat: PLANS[id].chat as number | null,
      /** Marketing, Playbook, Video, share links and leads. */
      sellerTools: PLANS[id].sellerTools as boolean,
      /** New neighbourhoods (fresh map lookups) per 30 days. */
      newAreas: PLANS[id].newAreasPer30Days as number,
      monthly: planPrices[id].monthly.amount,
      annual: planPrices[id].annual.amount,
    }));
    const left = reportsLeft(entitlement);
    return {
      /** False on Basic (free, no Stripe subscription). */
      subscribed: entitlement.subscribed,
      plan: entitlement.plan,
      planName: entitlement.planName,
      interval: entitlement.interval,
      /** Stripe status of the subscription, or of a past one on Basic. */
      status: entitlement.status,
      /** Basic: ever. A plan: this billing month (for interest only). */
      reportsUsed: entitlement.reportsUsed,
      /** Null: unlimited (Starter, Pro). */
      reportsLimit: entitlement.reportsLimit,
      /** Null: unlimited. */
      reportsLeft: left,
      /** No free analyses left: a new one is refused. */
      blocked: left === 0,
      /** Messages in the open 4-hour window. */
      chatUsed: entitlement.chatUsed,
      /** Messages per 4-hour window; null is unlimited (Starter, Pro). */
      chatLimit: entitlement.chatLimit,
      /** When the open window's cap resets; null when no window is open. */
      chatResetsAt: entitlement.chatResetsAt?.toISOString() ?? null,
      /** Marketing, Playbook, Video, share links and leads (Pro). */
      sellerTools: entitlement.sellerTools,
      /**
       * Analyses in a new neighbourhood (no recent analysis within
       * NEIGHBOURHOOD_METERS to share from) in the last 30 days. Limit null:
       * none (Basic, whose two analyses are the cap).
       */
      newAreas: {
        used: newAreas.used,
        limit: newAreas.limit,
        left: newAreas.left,
        freesAt: newAreas.freesAt?.toISOString() ?? null,
      },
      plans,
    };
  }),
});
