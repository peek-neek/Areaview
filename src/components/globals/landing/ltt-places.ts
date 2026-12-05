// Land transfer tax pages for each province, territory and the two cities
// with their own tax (/tools/land-transfer-tax-calculator/<slug>). Long-tail
// searches ("bc property transfer tax calculator") are where a small site
// can rank. Every rate and amount on these pages is read from, or worked out
// with, the rules the calculator uses (src/lib/finance), so the page and the
// calculator can't disagree. Keep the wording here in step with those rules.
import {
  ONTARIO_FTB_REFUND,
  ONTARIO_LTT,
  ONTARIO_NRST,
  TORONTO_FTB_REBATE,
  TORONTO_MLTT,
  TORONTO_MNRST,
  type Bracket,
} from "@/lib/finance/ontario-rules";
import {
  BC_FOREIGN_BUYER_TAX,
  BC_FTB,
  BC_PTT,
  MANITOBA_LTT,
  MONTREAL_DUTIES,
  NOVA_SCOTIA_DEED_TAX,
  NOVA_SCOTIA_NON_RESIDENT,
  type Province,
  QUEBEC_DUTIES,
  QUEBEC_FTB,
  transferTax,
} from "@/lib/finance/provinces";

export type LttPlace = {
  slug: string;
  province: Province;
  city?: "toronto" | "montreal";
  /** "Ontario", "Toronto", "BC". */
  name: string;
  /** Short label for link lists. */
  short: string;
  /** What the charge is called there, lower case. */
  taxName: string;
  /** Under 60 characters with " | Areaview" left off. */
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  /** Marginal rate tables, each with a heading. Absent: `rule` explains it. */
  brackets?: { title: string; rows: Bracket[]; note?: string }[];
  /** How it's worked out where there are no brackets. */
  rule?: string;
  firstTimeBuyer: string | null;
  nonResident: string | null;
  /** Anything else a buyer or agent should know, one point each. */
  notes: string[];
  /** Territories' fee schedules are approximated. */
  estimate?: boolean;
};

export const money = (n: number) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(Math.round(n));

export const rate = (r: number) =>
  `${(r * 100).toLocaleString("en-CA", { maximumFractionDigits: 2 })}%`;

const m = money;

