// Mortgage affordability pages for Canada's larger cities
// (/tools/mortgage-affordability-calculator/<slug>). What differs between
// cities is the property tax rate, which counts towards the GDS and TDS
// limits, so every page uses the city's total residential rate on file
// (src/lib/finance/property-tax-rates.ts: Ontario's 2025 rates, 2026
// elsewhere) and the calculator's own functions. Only cities with a rate on
// file are listed, so no page guesses.
import { incomeToQualify, maxAffordable, qualifyingRate } from "@/lib/finance/affordability";
import { DEFAULTS, EXAMPLE_PRICE } from "@/lib/finance/defaults";
import {
  municipalTaxRate,
  type MunicipalTaxRate,
  ONTARIO_MEDIAN_TAX_RATE,
} from "@/lib/finance/property-tax-rates";
import { PROVINCE_NAMES, type Province } from "@/lib/finance/provinces";
import { money, rate } from "./ltt-places";

export type AffordabilityCity = {
  slug: string;
  province: Province;
  /** Key in the province's rate table. */
  municipality: string;
  /** Shown on the page. */
  name: string;
  /** Region (Ontario) or province, for comparisons and link cards. */
  region: string;
  /** Who sets the assessed value: "MPAC", "BC Assessment". */
  assessor: string;
};

/** "Montréal" / "St. John's" → "montreal" / "st-johns". */
const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.']/g, "")
    .replace(/\s+/g, "-");

const ASSESSORS: Record<Province, (name: string) => string> = {
  ON: () => "MPAC",
  BC: () => "BC Assessment",
  AB: (n) => `the City of ${n}`,
  SK: (n) => `the City of ${n}`,
  MB: (n) => `the City of ${n}`,
  QC: (n) => `${n}'s assessment roll`,
  NB: () => "Service New Brunswick",
  NS: () => "PVSC",
  PE: () => "the Province of PEI",
  NL: (n) => `the City of ${n}`,
  YT: () => "the Government of Yukon",
  NT: () => "the Government of the Northwest Territories",
  NU: () => "the Government of Nunavut",
};

/** An Ontario city, grouped by its region. */
const city = (municipality: string, region: string, name = municipality): AffordabilityCity => ({
  slug: slugify(name),
  province: "ON",
  municipality,
  name,
  region,
  assessor: ASSESSORS.ON(name),
});

/** A city elsewhere, compared within its province. */
const elsewhere = (province: Province, municipality: string, name = municipality): AffordabilityCity => ({
  slug: slugify(name),
  province,
  municipality,
  name,
  region: PROVINCE_NAMES[province],
  assessor: ASSESSORS[province](name),
});

/** Largest cities first. Every municipality must have a rate on file. */
export const AFFORDABILITY_CITIES: AffordabilityCity[] = [
  city("Toronto", "the GTA"),
  elsewhere("QC", "Montréal"),
  elsewhere("AB", "Calgary"),
  city("Ottawa", "Eastern Ontario"),
  elsewhere("AB", "Edmonton"),
  elsewhere("MB", "Winnipeg"),
  city("Mississauga", "Peel Region"),
  elsewhere("BC", "Vancouver"),
  city("Brampton", "Peel Region"),
  city("Hamilton", "the Golden Horseshoe"),
  elsewhere("BC", "Surrey"),
  elsewhere("QC", "Québec City"),
  elsewhere("NS", "Halifax"),
  elsewhere("QC", "Laval"),
  city("London", "Southwestern Ontario"),
  city("Markham", "York Region"),
  city("Vaughan", "York Region"),
  elsewhere("QC", "Gatineau"),
  elsewhere("SK", "Saskatoon"),
  city("Kitchener", "Waterloo Region"),
  elsewhere("QC", "Longueuil"),
  elsewhere("BC", "Burnaby"),
  city("Windsor", "Southwestern Ontario"),
  elsewhere("SK", "Regina"),
  city("Oakville", "Halton Region"),
  elsewhere("BC", "Richmond"),
  city("Richmond Hill", "York Region"),
  city("Burlington", "Halton Region"),
  city("Oshawa", "Durham Region"),
  city("Greater Sudbury", "Northern Ontario", "Sudbury"),
  elsewhere("BC", "Abbotsford"),
  elsewhere("BC", "Coquitlam"),
  city("Barrie", "Simcoe County"),
  elsewhere("BC", "Kelowna"),
  city("Guelph", "Wellington County"),
  city("Cambridge", "Waterloo Region"),
  city("Whitby", "Durham Region"),
  city("St. Catharines", "Niagara Region"),
  city("Kingston", "Eastern Ontario"),
  city("Milton", "Halton Region"),
  city("Ajax", "Durham Region"),
  city("Waterloo", "Waterloo Region"),
  elsewhere("NL", "St. John's"),
  city("Thunder Bay", "Northern Ontario"),
  elsewhere("AB", "Red Deer"),
  elsewhere("AB", "Lethbridge"),
  city("Niagara Falls", "Niagara Region"),
  elsewhere("BC", "Victoria"),
  elsewhere("NB", "Moncton"),
  elsewhere("NB", "Saint John"),
  elsewhere("NB", "Fredericton"),
  elsewhere("PE", "Charlottetown"),
];

