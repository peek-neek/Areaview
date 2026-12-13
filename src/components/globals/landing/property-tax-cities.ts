// Property tax pages for Ontario's larger cities
// (/tools/property-tax-calculator/<slug>). Each uses the city's 2025 total
// residential rate on file (src/lib/finance/property-tax-rates.ts), the
// same rate the calculator opens on, so the page and the calculator agree.
// The cities are the affordability pages' list: the largest, each with a
// rate on file, so no page guesses.
import {
  ONTARIO_MEDIAN_TAX_RATE,
  PROPERTY_TAX_RATES,
  PROPERTY_TAX_RATES_YEAR,
} from "@/lib/finance/property-tax-rates";
import {
  AFFORDABILITY_CITIES,
  type AffordabilityCity,
  cityTaxRate,
} from "./affordability-cities";
import { money, rate } from "./ltt-places";

export type PropertyTaxCity = AffordabilityCity;

export const PROPERTY_TAX_CITIES: PropertyTaxCity[] = AFFORDABILITY_CITIES;

export const propertyTaxCityBySlug = (slug: string) =>
  PROPERTY_TAX_CITIES.find((c) => c.slug === slug);

export const propertyTaxCityPath = (c: PropertyTaxCity) =>
  `/tools/property-tax-calculator/${c.slug}`;

/** Assessed values for the worked table. */
export const TAX_VALUES = [400_000, 600_000, 800_000, 1_000_000, 1_250_000, 1_500_000];
/** The value the copy quotes. */
export const TAX_EXAMPLE_VALUE = 800_000;

const ALL_RATES = Object.values(PROPERTY_TAX_RATES).sort((a, b) => a - b);
export const MUNICIPALITY_COUNT = ALL_RATES.length;

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** 1 = the lowest rate of every Ontario municipality on file. */
export function taxRank(c: PropertyTaxCity) {
  return ALL_RATES.indexOf(cityTaxRate(c)) + 1;
}

/** "the 12th lowest of 128", or "the 5th highest" past the middle. */
export function rankPhrase(c: PropertyTaxCity) {
  const rank = taxRank(c);
  const fromTop = MUNICIPALITY_COUNT - rank + 1;
  return rank <= fromTop
    ? `the ${rank === 1 ? "" : `${ordinal(rank)} `}lowest of ${MUNICIPALITY_COUNT}`
    : `the ${fromTop === 1 ? "" : `${ordinal(fromTop)} `}highest of ${MUNICIPALITY_COUNT}`;
}

/** The larger cities in the same region (this one included), lowest rate first. */
export function regionPeers(c: PropertyTaxCity) {
  return PROPERTY_TAX_CITIES.filter((p) => p.region === c.region).sort(
    (a, b) => cityTaxRate(a) - cityTaxRate(b),
  );
}

export function propertyTaxCopy(c: PropertyTaxCity) {
  const r = cityTaxRate(c);
  const yearly = TAX_EXAMPLE_VALUE * r;
  return {
    /** Under 60 characters with " | Areaview" left off. */
    metaTitle: `${c.name} Property Tax Calculator (${PROPERTY_TAX_RATES_YEAR} Rate)`,
    metaDescription: `Estimate property tax in ${c.name}: the ${PROPERTY_TAX_RATES_YEAR} total residential rate is ${rate(r)}, about ${money(yearly)} a year on a home assessed at ${money(TAX_EXAMPLE_VALUE)}. Free calculator with ${c.name}'s rate built in.`,
    h1: `${c.name} property tax calculator`,
    intro: `Work out the yearly property tax on a home in ${c.name}. The city's ${PROPERTY_TAX_RATES_YEAR} total residential rate of ${rate(r)} is built in: enter the assessed value to see the yearly and monthly bill.`,
  };
}

export function propertyTaxNotes(c: PropertyTaxCity) {
  const r = cityTaxRate(c);
  const yearly = TAX_EXAMPLE_VALUE * r;
  const vsMedian = (r - ONTARIO_MEDIAN_TAX_RATE) * TAX_EXAMPLE_VALUE;
  return [
    `${c.name}'s ${PROPERTY_TAX_RATES_YEAR} total residential rate is ${rate(r)} of the assessed value: about ${money(yearly)} a year, or ${money(yearly / 12)} a month, on a home assessed at ${money(TAX_EXAMPLE_VALUE)}.`,
    Math.abs(vsMedian) < 100
      ? `That's close to the Ontario median of ${rate(ONTARIO_MEDIAN_TAX_RATE)}, and ${rankPhrase(c)} municipalities on file.`
      : `That's ${vsMedian < 0 ? "below" : "above"} the Ontario median of ${rate(ONTARIO_MEDIAN_TAX_RATE)}, ${money(Math.abs(vsMedian))} a year ${vsMedian < 0 ? "less" : "more"} on the same home, and ${rankPhrase(c)} municipalities on file.`,
    "The rate combines the municipal rate (upper and lower tier where there are two) and Ontario's education rate, so it's the whole bill.",
    "The bill is worked out on the assessed value from MPAC, not the price you pay. The assessment is often lower than the price, so the bill is too.",
    `Rates: BMA Management Consulting's ${PROPERTY_TAX_RATES_YEAR} Municipal Study. Your tax bill is final.`,
  ];
}

export function propertyTaxFaqs(c: PropertyTaxCity, estimateAnswer: string) {
  const r = cityTaxRate(c);
  const peers = regionPeers(c);
  const lowest = peers[0];
  const highest = peers.at(-1)!;
  return [
    {
      q: `How much is property tax in ${c.name}?`,
      a: `About ${money(TAX_EXAMPLE_VALUE * r)} a year on a home assessed at ${money(TAX_EXAMPLE_VALUE)}, at ${c.name}'s ${PROPERTY_TAX_RATES_YEAR} total residential rate of ${rate(r)}. On ${money(500_000)} it's about ${money(500_000 * r)}. Enter your home's assessed value in the calculator above.`,
    },
    {
      q: `Is ${c.name}'s property tax rate high or low?`,
      a: `${rate(r)} is ${rankPhrase(c)} Ontario municipalities on file; the median is ${rate(ONTARIO_MEDIAN_TAX_RATE)}.${
        peers.length > 1
          ? ` Of the larger cities in ${c.region}, ${lowest.name} has the lowest rate (${rate(cityTaxRate(lowest))}) and ${highest.name} the highest (${rate(cityTaxRate(highest))}).`
          : ""
      } A lower rate doesn't always mean a lower bill: home values differ too.`,
    },
    {
      q: `How is property tax calculated in ${c.name}?`,
      a: `The home's assessed value from MPAC times the total residential rate, which includes the city's rate${c.municipality === "Toronto" ? "" : " (and the region's or county's, where there is one)"} and Ontario's education rate.`,
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  ];
}
