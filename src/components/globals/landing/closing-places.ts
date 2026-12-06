// Buyer closing cost pages for each province, territory, Toronto and
// Montréal (/tools/closing-costs-calculator/<slug>). They reuse the land
// transfer tax places, so each place has a matching pair of pages that link
// to each other. Every amount is worked out with buyerClosingCosts (the
// calculator's own function) and the calculator's starting figures, so the
// page and the calculator can't disagree.
import { buyerClosingCosts } from "@/lib/finance/closing";
import { DEFAULTS } from "@/lib/finance/defaults";
import { TYPICAL } from "@/lib/finance/ontario-rules";
import { LEGAL_FEE_TAX, PREMIUM_TAX } from "@/lib/finance/provinces";
import { LTT_PLACES, type LttPlace, money, rate } from "./ltt-places";

export const CLOSING_PLACES = LTT_PLACES;

export const closingPlaceBySlug = (slug: string) =>
  CLOSING_PLACES.find((p) => p.slug === slug);

export const closingPlacePath = (p: LttPlace) =>
  `/tools/closing-costs-calculator/${p.slug}`;

/** Prices in the page's table; $800,000 is the worked example. */
export const CLOSING_EXAMPLE_PRICES = [500_000, 800_000, 1_200_000];
export const CLOSING_EXAMPLE = 800_000;

/** One purchase in this place, with the calculator's starting figures. */
export function placeClosing(
  p: LttPlace,
  price: number,
  opts: { firstTimeBuyer?: boolean; downShare?: number } = {},
) {
  return buyerClosingCosts({
    price,
    downPayment: Math.round(price * (opts.downShare ?? DEFAULTS.downShare)),
    amortizationYears: DEFAULTS.amortization,
    province: p.province,
    toronto: p.city === "toronto",
    montreal: p.city === "montreal",
    firstTimeBuyer: opts.firstTimeBuyer ?? false,
    singleFamily: true,
    nonResident: false,
    condo: false,
    legalFees: TYPICAL.buyerLegalFees,
    titleInsurance: TYPICAL.titleInsurance,
    homeInspection: TYPICAL.homeInspection,
    appraisal: TYPICAL.appraisal,
    adjustments: 0,
    moving: TYPICAL.moving,
    other: 0,
  });
}

const share = (n: number) =>
  `${(n * 100).toLocaleString("en-CA", { maximumFractionDigits: 1 })}%`;

/** Title, description, heading and intro, with the amounts worked out. */
export function closingCopy(p: LttPlace) {
  const ex = placeClosing(p, CLOSING_EXAMPLE);
  const tax = p.taxName;
  const lttShare = ex.closingCosts > 0 ? ex.ltt.total / ex.closingCosts : 0;
  const biggest = lttShare >= 0.5;
  return {
    /** Under 60 characters with " | Areaview" left off. */
    metaTitle: `${p.name} Closing Costs Calculator`,
    metaDescription: `Closing costs on a ${money(CLOSING_EXAMPLE)} home in ${p.name} come to about ${money(ex.closingCosts)} (${share(ex.closingCostShare)} of the price) on top of the down payment. See every cost, with ${tax} and first-time buyer relief.`,
    h1: `${p.name} closing costs calculator`,
    intro:
      `What a buyer needs in cash on closing day in ${p.name}: the down payment, the ${tax}, legal fees and the smaller costs that catch first-time buyers out. ` +
      (biggest
        ? `The ${tax} is the biggest part, so it's worked out exactly.`
        : `Here the ${tax} is small, so legal fees and the inspection make up most of it.`),
    example: ex,
  };
}

/** Points specific to this place, one each. */
export function closingNotes(p: LttPlace) {
  const legal = LEGAL_FEE_TAX[p.province];
  const premiumTax = PREMIUM_TAX[p.province];
  const notes = [
    `Legal fees carry ${legal.label} at ${rate(legal.rate)} in ${p.name}.`,
    premiumTax > 0
      ? `With less than 20% down, the mortgage insurance premium is added to the mortgage, but the ${rate(premiumTax)} provincial tax on it is paid in cash on closing.`
      : `With less than 20% down, the mortgage insurance premium is added to the mortgage; ${p.name} charges no tax on it, so nothing extra is due on closing.`,
    p.province === "QC"
      ? "In Quebec a notary handles the purchase, and the welcome tax bill arrives from the municipality a few months after closing: set the money aside anyway."
      : `The ${p.taxName} is paid on closing, usually through the buyer's lawyer.`,
    "Condo buyers also pay for the condo documents (status or estoppel certificate) and often a move-in fee.",
  ];
  if (p.firstTimeBuyer) notes.push(`First-time buyers: ${p.firstTimeBuyer}`);
  return notes;
}

/** Questions for the page's FAQ, with the amounts worked out. */
export function closingFaqs(p: LttPlace, estimateAnswer: string) {
  const ex = placeClosing(p, CLOSING_EXAMPLE);
  const ftb = placeClosing(p, CLOSING_EXAMPLE, { firstTimeBuyer: true });
  const faqs: { q: string; a: string }[] = [
    {
      q: `How much are closing costs in ${p.name}?`,
      a:
        `On a ${money(CLOSING_EXAMPLE)} home, about ${money(ex.closingCosts)}, or ${share(ex.closingCostShare)} of the price, on top of the down payment. ` +
        `That includes ${money(ex.ltt.total)} of ${p.taxName}${p.estimate ? " (estimate)" : ""}, legal fees, title insurance, a home inspection and moving. Change any figure in the calculator above.`,
    },
    {
      q: `How much cash do I need to buy an ${money(CLOSING_EXAMPLE)} home in ${p.name}?`,
      a: `With 20% down, about ${money(ex.cashToClose)}: ${money(ex.downPayment)} of down payment plus ${money(ex.closingCosts)} of closing costs.`,
    },
  ];
  if (ftb.closingCosts < ex.closingCosts)
    faqs.push({
      q: `Do first-time buyers pay less to close in ${p.name}?`,
      a: `Yes. An eligible first-time buyer would pay about ${money(ftb.closingCosts)} to close on the same ${money(CLOSING_EXAMPLE)} home, ${money(ex.closingCosts - ftb.closingCosts)} less, because of relief on the ${p.taxName}.`,
    });
  else
    faqs.push({
      q: `Is there first-time buyer relief on closing costs in ${p.name}?`,
      a: p.firstTimeBuyer
        ? `${p.firstTimeBuyer} At ${money(CLOSING_EXAMPLE)} it makes no difference to the total.`
        : `There's no first-time buyer relief on the ${p.taxName} in ${p.name}. First-time buyers can still use the federal Home Buyers' Plan and an FHSA towards the down payment.`,
    });
  faqs.push(
    {
      q: "Can closing costs be added to the mortgage?",
      a: "No. Lenders expect the buyer to pay closing costs in cash, and they check you have the money (often about 1.5% of the price) as well as the down payment before approving the mortgage.",
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  );
  return faqs;
}