export const affordabilityCityBySlug = (slug: string) =>
  AFFORDABILITY_CITIES.find((c) => c.slug === slug);

export const affordabilityCityPath = (c: AffordabilityCity) =>
  `/tools/mortgage-affordability-calculator/${c.slug}`;

/** The city's rate entry (every listed city has one; the tests check). */
export const cityTax = (c: AffordabilityCity): MunicipalTaxRate =>
  municipalTaxRate(c.province, c.municipality)!;

export const cityTaxRate = (c: AffordabilityCity) => cityTax(c).rate;

/** Median rate of every city page outside Ontario. */
const OTHER_RATES = AFFORDABILITY_CITIES.filter((c) => c.province !== "ON")
  .map(cityTaxRate)
  .sort((a, b) => a - b);
export const CANADA_CITY_MEDIAN_TAX_RATE =
  OTHER_RATES[Math.floor(OTHER_RATES.length / 2)];

/**
 * What a city's rate is compared with: the Ontario median (128
 * municipalities) for Ontario, else the median of the larger cities outside
 * Ontario on these pages.
 */
export function taxReference(c: AffordabilityCity) {
  return c.province === "ON"
    ? { rate: ONTARIO_MEDIAN_TAX_RATE, label: "the Ontario median" }
    : {
        rate: CANADA_CITY_MEDIAN_TAX_RATE,
        label: `the median of the ${OTHER_RATES.length} larger cities outside Ontario on file`,
      };
}

export const AFFORD_PRICES = [500_000, 750_000, 1_000_000, 1_250_000, 1_500_000];
export const AFFORD_INCOMES = [100_000, 150_000, 200_000, 250_000];
export const AFFORD_EXAMPLE_PRICE = 1_000_000;

/** Income to qualify for a price here: 20% down, stress test, 39% GDS. */
export function cityIncomeNeeded(c: AffordabilityCity, price: number, taxRate = cityTaxRate(c)) {
  return incomeToQualify({
    price,
    annualRate: DEFAULTS.rate,
    amortizationYears: DEFAULTS.amortization,
    propertyTaxRate: taxRate,
    heatingMonthly: DEFAULTS.heating,
  });
}

/** The most a household qualifies for here, with the calculator's figures. */
export function cityMaxPrice(c: AffordabilityCity, annualIncome: number) {
  // Down payment: the calculator's starting $160,000 (20% of $800,000).
  return maxAffordable({
    annualIncome,
    monthlyDebts: DEFAULTS.monthlyDebts,
    downPayment: Math.round(EXAMPLE_PRICE * DEFAULTS.downShare),
    annualRate: DEFAULTS.rate,
    amortizationYears: DEFAULTS.amortization,
    propertyTaxRate: cityTaxRate(c),
    heatingMonthly: DEFAULTS.heating,
    condoFeesMonthly: 0,
  });
}

export const AFFORD_DOWN = Math.round(EXAMPLE_PRICE * DEFAULTS.downShare);

