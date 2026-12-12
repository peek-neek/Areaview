// Points each plan's Stripe lookup key (starter_monthly, pro_annual…) at a
// new price with the amounts in pricingPlans
// (src/components/globals/homepage/content.ts), so Checkout, the plans popup
// and the pricing page agree. Dry run by default:
//
//   npx tsx scripts/stripe-reprice.mts           # show what would change
//   npx tsx scripts/stripe-reprice.mts --apply   # create the new prices
//
// Run it with a test-mode key first (STRIPE_SECRET_KEY in .env), then live.
// Existing subscribers stay on their old price (Stripe never moves them on
// its own); the old price is tagged with its plan so server/billing.ts still
// recognises it. Afterwards, update the Customer Portal's plan-switching
// prices (Dashboard → Settings → Billing → Customer portal).
import "dotenv/config";
import Stripe from "stripe";
import { pricingPlans } from "../src/components/globals/homepage/content";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
const stripe = new Stripe(key, { apiVersion: "2026-11-18.endive" });
const apply = process.argv.includes("--apply");

console.log(
  `${key.includes("_live_") ? "LIVE" : "Test"} mode · ${apply ? "applying" : "dry run (pass --apply to change Stripe)"}`,
);

for (const plan of pricingPlans) {
  if (plan.id === "basic") continue;
  for (const interval of ["monthly", "annual"] as const) {
    const lookupKey = `${plan.id}_${interval}`;
    const amount = Math.round((interval === "monthly" ? plan.monthly : plan.annual) * 100);
    const {
      data: [current],
    } = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
    if (!current) {
      console.log(`${lookupKey}: no active price has this lookup key; skipped`);
      continue;
    }
    if (current.unit_amount === amount) {
      console.log(`${lookupKey}: already ${amount / 100} ${current.currency.toUpperCase()}`);
      continue;
    }
    console.log(
      `${lookupKey}: ${(current.unit_amount ?? 0) / 100} → ${amount / 100} ${current.currency.toUpperCase()}`,
    );
    if (!apply) continue;

    // Subscribers on the old price keep their plan once the key moves.
    if (current.metadata?.plan !== plan.id) {
      await stripe.prices.update(current.id, {
        metadata: { ...current.metadata, plan: plan.id },
      });
    }
    const created = await stripe.prices.create(
      {
        product: typeof current.product === "string" ? current.product : current.product.id,
        currency: current.currency,
        unit_amount: amount,
        recurring: { interval: interval === "monthly" ? "month" : "year" },
        ...(current.tax_behavior && { tax_behavior: current.tax_behavior }),
        lookup_key: lookupKey,
        transfer_lookup_key: true,
        metadata: { plan: plan.id },
      },
      { idempotencyKey: `reprice-${lookupKey}-${amount}` },
    );
    console.log(`  created ${created.id} (old price ${current.id} stays for existing subscribers)`);
  }
}
