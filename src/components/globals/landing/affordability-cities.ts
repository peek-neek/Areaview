// Mortgage affordability pages for Ontario's larger cities
// (/tools/mortgage-affordability-calculator/<slug>). What differs between
// cities is the property tax rate, which counts towards the GDS and TDS
// limits, so every page uses the city's 2025 total residential rate on file
// (src/lib/finance/property-tax-rates.ts) and the calculator's own
// functions. Only cities with a rate on file are listed, so no page guesses.
import { incomeToQualify, maxAffordable, qualifyingRate } from "@/lib/finance/affordability";
import { DEFAULTS, EXAMPLE_PRICE } from "@/lib/finance/defaults";
import {
  ONTARIO_MEDIAN_TAX_RATE,
  PROPERTY_TAX_RATES,
  PROPERTY_TAX_RATES_YEAR,
} from "@/lib/finance/property-tax-rates";
import { money, rate } from "./ltt-places";

export type AffordabilityCity = {
  slug: string;
  /** Key in PROPERTY_TAX_RATES. */
  municipality: string;
  /** Shown on the page. */
  name: string;
  /** Region, for the intro and link cards. */
  region: string;
};

const city = (municipality: string, region: string, name = municipality): AffordabilityCity => ({
  slug: name.toLowerCase().replace(/\./g, "").replace(/\s+/g, "-"),
  municipality,
  name,
  region,
});

/** Largest cities first. Every municipality must be in PROPERTY_TAX_RATES. */
export const AFFORDABILITY_CITIES: AffordabilityCity[] = [
  city("Toronto", "the GTA"),
  city("Ottawa", "Eastern Ontario"),
  city("Mississauga", "Peel Region"),
  city("Brampton", "Peel Region"),
  city("Hamilton", "the Golden Horseshoe"),
  city("London", "Southwestern Ontario"),
  city("Markham", "York Region"),
  city("Vaughan", "York Region"),
  city("Kitchener", "Waterloo Region"),
  city("Windsor", "Southwestern Ontario"),
  city("Richmond Hill", "York Region"),
  city("Oakville", "Halton Region"),
  city("Burlington", "Halton Region"),
  city("Greater Sudbury", "Northern Ontario", "Sudbury"),
  city("Oshawa", "Durham Region"),
  city("Barrie", "Simcoe County"),
  city("St. Catharines", "Niagara Region"),
  city("Cambridge", "Waterloo Region"),
  city("Kingston", "Eastern Ontario"),
  city("Guelph", "Wellington County"),
  city("Whitby", "Durham Region"),
  city("Milton", "Halton Region"),
  city("Ajax", "Durham Region"),
  city("Waterloo", "Waterloo Region"),
  city("Thunder Bay", "Northern Ontario"),
  city("Niagara Falls", "Niagara Region"),
];

export const affordabilityCityBySlug = (slug: string) =>
  AFFORDABILITY_CITIES.find((c) => c.slug === slug);

export const affordabilityCityPath = (c: AffordabilityCity) =>
  `/tools/mortgage-affordability-calculator/${c.slug}`;

export const cityTaxRate = (c: AffordabilityCity) => PROPERTY_TAX_RATES[c.municipality];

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
    metaDescription: `How much house can you afford in ${c.name}? With ${money(DEFAULTS.income)} income and ${money(AFFORD_DOWN)} down, about ${money(max)} under the stress test, using ${c.name}'s ${PROPERTY_TAX_RATES_YEAR} property tax rate of ${rate(r)}.`,
    h1: `How much house can you afford in ${c.name}?`,
    intro: `The most a buyer qualifies for in ${c.name} under the mortgage stress test, with ${c.name}'s ${PROPERTY_TAX_RATES_YEAR} property tax rate of ${rate(r)} built in. Enter household income, debts and the down payment saved.`,
    maxPrice: max,
  };
}

/** How the city's tax rate moves the income needed, against the Ontario median. */
export function taxEffect(c: AffordabilityCity) {
  const here = cityIncomeNeeded(c, AFFORD_EXAMPLE_PRICE);
  const median = cityIncomeNeeded(c, AFFORD_EXAMPLE_PRICE, ONTARIO_MEDIAN_TAX_RATE);
  return { here, median, diff: here - median };
}

export function affordabilityNotes(c: AffordabilityCity) {
  const r = cityTaxRate(c);
  const t = taxEffect(c);
  const yearlyTax = AFFORD_EXAMPLE_PRICE * r;
  const lower = t.diff < 0;
  return [
    `${c.name}'s ${PROPERTY_TAX_RATES_YEAR} total residential property tax rate is ${rate(r)} of the assessed value, about ${money(yearlyTax)} a year on a ${money(AFFORD_EXAMPLE_PRICE)} home. Lenders count it in your housing costs.`,
    Math.abs(t.diff) < 500
      ? `That's close to the Ontario median of ${rate(ONTARIO_MEDIAN_TAX_RATE)}, so it barely changes what you qualify for.`
      : `That's ${lower ? "below" : "above"} the Ontario median of ${rate(ONTARIO_MEDIAN_TAX_RATE)}: to buy a ${money(AFFORD_EXAMPLE_PRICE)} home here you need about ${money(Math.abs(t.diff))} ${lower ? "less" : "more"} household income than at the median rate.`,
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
      a: `Yes. Lenders count property tax in the 39% housing limit, so a higher rate leaves less room for the mortgage payment. ${c.name}'s ${PROPERTY_TAX_RATES_YEAR} rate is ${rate(cityTaxRate(c))}.`,
    },
    {
      q: "What is the mortgage stress test?",
      a: "Lenders check you could afford the payment at a higher rate than you'll pay: the greater of 5.25% or your contract rate plus 2 percentage points. It applies to new mortgages from federally regulated lenders, insured or not.",
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  ];
}
