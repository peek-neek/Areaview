// Real estate commission pages for each province and territory
// (/tools/real-estate-commission-calculator/<slug>). What differs between
// provinces is the sales tax on commission (HST, GST, or GST + QST), so
// every amount comes from commission() and COMMISSION_TAX, the calculator's
// own function and table. Slugs match the land transfer tax pages.
import { commission } from "@/lib/finance/commission";
import { DEFAULTS } from "@/lib/finance/defaults";
import { TYPICAL } from "@/lib/finance/ontario-rules";
import { COMMISSION_TAX } from "@/lib/finance/provinces";
import { LTT_PLACES, type LttPlace, money, rate } from "./ltt-places";

/** Provinces and territories only: Toronto and Montréal tax commission like their province. */
export const COMMISSION_PLACES = LTT_PLACES.filter((p) => !p.city);

export const commissionPlaceBySlug = (slug: string) =>
  COMMISSION_PLACES.find((p) => p.slug === slug);

export const commissionPlacePath = (p: LttPlace) =>
  `/tools/real-estate-commission-calculator/${p.slug}`;

export const COMMISSION_EXAMPLE = 800_000;
export const COMMISSION_EXAMPLE_PRICES = [500_000, 800_000, 1_200_000];

/** One side of a sale at the calculator's starting figures (flat 2.5%, 70% split). */
export function placeCommission(p: LttPlace, salePrice: number) {
  return commission({
    salePrice,
    structure: "flat",
    rate: TYPICAL.commissionPerSide,
    tierAmount: 100_000,
    tierRate: 0.04,
    restRate: 0.02,
    agentSplit: DEFAULTS.agentSplit,
    referralFee: 0,
    transactionFee: 0,
    province: p.province,
  });
}

export const commissionTax = (p: LttPlace) => COMMISSION_TAX[p.province];

export function commissionCopy(p: LttPlace) {
  const tax = commissionTax(p);
  const ex = placeCommission(p, COMMISSION_EXAMPLE);
  return {
    /** Under 60 characters with " | Areaview" left off. */
    metaTitle: `${p.name} Real Estate Commission Calculator`,
    metaDescription: `Work out real estate commission in ${p.name} with ${tax.label} at ${rate(tax.rate)}. At ${rate(TYPICAL.commissionPerSide)} a side, an ${money(COMMISSION_EXAMPLE)} sale is ${money(ex.gross)} per side plus ${money(ex.hst)} ${tax.label}. See your take-home after the split.`,
    h1: `${p.name} real estate commission calculator`,
    intro: `Commission in ${p.name} carries ${tax.label} at ${rate(tax.rate)}, paid on top by the client and remitted by the brokerage. Set a flat or tiered rate, your brokerage split, any referral fee and the transaction fee, and see what you take home.`,
    example: ex,
  };
}

export function commissionNotes(p: LttPlace) {
  const tax = commissionTax(p);
  const notes = [
    `${tax.label} at ${rate(tax.rate)} is charged on the commission, not the sale price, and the brokerage remits it.`,
    "Commission is negotiable: there's no set rate in any province. The figures here start at 2.5% a side as an example.",
    "In most sales the seller pays both brokerages out of the sale proceeds. The buyer's agreement with their brokerage says what happens if the listing side offers less.",
    "Your take-home is your share after the brokerage split, referral fees and the transaction fee, before income tax.",
  ];
  if (p.province === "QC")
    notes.push("In Quebec the tax is GST (5%) plus QST (9.975%), shown together here.");
  if (p.province === "BC")
    notes.push("BC charges no PST on commission, only GST. Tiered commissions, with a higher rate on the first $100,000, are common in BC: choose Tiered in the calculator.");
  if (p.province === "SK" || p.province === "MB")
    notes.push(`${p.name} charges no provincial sales tax on commission, only GST.`);
  return notes;
}

export function commissionFaqs(p: LttPlace, estimateAnswer: string) {
  const tax = commissionTax(p);
  const ex = placeCommission(p, COMMISSION_EXAMPLE);
  return [
    {
      q: `Is ${tax.label} charged on real estate commission in ${p.name}?`,
      a: `Yes. Commission in ${p.name} carries ${tax.label} at ${rate(tax.rate)}. On a ${money(ex.gross)} commission that's ${money(ex.hst)}, so the client pays ${money(ex.grossWithHst)} for that side.`,
    },
    {
      q: `How much is the commission on an ${money(COMMISSION_EXAMPLE)} home in ${p.name}?`,
      a: `At ${rate(TYPICAL.commissionPerSide)} a side, ${money(ex.gross)} for each brokerage plus ${money(ex.hst)} ${tax.label}: ${money(ex.grossWithHst * 2)} for both sides. Rates are negotiable; enter yours in the calculator above.`,
    },
    {
      q: "How much does the agent actually keep?",
      a: `It depends on the split with the brokerage. With a ${rate(DEFAULTS.agentSplit)} split and no fees, an agent keeps ${money(ex.net)} of a ${money(ex.gross)} side, before income tax. Referral and transaction fees come off that.`,
    },
    {
      q: `Is there a standard commission rate in ${p.name}?`,
      a: "No. Commission is negotiated between the seller and the listing brokerage, and the listing side decides what it offers the buyer's brokerage. Flat and tiered structures are both common.",
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  ];
}
