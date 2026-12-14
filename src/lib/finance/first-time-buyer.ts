// What a home buyer gets back: first-time buyer land transfer tax relief,
// the GST/HST rebates on a new home (federal, and Ontario's), the home
// buyers' tax credit, and the FHSA and Home Buyers' Plan money that can go
// toward the down payment. Rules checked against canada.ca (CRA notices on
// the FTHB GST/HST rebate and Notice 346) and ontario.ca on the date below.

import { type Province, transferTax } from "./provinces";

export const BUYER_PROGRAMS_CHECKED = "2026-12-14";

/** GST, or the federal part of the HST. */
export const GST_RATE = 0.05;

/** The GST/HST new housing rebate: 36% of the GST, up to $6,300, phased out from $350K to $450K. */
export const NEW_HOUSING_REBATE = { share: 0.36, max: 6_300, phaseFrom: 350_000, phaseTo: 450_000 };

/** First-time home buyers' GST/HST rebate: all the GST up to $1M, phased out by $1.5M. */
export const FTHB_GST_REBATE = { max: 50_000, fullUpTo: 1_000_000, noneFrom: 1_500_000 };

/** Ontario's part of the HST, and its new housing rebate (75% of it, up to $24,000). */
export const ONTARIO_HST_PART = 0.08;
export const ONTARIO_NEW_HOUSING_REBATE = { share: 0.75, max: 24_000 };

/** Ontario first-time buyers' rebate of its 8%: up to $80,000, on the federal rebate's conditions. */
export const ONTARIO_FTHB_REBATE = { max: 80_000, fullUpTo: 1_000_000, noneFrom: 1_500_000 };

/**
 * Ontario's temporary relief for any buyer of a new home they'll live in
 * (the enhanced new housing rebate plus the Ontario new home affordability
 * payment): the whole 13% HST up to $1M, a flat $130,000 to $1.5M, then
 * down to $24,000 at $1.85M. For agreements signed April 1, 2026 to
 * March 31, 2027.
 */
export const ONTARIO_HST_RELIEF = {
  max: 130_000,
  fullUpTo: 1_000_000,
  flatUpTo: 1_500_000,
  noneFrom: 1_850_000,
  from: "2026-04-01",
  until: "2027-03-31",
};

/** The home buyers' amount: $10,000 at the lowest federal rate (14% from 2026). */
export const HOME_BUYERS_CREDIT = { amount: 10_000, rate: 0.14, year: 2026 };

/** Per buyer: FHSA lifetime limit and the RRSP Home Buyers' Plan withdrawal. */
export const FHSA_LIMIT = 40_000;
export const HBP_LIMIT = 60_000;

