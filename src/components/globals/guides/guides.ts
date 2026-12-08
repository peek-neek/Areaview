// Guides (/guides/<slug>): written answers to the questions agents and
// buyers search for, each pointing to the calculator or report that
// finishes the job. Bodies are Markdown (GFM tables, internal links).
// Comparison tables are built from the calculators' own functions, so a
// guide can't disagree with the pages it links to. Keep every claim in step
// with src/lib/compliance.ts, src/lib/market-score.ts and src/lib/finance.
import {
  AFFORD_DOWN,
  AFFORDABILITY_CITIES,
  affordabilityCityPath,
  cityIncomeNeeded,
  cityMaxPrice,
  cityTaxRate,
} from "@/components/globals/landing/affordability-cities";
import {
  CLOSING_EXAMPLE,
  CLOSING_PLACES,
  closingPlacePath,
  placeClosing,
} from "@/components/globals/landing/closing-places";
import { COMMISSION_PLACES, commissionPlacePath } from "@/components/globals/landing/commission-places";
import { LTT_PLACES, lttPlacePath, money, placeTax, rate } from "@/components/globals/landing/ltt-places";
import { DEFAULTS } from "@/lib/finance/defaults";
import { ONTARIO_MEDIAN_TAX_RATE, PROPERTY_TAX_RATES_YEAR } from "@/lib/finance/property-tax-rates";