export function affordabilityCopy(c: AffordabilityCity) {
  const r = cityTaxRate(c);
  const max = cityMaxPrice(c, DEFAULTS.income).price;
  return {
    /** Under 60 characters with " | Areaview" left off. */
    metaTitle: `${c.name} Mortgage Affordability Calculator`,
    metaDescription: `How much house can you afford in ${c.name}? With ${money(DEFAULTS.income)} income and ${money(AFFORD_DOWN)} down, about ${money(max)} under the stress test, using ${c.name}'s ${cityTax(c).year} property tax rate of ${rate(r)}.`,
    h1: `How much house can you afford in ${c.name}?`,
    intro: `The most a buyer qualifies for in ${c.name} under the mortgage stress test, with ${c.name}'s ${cityTax(c).year} property tax rate of ${rate(r)} built in. Enter household income, debts and the down payment saved.`,
    maxPrice: max,
  };
}

/** How the city's tax rate moves the income needed, against its reference median. */
export function taxEffect(c: AffordabilityCity) {
  const here = cityIncomeNeeded(c, AFFORD_EXAMPLE_PRICE);
  const median = cityIncomeNeeded(c, AFFORD_EXAMPLE_PRICE, taxReference(c).rate);
  return { here, median, diff: here - median };
}

export function affordabilityNotes(c: AffordabilityCity) {
  const r = cityTaxRate(c);
  const t = taxEffect(c);
  const yearlyTax = AFFORD_EXAMPLE_PRICE * r;
  const lower = t.diff < 0;
  const ref = taxReference(c);
  return [
    `${c.name}'s ${cityTax(c).year} total residential property tax rate is ${rate(r)} of the assessed value, about ${money(yearlyTax)} a year on a ${money(AFFORD_EXAMPLE_PRICE)} home. Lenders count it in your housing costs.`,
    Math.abs(t.diff) < 500
      ? `That's close to ${ref.label} (${rate(ref.rate)}), so it barely changes what you qualify for.`
      : `That's ${lower ? "below" : "above"} ${ref.label} (${rate(ref.rate)}): to buy a ${money(AFFORD_EXAMPLE_PRICE)} home here you need about ${money(Math.abs(t.diff))} ${lower ? "less" : "more"} household income than at the median rate.`,
    `Lenders qualify you at the higher of 5.25% or your rate plus 2%: ${rate(qualifyingRate(DEFAULTS.rate))} at the example rate of ${rate(DEFAULTS.rate)}.`,
    "Housing costs (payment, property tax, heating and half of any condo fee) can be up to 39% of gross income, and up to 44% with your other debts.",
    "The minimum down payment is 5% of the first $500,000 and 10% of the rest; homes of $1.5 million or more need 20%.",
  ];
}

export function affordabilityFaqs(c: AffordabilityCity, estimateAnswer: string) {
  const need = cityIncomeNeeded(c, AFFORD_EXAMPLE_PRICE);
  const max150 = cityMaxPrice(c, 150_000).price;
  const max100 = cityMaxPrice(c, 100_000).price;
  return [
    {
      q: `How much income do I need to buy a ${money(AFFORD_EXAMPLE_PRICE)} home in ${c.name}?`,
      a: `About ${money(need)} a year of household income, with 20% down, a ${rate(DEFAULTS.rate)} rate stress-tested at ${rate(qualifyingRate(DEFAULTS.rate))}, ${c.name}'s property tax and no other debts.`,
    },
    {
      q: `How much house can I afford in ${c.name} on $150,000 a year?`,
      a: `About ${money(max150)}, with ${money(AFFORD_DOWN)} down and ${money(DEFAULTS.monthlyDebts)} a month of other debts. On $100,000 it's about ${money(max100)}. Change any figure in the calculator above.`,
    },
    {
      q: `Does ${c.name}'s property tax change how much I can borrow?`,
      a: `Yes. Lenders count property tax in the 39% housing limit, so a higher rate leaves less room for the mortgage payment. ${c.name}'s ${cityTax(c).year} rate is ${rate(cityTaxRate(c))}.`,
    },
    {
      q: "What is the mortgage stress test?",
      a: "Lenders check you could afford the payment at a higher rate than you'll pay: the greater of 5.25% or your contract rate plus 2 percentage points. It applies to new mortgages from federally regulated lenders, insured or not.",
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  ];
}
