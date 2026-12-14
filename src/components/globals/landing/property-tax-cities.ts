// Property tax pages for Canada's larger cities
// (/tools/property-tax-calculator/<slug>). Each uses the city's total
// residential rate on file (src/lib/finance/property-tax-rates.ts: Ontario's
// 2025 rates, 2026 elsewhere), the same rate the calculator opens on, so the
// page and the calculator agree.
// The cities are the affordability pages' list: the largest, each with a
// rate on file, so no page guesses.
import { PROPERTY_TAX_RATES } from "@/lib/finance/property-tax-rates";
import {
  AFFORDABILITY_CITIES,
  type AffordabilityCity,
  cityTax,
  cityTaxRate,
  taxReference,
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

const ONTARIO_RATES = Object.values(PROPERTY_TAX_RATES).sort((a, b) => a - b);
export const MUNICIPALITY_COUNT = ONTARIO_RATES.length;
const OTHER_RATES = PROPERTY_TAX_CITIES.filter((c) => c.province !== "ON")
  .map(cityTaxRate)
  .sort((a, b) => a - b);

/** Ontario: every municipality on file. Elsewhere: the larger cities outside Ontario. */
const rankPool = (c: PropertyTaxCity) =>
  c.province === "ON"
    ? { rates: ONTARIO_RATES, of: "Ontario municipalities on file" }
    : { rates: OTHER_RATES, of: "larger cities outside Ontario on file" };

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** 1 = the lowest rate in the city's comparison pool. */
export function taxRank(c: PropertyTaxCity) {
  return rankPool(c).rates.indexOf(cityTaxRate(c)) + 1;
}

/** "the 12th lowest of 128 Ontario municipalities on file", or "the 5th highest of …". */
export function rankPhrase(c: PropertyTaxCity) {
  const { rates, of } = rankPool(c);
  const rank = taxRank(c);
  const fromTop = rates.length - rank + 1;
  return rank <= fromTop
    ? `the ${rank === 1 ? "" : `${ordinal(rank)} `}lowest of the ${rates.length} ${of}`
    : `the ${fromTop === 1 ? "" : `${ordinal(fromTop)} `}highest of the ${rates.length} ${of}`;
}

/** How the rate is made up, by province. */
const MAKEUP: Partial<Record<PropertyTaxCity["province"], string>> = {
  ON: "The rate combines the municipal rate (upper and lower tier where there are two) and Ontario's education rate, so it's the whole bill.",
  BC: "The rate adds up every levy on a BC tax notice: the city's, the provincial school tax, the regional district, TransLink where it applies, BC Assessment and the Municipal Finance Authority.",
  AB: "The rate combines the city's municipal rate and Alberta's education property tax, so it's the whole bill.",
  SK: "Saskatchewan taxes homes on 80% of their assessed value; the rate here is already a share of the full value, with the city, library and education mill rates included.",
  MB: "Manitoba taxes homes on 45% of their assessed value; the rate here is already a share of the full value, with the city's and the school division's mill rates included.",
  QC: "The rate combines the city's property tax rates and Québec's school tax, which is set province-wide; water and garbage may be billed separately.",
  NB: "New Brunswick owner-occupied homes pay only the municipal rate; rental property also pays the provincial rate.",
  NS: "The rate adds Halifax's urban general rate, the provincial education and assessment rates and the area rates most urban homes pay.",
  PE: "The rate adds the city's rate to the provincial rate, less the provincial tax credit for PEI residents.",
  NL: "St. John's sets one residential mill rate for homes with water and sewer; a flat water tax is billed on top.",
};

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
    metaTitle: `${c.name} Property Tax Calculator (${cityTax(c).year} Rate)`,
    metaDescription: `Estimate property tax in ${c.name}: the ${cityTax(c).year} total residential rate is ${rate(r)}, about ${money(yearly)} a year on a home assessed at ${money(TAX_EXAMPLE_VALUE)}. Free calculator with ${c.name}'s rate built in.`,
    h1: `${c.name} property tax calculator`,
    intro: `Work out the yearly property tax on a home in ${c.name}. The city's ${cityTax(c).year} total residential rate of ${rate(r)} is built in: enter the assessed value to see the yearly and monthly bill.`,
  };
}

export function propertyTaxNotes(c: PropertyTaxCity) {
  const r = cityTaxRate(c);
  const { year, note } = cityTax(c);
  const ref = taxReference(c);
  const yearly = TAX_EXAMPLE_VALUE * r;
  const vsMedian = (r - ref.rate) * TAX_EXAMPLE_VALUE;
  const ontario = c.province === "ON";
  return [
    `${c.name}'s ${year} total residential rate is ${rate(r)} of the assessed value: about ${money(yearly)} a year, or ${money(yearly / 12)} a month, on a home assessed at ${money(TAX_EXAMPLE_VALUE)}.${note ? ` ${note}` : ""}`,
    Math.abs(vsMedian) < 100
      ? `That's close to ${ref.label} (${rate(ref.rate)}), and ${rankPhrase(c)}.`
      : `That's ${vsMedian < 0 ? "below" : "above"} ${ref.label} (${rate(ref.rate)}), ${money(Math.abs(vsMedian))} a year ${vsMedian < 0 ? "less" : "more"} on the same home, and ${rankPhrase(c)}.`,
    MAKEUP[c.province] ?? "The rate combines the municipal rate and the school or provincial rate, so it's the whole bill.",
    ontario
      ? "The bill is worked out on the assessed value from MPAC, not the price you pay. The assessment is often lower than the price, so the bill is too."
      : `The bill is worked out on the assessed value from ${c.assessor}, not the price you pay. Assessments trail the market, so the two can differ.`,
    ontario
      ? `Rates: BMA Management Consulting's ${year} Municipal Study. Your tax bill is final.`
      : `Rate: ${c.name}'s ${year} tax rates, with the provincial or school portion. Your tax bill is final.`,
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
      a: `About ${money(TAX_EXAMPLE_VALUE * r)} a year on a home assessed at ${money(TAX_EXAMPLE_VALUE)}, at ${c.name}'s ${cityTax(c).year} total residential rate of ${rate(r)}. On ${money(500_000)} it's about ${money(500_000 * r)}. Enter your home's assessed value in the calculator above.`,
    },
    {
      q: `Is ${c.name}'s property tax rate high or low?`,
      a: `${rate(r)} is ${rankPhrase(c)}; ${taxReference(c).label} is ${rate(taxReference(c).rate)}.${
        peers.length > 1
          ? ` Of the larger cities in ${c.region}, ${lowest.name} has the lowest rate (${rate(cityTaxRate(lowest))}) and ${highest.name} the highest (${rate(cityTaxRate(highest))}).`
          : ""
      } A lower rate doesn't always mean a lower bill: home values differ too.`,
    },
    {
      q: `How is property tax calculated in ${c.name}?`,
      a:
        c.province === "ON"
          ? `The home's assessed value from MPAC times the total residential rate, which includes the city's rate${c.municipality === "Toronto" ? "" : " (and the region's or county's, where there is one)"} and Ontario's education rate.`
          : `The home's assessed value from ${c.assessor} times the total residential rate. ${MAKEUP[c.province] ?? ""}`.trim(),
    },
    { q: "Is this financial advice?", a: estimateAnswer },
  ];
}
