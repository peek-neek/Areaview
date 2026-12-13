// Average rent pages for Canada's metro areas
// (/tools/rental-property-calculator/<slug>). Every figure comes from CMHC's
// Rental Market Survey (src/lib/finance/cmhc-rents.ts), the same table the
// reports start their rental calculators from, so the page, the calculator
// and an analysis of a home in the city agree.
import { CMHC_RENT_YEAR, CMHC_RENTS } from "@/lib/finance/cmhc-rents";
import { type RentUnit, RENT_UNITS } from "@/lib/finance/market-rent";
import { type Province, PROVINCE_NAMES } from "@/lib/finance/provinces";
import { normalize } from "@/lib/text-search";
import { money } from "./ltt-places";

/**
 * Census agglomerations that became metropolitan areas in 2021 (still coded as
 * agglomerations in CMHC's table). Belleville (c522) has no published rents.
 */
const NEWER_METROS = new Set(["c810", "c830", "c925", "c938", "c930", "c320", "c522", "c447"]);

/** Names people search for, where the census name differs. */
const DISPLAY_NAMES: Record<string, string> = { "c421": "Québec City" };

export type RentCity = {
  slug: string;
  key: string;
  name: string;
  province: Province;
  provinceName: string;
  rents: Record<RentUnit, number | null>;
};

const slugify = (name: string) =>
  normalize(name)
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const RENT_CITIES: RentCity[] = CMHC_RENTS.filter(
  (r) => (r[7] || NEWER_METROS.has(r[0])) && r[4] != null && r[5] != null,
)
  .map((r) => {
    const name = DISPLAY_NAMES[r[0]] ?? r[1];
    const province = r[2] as Province;
    return {
      slug: slugify(name),
      key: r[0],
      name,
      province,
      provinceName: PROVINCE_NAMES[province],
      rents: { bachelor: r[3], one: r[4], two: r[5], three: r[6] },
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "en-CA"));

export const rentCityBySlug = (slug: string) => RENT_CITIES.find((c) => c.slug === slug);

export const rentCityPath = (c: RentCity) => `/tools/rental-property-calculator/${c.slug}`;

/** Two bedrooms is published for every page (filtered above). */
export const twoBed = (c: RentCity) => c.rents.two!;

/** Most expensive first, by the 2-bedroom average. */
const BY_RENT = [...RENT_CITIES].sort((a, b) => twoBed(b) - twoBed(a));

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

/** "the 3rd most expensive of 41", or "the 2nd least expensive" past the middle. */
export function rentRankPhrase(c: RentCity) {
  const rank = BY_RENT.indexOf(c) + 1;
  const n = BY_RENT.length;
  const fromBottom = n - rank + 1;
  return rank <= fromBottom
    ? `the ${rank === 1 ? "" : `${ordinal(rank)} `}most expensive of ${n}`
    : `the ${fromBottom === 1 ? "" : `${ordinal(fromBottom)} `}least expensive of ${n}`;
}

/** The other metro areas in the province (this one included), most expensive first. */
export const provincePeers = (c: RentCity) => BY_RENT.filter((p) => p.province === c.province);

/** Income at which rent takes 30% of gross pay, the usual affordability line. */
export const AFFORDABLE_SHARE = 0.3;
export const incomeToRent = (rent: number) => (rent * 12) / AFFORDABLE_SHARE;

export const RENT_ROWS = RENT_UNITS.map((u) => ({ id: u.id, label: u.label }));

export function rentCopy(c: RentCity) {
  const two = twoBed(c);
  const one = c.rents.one!;
  return {
    h1: `Average rent in ${c.name}`,
    metaTitle: `Average Rent in ${c.name} (${CMHC_RENT_YEAR}): 1, 2 and 3 Bedroom`,
    metaDescription: `The average 2-bedroom in ${c.name} rents for ${money(two)} a month and a 1-bedroom for ${money(one)} (CMHC, October ${CMHC_RENT_YEAR}). See rents by size, the income you need, and whether a rental there cash flows.`,
    intro: `A 2-bedroom in ${c.name} averages ${money(two)} a month, ${rentRankPhrase(c)} metro areas CMHC surveys. Below are rents by size and the income each takes; the calculator starts from the 2-bedroom rent so you can see whether a rental here pays.`,
  };
}

const PROVINCE_RULES: Partial<Record<Province, string>> = {
  ON: "Ontario caps yearly increases for sitting tenants at a guideline set each year, but units first occupied after November 15, 2018 are exempt, and rent can be reset between tenants.",
  BC: "British Columbia caps yearly increases for sitting tenants at a limit set each year; rent can be reset between tenants.",
  QC: "In Quebec, the Tribunal administratif du logement publishes recommended increases each year, and a tenant can refuse an increase, in which case the landlord can ask the tribunal to set it.",
  AB: "Alberta has no cap on the size of an increase, but rent can only go up once every 12 months, with three months' written notice.",
};

export function rentNotes(c: RentCity): string[] {
  return [
    `CMHC surveys purpose-built rental buildings (apartments and row houses with three or more rental units) every October. These are average rents paid by current tenants in ${c.name}.`,
    "Averages include long-time tenants on older rents, so a home listed for rent today usually asks more. Check current listings before you count on a figure.",
    "Condos and houses rented by their owners aren't in the survey. Houses usually rent for more than apartments of the same size.",
    `By the common rule of rent at no more than 30% of gross income, a ${c.name} 2-bedroom takes a household income of about ${money(incomeToRent(twoBed(c)))}.`,
    PROVINCE_RULES[c.province] ??
      `${c.provinceName} sets its own rules on how often and how much rent can rise; check them before you plan on an increase.`,
  ];
}

export function rentFaqs(c: RentCity, estimate: string) {
  const r = c.rents;
  const sizes = RENT_UNITS.filter((u) => r[u.id] != null)
    .map((u) => `${u.label.toLowerCase()} ${money(r[u.id]!)}`)
    .join(", ");
  return [
    {
      q: `What is the average rent in ${c.name}?`,
      a: `In CMHC's October ${CMHC_RENT_YEAR} survey, average monthly rents in ${c.name}'s purpose-built rental buildings were: ${sizes}. A home newly listed for rent usually asks more than the average.`,
    },
    {
      q: `How much do you need to earn to rent in ${c.name}?`,
      a: `Keeping rent to 30% of gross income, an average 1-bedroom (${money(r.one!)}) takes about ${money(incomeToRent(r.one!))} a year and an average 2-bedroom (${money(twoBed(c))}) about ${money(incomeToRent(twoBed(c)))}. Landlords often ask for income of about three times the rent.`,
    },
    {
      q: "Why are rents on listing sites higher than these averages?",
      a: "The survey averages every occupied unit, including tenants who moved in years ago at lower rents. Rent for a new lease reflects today's market, so it's usually higher, especially where vacancy is low.",
    },
    {
      q: `Does a rental property in ${c.name} cash flow?`,
      a: `It depends on the price, the down payment and the rate more than the rent. Put the price in the calculator above: it starts from ${c.name}'s average 2-bedroom rent and takes off vacancy, maintenance, tax, insurance and the mortgage. If the cash flow is negative, it shows the rent at which it would break even.`,
    },
    { q: "Is this financial advice?", a: estimate },
  ];
}