export const LTT_PLACES: LttPlace[] = [
  {
    slug: "ontario",
    province: "ON",
    name: "Ontario",
    short: "Ontario",
    taxName: "land transfer tax",
    metaTitle: "Ontario Land Transfer Tax Calculator",
    metaDescription: `Work out Ontario land transfer tax on any purchase price, with the first-time buyer refund of up to ${m(ONTARIO_FTB_REFUND)}. Rates, worked examples and a free calculator.`,
    h1: "Ontario land transfer tax calculator",
    intro:
      "Ontario charges land transfer tax on every home purchase, in bands: each rate applies only to the part of the price inside its band. Enter a price to see the tax, and what a first-time buyer gets back.",
    brackets: [
      {
        title: "Ontario land transfer tax rates",
        rows: ONTARIO_LTT,
        note: "The top band applies to homes with one or two single-family residences. Other property tops out at 2%.",
      },
    ],
    firstTimeBuyer: `Eligible first-time buyers get a refund of up to ${m(ONTARIO_FTB_REFUND)}, which covers all of the tax on a home up to about $368,000.`,
    nonResident: `Foreign buyers pay the ${rate(ONTARIO_NRST)} Non-Resident Speculation Tax on top, anywhere in Ontario.`,
    notes: [
      "Inside the City of Toronto, buyers pay Toronto's municipal land transfer tax as well, roughly doubling the total.",
      "The tax is paid on closing, usually through the buyer's lawyer, and is one of the largest closing costs.",
    ],
  },
  {
    slug: "toronto",
    province: "ON",
    city: "toronto",
    name: "Toronto",
    short: "Toronto",
    taxName: "land transfer tax",
    metaTitle: "Toronto Land Transfer Tax Calculator (MLTT)",
    metaDescription: `Toronto buyers pay Ontario's land transfer tax and the municipal tax. See both, with first-time buyer rebates of up to ${m(ONTARIO_FTB_REFUND + TORONTO_FTB_REBATE)}. Free calculator.`,
    h1: "Toronto land transfer tax calculator",
    intro:
      "Buying in the City of Toronto means two land transfer taxes: Ontario's and Toronto's municipal land transfer tax (MLTT). Enter a price to see both, and the first-time buyer rebates on each.",
    brackets: [
      { title: "Ontario land transfer tax rates", rows: ONTARIO_LTT },
      {
        title: "Toronto municipal land transfer tax rates",
        rows: TORONTO_MLTT,
        note: "The bands above $2 million apply to homes with one or two single-family residences, including the graduated rates above $3 million effective April 1, 2026. Other property tops out at 2%.",
      },
    ],
    firstTimeBuyer: `Eligible first-time buyers get up to ${m(ONTARIO_FTB_REFUND)} back from Ontario and up to ${m(TORONTO_FTB_REBATE)} from Toronto.`,
    nonResident: `Foreign buyers pay Ontario's ${rate(ONTARIO_NRST)} Non-Resident Speculation Tax and Toronto's ${rate(TORONTO_MNRST)} municipal non-resident tax on top.`,
    notes: [
      "Only addresses inside the City of Toronto pay the municipal tax. Mississauga, Vaughan, Markham and the rest of the GTA pay Ontario's tax only.",
    ],
  },
  {
    slug: "british-columbia",
    province: "BC",
    name: "British Columbia",
    short: "British Columbia",
    taxName: "property transfer tax",
    metaTitle: "BC Property Transfer Tax Calculator",
    metaDescription:
      "Work out BC property transfer tax on any price, with the first-time home buyers' exemption and the additional tax for foreign buyers. Rates, examples and a free calculator.",
    h1: "BC property transfer tax calculator",
    intro:
      "British Columbia's property transfer tax is charged in bands on the fair market value of the home. Enter a price to see the tax, and how much the first-time home buyers' exemption takes off.",
    brackets: [{ title: "BC property transfer tax rates", rows: BC_PTT }],
    firstTimeBuyer: `No tax on the first ${m(BC_FTB.exemptPortion)} for eligible first-time buyers on homes up to ${m(BC_FTB.fullUpTo)}. The exemption phases out between ${m(BC_FTB.fullUpTo)} and ${m(BC_FTB.noneFrom)}.`,
    nonResident: `Foreign buyers pay an additional ${rate(BC_FOREIGN_BUYER_TAX)} in Metro Vancouver, the Fraser Valley, the Capital Regional District, Central Okanagan and Nanaimo.`,
    notes: [
      "The 5% band applies above $3 million on residential property.",
    ],
  },
  {
    slug: "quebec",
    province: "QC",
    name: "Quebec",
    short: "Quebec",
    taxName: "welcome tax",
    metaTitle: "Quebec Welcome Tax Calculator (Transfer Duties)",
    metaDescription:
      "Work out Quebec's welcome tax (droits de mutation) on any price, with the first-time buyer credit from 2026. Brackets, worked examples and a free calculator.",
    h1: "Quebec welcome tax calculator",
    intro:
      "Quebec's transfer duties, known as the welcome tax (taxe de bienvenue), are charged by the municipality in bands, on the greater of the price and the assessed value. Enter a price to see the duties and the first-time buyer credit.",
    brackets: [
      {
        title: "Quebec transfer duty brackets (2026)",
        rows: QUEBEC_DUTIES,
        note: "The standard brackets. Some municipalities charge up to 3% above $500,000; Montréal has its own higher brackets.",
      },
    ],
    firstTimeBuyer: `From January 1, 2026, eligible first-time buyers get a credit for the first ${m(QUEBEC_FTB.full)} of duties plus 25% of the next ${m(QUEBEC_FTB.partial)}, up to ${m(QUEBEC_FTB.full + QUEBEC_FTB.partial * QUEBEC_FTB.partialRate)}.`,
    nonResident: null,
    notes: [
      "The bill comes from the municipality a few months after the sale, not at closing.",
      "Thresholds are indexed every year.",
    ],
  },
  {
    slug: "montreal",
    province: "QC",
    city: "montreal",
    name: "Montréal",
    short: "Montréal",
    taxName: "welcome tax",
    metaTitle: "Montréal Welcome Tax Calculator",
    metaDescription:
      "Work out the welcome tax in the City of Montréal, with its higher brackets above $552,300 and the Quebec first-time buyer credit. Rates, examples and a free calculator.",
    h1: "Montréal welcome tax calculator",
    intro:
      "The City of Montréal adds higher brackets to Quebec's transfer duties, so the welcome tax on a pricier home is noticeably larger than elsewhere in Quebec. Enter a price to see it.",
    brackets: [
      {
        title: "City of Montréal transfer duty brackets (2026)",
        rows: MONTREAL_DUTIES,
        note: "Charged on the greater of the price and the assessed value.",
      },
    ],
    firstTimeBuyer: `Quebec's first-time buyer credit applies: the first ${m(QUEBEC_FTB.full)} of duties plus 25% of the next ${m(QUEBEC_FTB.partial)}, up to ${m(QUEBEC_FTB.full + QUEBEC_FTB.partial * QUEBEC_FTB.partialRate)}.`,
    nonResident: null,
    notes: [
      "Only the City of Montréal uses these brackets. Other municipalities on the island set their own.",
    ],
  },
  {
    slug: "manitoba",
    province: "MB",
    name: "Manitoba",
    short: "Manitoba",
    taxName: "land transfer tax",
    metaTitle: "Manitoba Land Transfer Tax Calculator",
    metaDescription:
      "Work out Manitoba land transfer tax on any purchase price. Bands from 0% to 2%, worked examples and a free calculator for buyers and agents.",
    h1: "Manitoba land transfer tax calculator",
    intro:
      "Manitoba charges land transfer tax in bands, from nothing on the first $30,000 to 2% above $200,000. Enter a price to see the tax.",
    brackets: [{ title: "Manitoba land transfer tax rates", rows: MANITOBA_LTT }],
    firstTimeBuyer: null,
    nonResident: null,
    notes: [
      "Manitoba has no first-time buyer rebate on land transfer tax.",
      "Registering the transfer and the mortgage adds Land Titles fees on top.",
    ],
  },
  {
    slug: "alberta",
    province: "AB",
    name: "Alberta",
    short: "Alberta",
    taxName: "land title transfer fee",
    metaTitle: "Alberta Land Transfer Tax Calculator (Title Fees)",
    metaDescription:
      "Alberta has no land transfer tax. Work out the land title transfer fee and mortgage registration fee instead, with worked examples and a free calculator.",
    h1: "Alberta land transfer tax calculator",
    intro:
      "Alberta doesn't charge a land transfer tax. Buyers pay a land title transfer fee to register the home in their name, which is far smaller. Enter a price to see it.",
    rule: "$50 plus $5 for every $5,000 of value (or part of it).",
    firstTimeBuyer: null,
    nonResident: null,
    notes: ["Registering a mortgage costs another $50 plus $5 per $5,000 borrowed."],
  },
  {
    slug: "saskatchewan",
    province: "SK",
    name: "Saskatchewan",
    short: "Saskatchewan",
    taxName: "land title transfer fee",
    metaTitle: "Saskatchewan Land Transfer Tax Calculator",
    metaDescription:
      "Saskatchewan has no land transfer tax. Work out the ISC land title transfer fee instead, with worked examples and a free calculator.",
    h1: "Saskatchewan land transfer tax calculator",
    intro:
      "Saskatchewan doesn't charge a land transfer tax. Buyers pay Information Services Corporation (ISC) a fee to transfer the title. Enter a price to see it.",
    rule: "0.4% of the value above $6,300 ($25 between $500 and $6,300).",
    firstTimeBuyer: null,
    nonResident: null,
    notes: [],
  },
  {
    slug: "new-brunswick",
    province: "NB",
    name: "New Brunswick",
    short: "New Brunswick",
    taxName: "real property transfer tax",
    metaTitle: "New Brunswick Land Transfer Tax Calculator",
    metaDescription:
      "Work out New Brunswick's real property transfer tax: 1% of the greater of the price and the assessed value. Worked examples and a free calculator.",
    h1: "New Brunswick land transfer tax calculator",
    intro:
      "New Brunswick's real property transfer tax is a flat 1%, on the greater of the purchase price and the assessed value. Enter a price to see it.",
    rule: "1% of the greater of the purchase price and the assessed value.",
    firstTimeBuyer: null,
    nonResident: null,
    notes: [],
  },
  {
    slug: "prince-edward-island",
    province: "PE",
    name: "Prince Edward Island",
    short: "PEI",
    taxName: "real property transfer tax",
    metaTitle: "PEI Land Transfer Tax Calculator",
    metaDescription:
      "Work out PEI's real property transfer tax (1%) and the first-time buyer exemption. Worked examples and a free calculator.",
    h1: "PEI land transfer tax calculator",
    intro:
      "Prince Edward Island charges a 1% real property transfer tax on the greater of the price and the assessed value, and eligible first-time buyers don't pay it at all. Enter a price to see it.",
    rule: "1% of the greater of the purchase price and the assessed value.",
    firstTimeBuyer: "Eligible first-time buyers are exempt.",
    nonResident: null,
    notes: [],
  },
  {
    slug: "nova-scotia",
    province: "NS",
    name: "Nova Scotia",
    short: "Nova Scotia",
    taxName: "deed transfer tax",
    metaTitle: "Nova Scotia Deed Transfer Tax Calculator",
    metaDescription:
      "Work out Nova Scotia's deed transfer tax (1.5% in Halifax) and the 10% non-resident deed transfer tax. Worked examples and a free calculator.",
    h1: "Nova Scotia deed transfer tax calculator",
    intro:
      "Nova Scotia's deed transfer tax is set by each municipality: 1.5% in Halifax and between 0.5% and 1.5% elsewhere. The calculator uses Halifax's rate. Enter a price to see it.",
    rule: `${rate(NOVA_SCOTIA_DEED_TAX)} of the price in Halifax; between 0.5% and 1.5% in other municipalities.`,
    firstTimeBuyer: null,
    nonResident: `Non-residents pay a further ${rate(NOVA_SCOTIA_NON_RESIDENT)} provincial deed transfer tax.`,
    notes: [
      "Outside Halifax, check the municipality's rate: the examples here use 1.5%.",
    ],
  },
  {
    slug: "newfoundland-and-labrador",
    province: "NL",
    name: "Newfoundland and Labrador",
    short: "Newfoundland",
    taxName: "deed registration fee",
    metaTitle: "Newfoundland Land Transfer Tax Calculator (Fees)",
    metaDescription:
      "Newfoundland and Labrador has no land transfer tax. Work out the deed registration fee instead, with worked examples and a free calculator.",
    h1: "Newfoundland and Labrador land transfer tax calculator",
    intro:
      "Newfoundland and Labrador doesn't charge a land transfer tax. Buyers pay a fee to register the deed. Enter a price to see it.",
    rule: "$100 plus $0.40 for every $100 above $500.",
    firstTimeBuyer: null,
    nonResident: null,
    notes: ["Registering a mortgage costs about the same again."],
  },
  {
    slug: "yukon",
    province: "YT",
    name: "Yukon",
    short: "Yukon",
    taxName: "land titles fees",
    metaTitle: "Yukon Land Transfer Tax Calculator (Title Fees)",
    metaDescription:
      "Yukon has no land transfer tax. Estimate the Land Titles registration and assurance fund fees instead, with a free calculator.",
    h1: "Yukon land transfer tax calculator",
    intro:
      "Yukon doesn't charge a land transfer tax. Buyers pay Land Titles fees to register the transfer. The calculator gives an estimate; confirm the exact fee with the Land Titles Office.",
    rule: "About $50 to register the transfer, plus an assurance fund fee of $20 and $10 for every $10,000 above $10,000 (estimate).",
    firstTimeBuyer: null,
    nonResident: null,
    notes: [],
    estimate: true,
  },
  {
    slug: "northwest-territories",
    province: "NT",
    name: "Northwest Territories",
    short: "NWT",
    taxName: "land titles fees",
    metaTitle: "NWT Land Transfer Tax Calculator (Title Fees)",
    metaDescription:
      "The Northwest Territories have no land transfer tax. Estimate the Land Titles fees instead, with a free calculator.",
    h1: "Northwest Territories land transfer tax calculator",
    intro:
      "The Northwest Territories don't charge a land transfer tax. Buyers pay Land Titles fees based on the value. The calculator gives an estimate; confirm the exact fee with Land Titles.",
    rule: "About $2 per $1,000 of value, minimum $100 (estimate).",
    firstTimeBuyer: null,
    nonResident: null,
    notes: [],
    estimate: true,
  },
  {
    slug: "nunavut",
    province: "NU",
    name: "Nunavut",
    short: "Nunavut",
    taxName: "land titles fees",
    metaTitle: "Nunavut Land Transfer Tax Calculator (Title Fees)",
    metaDescription:
      "Nunavut has no land transfer tax. Estimate the Land Titles fees instead, with a free calculator.",
    h1: "Nunavut land transfer tax calculator",
    intro:
      "Nunavut doesn't charge a land transfer tax. Buyers pay Land Titles fees based on the value. The calculator gives an estimate; confirm the exact fee with Land Titles.",
    rule: "About $1.50 per $1,000 of value, minimum $60 (estimate).",
    firstTimeBuyer: null,
    nonResident: null,
    notes: [],
    estimate: true,
  },
];