export type Guide = {
  slug: string;
  /** Under 60 characters with " | Areaview" left off. */
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** The answer in two or three sentences, shown under the heading. */
  lede: string;
  /** ISO date; shown as "Updated" and used as dateModified. */
  updated: string;
  /** Short label for cards and the menu. */
  label: string;
  readMinutes: number;
  sections: { id: string; heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  related: { href: string; label: string }[];
};

const table = (head: string[], rows: string[][]) =>
  [
    `| ${head.join(" | ")} |`,
    `| ${head.map((_, i) => (i === 0 ? "---" : "---:")).join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");

const UPDATED = "2026-12-05";

// ---------------------------------------------------------------------------
// Comparison tables, worked out with the calculators' rules
// ---------------------------------------------------------------------------

const lttTable = table(
  ["Province or city", "Charge", "On $500,000", "On $800,000", "First-time buyer, $800,000"],
  LTT_PLACES.map((p) => [
    `[${p.name}](${lttPlacePath(p)})`,
    p.taxName,
    money(placeTax(p, 500_000, false).total),
    money(placeTax(p, 800_000, false).total),
    money(placeTax(p, 800_000, true).total),
  ]),
);

const closingRows = CLOSING_PLACES.map((p) => ({ p, r: placeClosing(p, CLOSING_EXAMPLE) })).sort(
  (a, b) => b.r.closingCosts - a.r.closingCosts,
);
const closingTable = table(
  ["Province or city", "Closing costs", "Share of price", "Cash to close (20% down)"],
  closingRows.map(({ p, r }) => [
    `[${p.name}](${closingPlacePath(p)})`,
    money(r.closingCosts),
    `${(r.closingCostShare * 100).toFixed(1)}%`,
    money(r.cashToClose),
  ]),
);
const priciest = closingRows[0];
const cheapest = closingRows.at(-1)!;

const cityRows = AFFORDABILITY_CITIES.map((c) => ({
  c,
  rate: cityTaxRate(c),
  need: cityIncomeNeeded(c, 1_000_000),
  max: cityMaxPrice(c, DEFAULTS.income).price,
})).sort((a, b) => a.need - b.need);
const cityTable = table(
  ["City", `Property tax (${PROPERTY_TAX_RATES_YEAR})`, "Income for $1,000,000", `Most on ${money(DEFAULTS.income)}`],
  cityRows.map((x) => [`[${x.c.name}](${affordabilityCityPath(x.c)})`, rate(x.rate), money(x.need), money(x.max)]),
);
const lowCity = cityRows[0];
const highCity = cityRows.at(-1)!;

// ---------------------------------------------------------------------------
// The guides
// ---------------------------------------------------------------------------

export const GUIDES: Guide[] = [
  {
    slug: "closing-costs-canada",
    label: "Closing costs by province",
    metaTitle: "Closing Costs in Canada by Province, Compared",
    metaDescription: `What buyers pay to close in every province and territory, worked out on an ${money(CLOSING_EXAMPLE)} home: land transfer tax, legal fees, title insurance and more, from ${money(cheapest.r.closingCosts)} to ${money(priciest.r.closingCosts)}.`,
    h1: "Closing costs in Canada, province by province",
    lede: `On an ${money(CLOSING_EXAMPLE)} home, closing costs range from about ${money(cheapest.r.closingCosts)} in ${cheapest.p.name} to ${money(priciest.r.closingCosts)} in ${priciest.p.name}, on top of the down payment. Land transfer tax makes almost all of the difference.`,
    updated: UPDATED,
    readMinutes: 5,
    sections: [
      {
        id: "compared",
        heading: "Closing costs on an $800,000 home, compared",
        body: `Every figure uses the same starting costs (legal fees, title insurance, a home inspection and moving) and each place's own transfer tax and sales tax on legal fees. Click a place for its full breakdown and a calculator.\n\n${closingTable}\n\nThe buyer is not a first-time buyer and the home has one single-family residence. Change either in the calculator on each page.`,
      },
      {
        id: "what-counts",
        heading: "What counts as a closing cost",
        body: [
          "- **Land transfer tax**, or the land titles fee where there's no tax. It's the biggest cost almost everywhere, and Toronto and Montréal add a municipal tax on top.",
          "- **Legal fees and disbursements**, plus sales tax on them. In Quebec a notary does this work.",
          "- **Title insurance**, a one-time premium that protects against title problems.",
          "- **Home inspection** and, if the lender doesn't cover it, an **appraisal**.",
          "- **Adjustments**: the seller's prepaid property tax and utilities, reimbursed for the days after closing.",
          "- **Tax on mortgage insurance** in Ontario, Quebec and Saskatchewan when the buyer puts down less than 20%. The premium itself goes on the mortgage, but the tax is due in cash.",
          "- **Condo documents** (status or estoppel certificate) for a condo, and moving.",
        ].join("\n"),
      },
      {
        id: "why-it-varies",
        heading: "Why it varies so much",
        body: `Alberta, Saskatchewan and Newfoundland and Labrador charge land titles or registration fees instead of a land transfer tax, so closing there costs a few thousand dollars. Ontario, BC and Quebec charge a tax in bands that climbs with the price, and buyers in Toronto pay both Ontario's tax and Toronto's. See every rate in the [land transfer tax guide](/guides/land-transfer-tax-canada).\n\nFirst-time buyers get relief on the transfer tax in several provinces, which can cut thousands from the total.`,
      },
      {
        id: "plan",
        heading: "How much to set aside",
        body: "Lenders want to see that you have money for closing costs as well as the down payment, often about 1.5% of the price, and in the provinces with a land transfer tax the real figure is usually higher. Work out your own number in the [closing costs calculator](/tools/closing-costs-calculator) before you make an offer.",
      },
    ],
    faqs: [
      {
        q: "Where are closing costs highest in Canada?",
        a: `${priciest.p.name}: about ${money(priciest.r.closingCosts)} on an ${money(CLOSING_EXAMPLE)} home, mostly transfer tax. They're lowest in ${cheapest.p.name}, about ${money(cheapest.r.closingCosts)}.`,
      },
      {
        q: "Can closing costs go on the mortgage?",
        a: "No. They're paid in cash on closing, and the lender checks you have the money before approving the mortgage.",
      },
      {
        q: "Does the seller pay any closing costs?",
        a: "The seller pays their own legal fees, the real estate commission and any mortgage discharge or penalty. Transfer tax is the buyer's.",
      },
    ],
    related: [
      { href: "/tools/closing-costs-calculator", label: "Closing costs calculator" },
      { href: "/guides/land-transfer-tax-canada", label: "Land transfer tax in every province" },
      { href: "/tools/mortgage-affordability-calculator", label: "Mortgage affordability calculator" },
    ],
  },

  {
    slug: "land-transfer-tax-canada",
    label: "Land transfer tax by province",
    metaTitle: "Land Transfer Tax in Canada: Every Province Compared",
    metaDescription:
      "Land transfer tax in every Canadian province and territory on $500,000 and $800,000 homes, with first-time buyer relief, Toronto and Montréal's municipal tax, and the provinces that charge a fee instead.",
    h1: "Land transfer tax in every Canadian province",
    lede: "Most provinces charge a land transfer tax when you buy a home, in bands that rise with the price. Alberta, Saskatchewan, Newfoundland and Labrador and the territories charge a much smaller land titles or registration fee instead, and Toronto and Montréal add a municipal tax.",
    updated: UPDATED,
    readMinutes: 4,
    sections: [
      {
        id: "compared",
        heading: "What you pay in each province",
        body: `Worked out with the rules our calculator uses, for a home with one single-family residence. Click a place for its rate table and calculator.\n\n${lttTable}`,
      },
      {
        id: "bands",
        heading: "How the bands work",
        body: "A banded tax charges each rate only on the part of the price inside its band, like income tax. Moving into a higher band doesn't raise the tax on the whole price, only on the dollars above the threshold.",
      },
      {
        id: "first-time",
        heading: "First-time buyer relief",
        body: "Ontario refunds up to $4,000 of its tax to first-time buyers, and Toronto adds its own rebate. BC exempts first-time buyers on part or all of the price below its thresholds. Quebec, Montréal and PEI have their own relief. Each province page explains who qualifies.",
      },
      {
        id: "toronto-montreal",
        heading: "Toronto and Montréal",
        body: `Buyers in the City of Toronto pay Ontario's tax and Toronto's municipal land transfer tax, so the total is roughly double. Montréal sets its own higher bands for the welcome tax. See [Toronto](${lttPlacePath(LTT_PLACES.find((p) => p.slug === "toronto")!)}) and [Montréal](${lttPlacePath(LTT_PLACES.find((p) => p.slug === "montreal")!)}).`,
      },
    ],
    faqs: [
      {
        q: "Which provinces have no land transfer tax?",
        a: "Alberta, Saskatchewan and Newfoundland and Labrador, and the three territories, charge land titles or registration fees instead. In Nova Scotia the deed transfer tax is set by each municipality.",
      },
      {
        q: "Is land transfer tax paid on closing?",
        a: "Yes, through the buyer's lawyer, everywhere except Quebec, where the municipality bills the welcome tax a few months after the sale.",
      },
    ],
    related: [
      { href: "/tools/land-transfer-tax-calculator", label: "Land transfer tax calculator" },
      { href: "/guides/closing-costs-canada", label: "Closing costs by province" },
    ],
  },

  {
    slug: "how-much-house-can-i-afford-ontario",
    label: "Affordability in Ontario's cities",
    metaTitle: "How Much House Can I Afford in Ontario? City by City",
    metaDescription: `The household income needed for a $1,000,000 home in ${AFFORDABILITY_CITIES.length} Ontario cities, from ${money(lowCity.need)} in ${lowCity.c.name} to ${money(highCity.need)} in ${highCity.c.name}, with each city's ${PROPERTY_TAX_RATES_YEAR} property tax rate and the stress test.`,
    h1: "How much house can you afford in Ontario's cities?",
    lede: `The same $1,000,000 home needs about ${money(lowCity.need)} of household income in ${lowCity.c.name} and ${money(highCity.need)} in ${highCity.c.name}. The difference is property tax, which lenders count against the same 39% limit as your mortgage payment.`,
    updated: UPDATED,
    readMinutes: 5,
    sections: [
      {
        id: "compared",
        heading: "Income needed, city by city",
        body: `Income needed assumes 20% down, a ${rate(DEFAULTS.rate)} rate over ${DEFAULTS.amortization} years stress-tested, ${money(DEFAULTS.heating)} a month of heating and no other debts. The last column is the most a household earning ${money(DEFAULTS.income)} qualifies for with ${money(AFFORD_DOWN)} down and ${money(DEFAULTS.monthlyDebts)} a month of other debts.\n\n${cityTable}\n\nProperty tax rates are each city's ${PROPERTY_TAX_RATES_YEAR} total residential rate (municipal and education). The Ontario median is ${rate(ONTARIO_MEDIAN_TAX_RATE)}.`,
      },
      {
        id: "stress-test",
        heading: "How lenders work out what you can afford",
        body: [
          "1. **The stress test.** You qualify at the higher of 5.25% or your contract rate plus 2%, not the rate you'll actually pay.",
          "2. **Gross debt service (GDS).** The stress-tested payment, property tax, heating and half of any condo fee can be up to 39% of gross household income.",
          "3. **Total debt service (TDS).** Add car loans, card and line of credit payments: up to 44%.",
          "4. **The down payment.** At least 5% of the first $500,000 and 10% of the rest; 20% from $1.5 million. Under 20% down, mortgage default insurance is added to the loan.",
        ].join("\n"),
      },
      {
        id: "why-tax-matters",
        heading: "Why property tax moves the number",
        body: "Property tax sits inside the 39% limit, so every dollar of tax is a dollar less for the mortgage payment. Cities in York and Halton regions have some of Ontario's lowest rates, while many cities in Southwestern and Northern Ontario are well above the median. On a $1,000,000 home the gap between the lowest and highest rate here is several thousand dollars a year.",
      },
    ],
    faqs: [
      {
        q: "How much income do I need for a $1 million home in Ontario?",
        a: `Between about ${money(lowCity.need)} and ${money(highCity.need)} of household income with 20% down, depending on the city's property tax. See the table for each city.`,
      },
      {
        q: "Does the stress test apply to everyone?",
        a: "It applies to new mortgages from federally regulated lenders, insured or not. Some credit unions regulated by the province set their own rules.",
      },
    ],
    related: [
      { href: "/tools/mortgage-affordability-calculator", label: "Mortgage affordability calculator" },
      { href: "/guides/closing-costs-canada", label: "Closing costs by province" },
    ],
  },

  {
    slug: "real-estate-listing-description",
    label: "Writing a compliant listing description",
    metaTitle: "How to Write a Compliant Listing Description in Canada",
    metaDescription:
      "Write MLS listing copy that sells without breaking human rights law or your regulator's advertising rules: what to say, the phrases to avoid, and better wording for each.",
    h1: "How to write a listing description that sells and stays compliant",
    lede: "Describe the home and what's around it, never who should live there, and only claim what you can prove. Most compliance problems in listing copy come from a handful of common phrases, each with an easy, more specific replacement.",
    updated: UPDATED,
    readMinutes: 6,
    sections: [
      {
        id: "rules",
        heading: "The two sets of rules",
        body: "**Human rights law.** Every province's human rights code forbids housing advertising that discriminates on protected grounds such as family status, age, religion, ethnic origin and disability. In a listing, that usually shows up as saying who the home is *for*.\n\n**Your regulator's advertising rules.** RECO in Ontario, BCFSA in BC, RECA in Alberta, OACIQ in Quebec and the other provincial regulators all require advertising to be accurate and not misleading. A claim you can't back up, such as a guarantee about safety or schools, is a problem even when it's meant kindly.",
      },
      {
        id: "avoid",
        heading: "Phrases to avoid, and what to write instead",
        body: table(
          ["Avoid", "Why", "Write instead"],
          [
            ["\"Perfect for a young family\"", "Says who the home suits by family status", "\"Three bedrooms upstairs and a fenced yard\""],
            ["\"Family-friendly neighbourhood\"", "Implies the area is for families", "\"Two parks and an elementary school within a 10-minute walk\""],
            ["\"Ideal for retirees\" or \"adult lifestyle\"", "Targets buyers by age", "\"Main-floor primary bedroom and no stairs to the entrance\""],
            ["\"Steps to St. Mary's Church\"", "Singling out one place of worship can signal a preferred faith", "\"Places of worship nearby\", or leave it out"],
            ["\"Safe, quiet street\"", "A safety claim you can't guarantee", "\"A crescent with no through traffic\""],
            ["\"Top-ranked school district\"", "Ranks schools; catchments change", "\"Elementary school a 6-minute walk away; confirm the catchment with the board\""],
            ["\"Best value in the area\", \"won't last\"", "A superlative or promise you can't prove", "The price per square foot, or the feature that makes it good value"],
          ],
        ),
      },
      {
        id: "structure",
        heading: "A structure that works",
        body: [
          "1. **Open with the one fact that sets it apart**: the lot, the renovation, the view, the commute.",
          "2. **Give the layout in numbers**: bedrooms and bathrooms by floor, the size of the main rooms, parking.",
          "3. **Name what's nearby with travel times**: groceries, transit, parks and the commute downtown, measured, not \"close to everything\".",
          "4. **List the updates with years**: roof 2022, furnace 2021.",
          "5. **Close with what to do next**: the showing times or the offer date.",
          "",
          "Check your board's character limit for the public remarks before you write, and cut adjectives before facts.",
        ].join("\n"),
      },
      {
        id: "describe-places",
        heading: "Describe places, not people",
        body: "The safest and most persuasive copy sticks to facts a buyer can check: distances, travel times, room sizes, the year of an update. That's also how [Areaview analyses](/) write listing copy: every address gets copy built from measured facts about the home and the area, with phrases like the ones above flagged and a specific alternative suggested. The agent always reviews and owns the final wording.",
      },
    ],
    faqs: [
      {
        q: "Can I mention schools in a listing?",
        a: "Yes, as facts: the school's name and how far it is. Don't rank schools or promise a catchment, which school boards can change; tell buyers to confirm it with the board.",
      },
      {
        q: "Can I say a neighbourhood is safe?",
        a: "Avoid it: you can't guarantee safety. Describe the street instead (a cul-de-sac, a crescent with no through traffic) and let buyers look at the crime data themselves.",
      },
      {
        q: "Is \"walkable\" a problem?",
        a: "It's fine as a fact, especially with times: \"groceries, a pharmacy and the subway within a 10-minute walk\". Just don't describe who the area is for.",
      },
    ],
    related: [
      { href: "/for/listing-agents", label: "Areaview for listing agents" },
      { href: "/#compliance", label: "How analysis copy stays compliant" },
      { href: "/guides/neighbourhood-report-for-buyers", label: "What to put in a neighbourhood analysis" },
    ],
  },

  {
    slug: "neighbourhood-report-for-buyers",
    label: "What to put in a neighbourhood analysis",
    metaTitle: "What to Put in a Neighbourhood Analysis for Buyers",
    metaDescription:
      "The neighbourhood research buyers ask about, and how to present it: errands, transit and commute times, schools, crime against the province, flood and noise, future projects and what the home costs to own.",
    h1: "What to put in a neighbourhood analysis for buyers",
    lede: "Buyers want to know what living at the address is like day to day, what could go wrong, and what it will cost. A good analysis answers each with a measured fact and its source, and leaves out anything about who lives there.",
    updated: UPDATED,
    readMinutes: 6,
    sections: [
      {
        id: "daily-life",
        heading: "Daily life: errands, transit and the commute",
        body: "Give **travel times, not distances**, in the way the buyer will actually travel. A 15-minute walk to groceries is normal on foot and long by car. Cover the nearest grocery store, pharmacy, park and café, the nearest subway, LRT or train station, and the commute to the buyer's main destination at weekday rush hour, by transit and by car.",
      },
      {
        id: "schools",
        heading: "Schools",
        body: "List the nearest elementary and secondary schools with travel times. In Ontario you can add EQAO results against the provincial average. Always tell buyers to **confirm the catchment with the school board**: boundaries change, and a nearby school isn't always the assigned one.",
      },
      {
        id: "watch-outs",
        heading: "Watch-outs: safety, flood and noise",
        body: [
          "- **Crime**: Statistics Canada's crime severity index for the area compared with the province is fairer than raw counts, because it accounts for how serious offences are. In Toronto, police data allows a finer comparison between neighbourhoods.",
          "- **Flood and erosion**: in Ontario, whether the property is in a conservation authority's regulated area, which can limit additions and affect insurance.",
          "- **Noise**: a highway or rail line within about 250 metres, or a nearby airport.",
        ].join("\n"),
      },
      {
        id: "future",
        heading: "What's coming",
        body: "Public projects planned or under construction nearby, especially new transit, can change an area. Ontario Builds, the Alberta and BC major projects inventories, Infrastructure Canada and municipal open data list them.",
      },
      {
        id: "costs",
        heading: "What it costs to own",
        body: "Put the numbers next to the research: the mortgage payment, the [income needed to qualify](/tools/mortgage-affordability-calculator), [closing costs](/tools/closing-costs-calculator) including land transfer tax, property tax at the city's rate, and for investors, [cash flow and cap rate](/tools/rental-property-calculator).",
      },
      {
        id: "leave-out",
        heading: "What to leave out",
        body: "Census facts about residents (age, ethnicity, religion, family makeup) don't belong in an analysis for clients: describing who lives in an area runs into the same human rights rules as listing copy. Stick to places and measurements. And don't present a ranking or a guarantee the data can't support. See [how to write a compliant listing description](/guides/real-estate-listing-description).",
      },
      {
        id: "make-it",
        heading: "Making one in minutes",
        body: "Pulling all of this together by hand takes hours per address. [Areaview](/) builds it from any Canadian address: the research above with its sources, a 1-to-5 [sell / rent / buy score](/sell-rent-ease-score), the calculators, compliant listing copy, a branded PDF and a link you can share with your client. [Coverage](/coverage) varies by province.",
      },
    ],
    faqs: [
      {
        q: "Should a neighbourhood analysis include demographics?",
        a: "No. Facts about who lives in an area can breach human rights law when used to market housing. Describe places, distances and services instead.",
      },
      {
        q: "Where does crime data for a Canadian neighbourhood come from?",
        a: "Statistics Canada publishes a crime severity index by police service area, and some police services, such as Toronto's, publish neighbourhood-level data.",
      },
    ],
    related: [
      { href: "/for/buyer-agents", label: "Areaview for buyer agents" },
      { href: "/sell-rent-ease-score", label: "How the sell / rent / buy score works" },
      { href: "/coverage", label: "Coverage across Canada" },
    ],
  },
];

export const guidePath = (g: Guide) => `/guides/${g.slug}`;
export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);

/** Every page a guide may link to that this module knows exists, for the link test. */
export const knownPlacePaths = () => [
  ...LTT_PLACES.map(lttPlacePath),
  ...CLOSING_PLACES.map(closingPlacePath),
  ...COMMISSION_PLACES.map(commissionPlacePath),
  ...AFFORDABILITY_CITIES.map(affordabilityCityPath),
];