/** Provinces with HST, whose own part of it Ontario alone rebates here. */
const HST_PROVINCES: Province[] = ["ON", "NS", "NB", "NL", "PE"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** 1 below `from`, 0 at or above `to`, in a straight line between. */
const taper = (price: number, from: number, to: number) =>
  clamp((to - price) / (to - from), 0, 1);

/** The GST/HST new housing rebate on the federal part, for anyone. */
export function newHousingRebate(price: number) {
  const { share, max, phaseFrom, phaseTo } = NEW_HOUSING_REBATE;
  const full = Math.min(share * GST_RATE * price, max);
  return price <= phaseFrom ? full : full * taper(price, phaseFrom, phaseTo);
}

/** Federal part back on a new home: the new housing rebate, topped up for first-time buyers. */
export function federalNewHomeRelief(price: number, firstTimeBuyer: boolean) {
  const base = newHousingRebate(price);
  if (!firstTimeBuyer) return base;
  const { max, fullUpTo, noneFrom } = FTHB_GST_REBATE;
  const gst = GST_RATE * price;
  const fthb =
    price <= fullUpTo ? Math.min(gst, max) : Math.min(gst, max) * taper(price, fullUpTo, noneFrom);
  return Math.max(base, fthb);
}

/** Whether Ontario's temporary relief is open for an agreement signed on this day. */
export function ontarioReliefOpen(on: Date) {
  const day = on.toISOString().slice(0, 10);
  return day >= ONTARIO_HST_RELIEF.from && day <= ONTARIO_HST_RELIEF.until;
}

/** All of the 13% HST back on an Ontario new home under the temporary relief. */
function ontarioTemporaryTotal(price: number) {
  const { max, fullUpTo, flatUpTo, noneFrom } = ONTARIO_HST_RELIEF;
  const floor = ONTARIO_NEW_HOUSING_REBATE.max;
  if (price <= fullUpTo) return Math.min(0.13 * price, max);
  if (price <= flatUpTo) return max;
  if (price < noneFrom) return floor + (max - floor) * taper(price, flatUpTo, noneFrom);
  return floor;
}

/** Ontario's 8% back on a new home outside the temporary relief. */
function ontarioStandardRelief(price: number, firstTimeBuyer: boolean) {
  const { share, max } = ONTARIO_NEW_HOUSING_REBATE;
  const base = Math.min(share * ONTARIO_HST_PART * price, max);
  if (!firstTimeBuyer) return base;
  const f = ONTARIO_FTHB_REBATE;
  const full = Math.min(ONTARIO_HST_PART * price, f.max);
  return Math.max(base, price <= f.fullUpTo ? full : full * taper(price, f.fullUpTo, f.noneFrom));
}

export type BuyerProgramsInput = {
  price: number;
  province: Province;
  toronto: boolean;
  montreal: boolean;
  firstTimeBuyer: boolean;
  newBuild: boolean;
  /** One buyer, or two (spouses or partners each have their own FHSA and HBP). */
  buyers: 1 | 2;
  /** When the agreement is signed; today by default. */
  signedOn?: Date;
};

export type BuyerPrograms = {
  landTransferRelief: number;
  /** GST, or the federal part of the HST, back on a new home. */
  federalSalesTax: number;
  /** Ontario's relief on a new home: its 8% and, under the temporary relief, the rest of the federal 5%. */
  provincialSalesTax: number;
  /** Ontario's temporary relief applies. */
  ontarioTemporary: boolean;
  /** Price in Ontario's $1.5M–$1.85M band, where the amount is approximate. */
  ontarioApproximate: boolean;
  taxCredit: number;
  /** Everything above. */
  total: number;
  /** FHSA and Home Buyers' Plan money toward the down payment (not a saving). */
  fhsa: number;
  hbp: number;
  /** A province charging HST whose own part we don't rebate here. */
  otherHst: boolean;
};

export function buyerPrograms(input: BuyerProgramsInput): BuyerPrograms {
  const { price, province, firstTimeBuyer, newBuild, buyers } = input;
  const tax = (ftb: boolean) =>
    transferTax({
      province,
      price,
      toronto: province === "ON" && input.toronto,
      montreal: province === "QC" && input.montreal,
      firstTimeBuyer: ftb,
      singleFamily: true,
      nonResident: false,
    }).total;
  const landTransferRelief = firstTimeBuyer ? Math.max(0, tax(false) - tax(true)) : 0;

  let federalSalesTax = 0;
  let provincialSalesTax = 0;
  let ontarioTemporary = false;
  if (newBuild && price > 0) {
    federalSalesTax = federalNewHomeRelief(price, firstTimeBuyer);
    if (province === "ON") {
      ontarioTemporary = ontarioReliefOpen(input.signedOn ?? new Date());
      provincialSalesTax = ontarioTemporary
        ? Math.max(0, ontarioTemporaryTotal(price) - federalSalesTax)
        : ontarioStandardRelief(price, firstTimeBuyer);
    }
  }
  const taxCredit = firstTimeBuyer ? HOME_BUYERS_CREDIT.amount * HOME_BUYERS_CREDIT.rate : 0;
  const round = (v: number) => Math.round(v);
  const r = {
    landTransferRelief: round(landTransferRelief),
    federalSalesTax: round(federalSalesTax),
    provincialSalesTax: round(provincialSalesTax),
    taxCredit: round(taxCredit),
  };
  return {
    ...r,
    ontarioTemporary,
    ontarioApproximate:
      ontarioTemporary && price > ONTARIO_HST_RELIEF.flatUpTo && price < ONTARIO_HST_RELIEF.noneFrom,
    total: r.landTransferRelief + r.federalSalesTax + r.provincialSalesTax + r.taxCredit,
    fhsa: firstTimeBuyer ? FHSA_LIMIT * buyers : 0,
    hbp: firstTimeBuyer ? HBP_LIMIT * buyers : 0,
    otherHst: newBuild && province !== "ON" && HST_PROVINCES.includes(province),
  };
}