export const lttPlaceBySlug = (slug: string) =>
  LTT_PLACES.find((p) => p.slug === slug);

export const lttPlacePath = (p: LttPlace) =>
  `/tools/land-transfer-tax-calculator/${p.slug}`;

/** The charge for one price, worked out exactly as the calculator does. */
export function placeTax(p: LttPlace, price: number, firstTimeBuyer: boolean) {
  return transferTax({
    province: p.province,
    price,
    firstTimeBuyer,
    singleFamily: true,
    toronto: p.city === "toronto",
    montreal: p.city === "montreal",
  });
}

export const EXAMPLE_PRICES = [400_000, 600_000, 800_000, 1_000_000, 1_500_000, 2_500_000];

/** Questions for the page's FAQ, with the amounts worked out from the rules. */
export function placeFaqs(p: LttPlace, estimateAnswer: string) {
  const price = 800_000;
  const full = placeTax(p, price, false);
  const ftb = placeTax(p, price, true);
  const faqs: { q: string; a: string }[] = [];
  // Places with a fee instead: people still search for the "tax".
  if (!p.taxName.includes("tax"))
    faqs.push({
      q: `Does ${p.name} have a land transfer tax?`,
      a: `No. Buyers pay ${p.taxName} instead: ${p.rule!.charAt(0).toLowerCase()}${p.rule!.slice(1)}`,
    });
  faqs.push(
    {
      q: `How much is the ${p.taxName} on an ${money(price)} home in ${p.name}?`,
      a:
        `${money(full.total)}${p.estimate ? " (estimate)" : ""}.` +
        (ftb.total < full.total
          ? ` An eligible first-time buyer would pay ${money(ftb.total)}.`
          : "") +
        " Use the calculator above for any other price.",
    },
  );
  if (p.firstTimeBuyer)
    faqs.push({
      q: `Do first-time buyers pay ${p.taxName} in ${p.name}?`,
      a: p.firstTimeBuyer,
    });
  else if (p.brackets)
    faqs.push({
      q: `Is there a first-time buyer rebate in ${p.name}?`,
      a: `No. ${p.name} has no first-time buyer rebate on its ${p.taxName}.`,
    });
  if (p.nonResident)
    faqs.push({ q: `Do non-residents pay more in ${p.name}?`, a: p.nonResident });
  faqs.push({
    q: `When is the ${p.taxName} paid?`,
    a:
      p.province === "QC"
        ? "The municipality sends the bill a few months after the sale. Set the money aside at closing so it isn't a surprise."
        : "On closing, usually through the buyer's lawyer or notary, as part of the closing costs.",
  });
  faqs.push({ q: "Is this financial advice?", a: estimateAnswer });
  return faqs;
}
