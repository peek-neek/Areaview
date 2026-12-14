// Free public calculator pages (/tools/...). Free tools bring the most
// search traffic (Nevo's Postiz playbook); each page runs the real
// calculator and points agents to a full report. Keep every claim in step
// with the calculator it names.
import type { CalculatorId } from "@/components/globals/report/calculators/calculators-tab";
import {
  CANADA_TAX_RATES,
  CANADA_TAX_RATES_YEAR,
  municipalitiesFor,
  ONTARIO_MEDIAN_TAX_RATE,
  PROPERTY_TAX_RATES,
  PROPERTY_TAX_RATES_YEAR,
} from "@/lib/finance/property-tax-rates";
import type { Province } from "@/lib/finance/provinces";
import {
  buyerPrograms,
  HOME_BUYERS_CREDIT,
  ONTARIO_HST_RELIEF,
} from "@/lib/finance/first-time-buyer";
import type { SavedCalculators } from "@/lib/finance/scenario";

/** What the visitor is doing, for grouping the calculators. */
export type ToolGroup = "buying" | "owning" | "selling" | "investing" | "agents";

export const TOOL_GROUPS: { id: ToolGroup; label: string }[] = [
  { id: "buying", label: "Buying a home" },
  { id: "owning", label: "Owning a home" },
  { id: "selling", label: "Selling a home" },
  { id: "investing", label: "Investing" },
  { id: "agents", label: "For agents" },
];

export type Tool = {
  slug: string;
  calculator: CalculatorId;
  /** Short name for links. */
  name: string;
  /** Under 60 characters, so Google shows all of it. */
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  /** What the calculator takes into account, one line each. */
  covers: string[];
  /** Who it's for, and the report pitch that follows the calculator. */
  audience: "agents" | "everyone";
  group: ToolGroup;
  /** Starting figures for this page's calculator, over saved ones. */
  preset?: SavedCalculators;
  faqs: { q: string; a: string }[];
};

const pct = (r: number) => `${(r * 100).toFixed(2)}%`;
const taxRates = Object.entries(PROPERTY_TAX_RATES).sort((a, b) => a[1] - b[1]);
const [lowestTax, highestTax] = [taxRates[0], taxRates.at(-1)!];
/** The larger cities outside Ontario with 2026 rates on file, lowest first. */
const otherTax = (Object.keys(CANADA_TAX_RATES) as Province[])
  .flatMap((p) => municipalitiesFor(p))
  .sort((a, b) => a.rate - b.rate);

/** Worked examples for the first-time buyer page, from the calculator's own rules. */
const ftbExample = (over: Partial<Parameters<typeof buyerPrograms>[0]>) =>
  buyerPrograms({
    price: 800_000,
    province: "ON",
    toronto: false,
    montreal: false,
    firstTimeBuyer: true,
    newBuild: false,
    buyers: 1,
    ...over,
  });
function money0(v: number) {
  return `$${Math.round(v).toLocaleString("en-CA")}`;
}
const ftbToronto = ftbExample({ toronto: true });
const ftbBc = ftbExample({ province: "BC", price: 700_000 });
const ftbNewAlberta = ftbExample({ province: "AB", price: 600_000, newBuild: true });
const ftbCredit = money0(HOME_BUYERS_CREDIT.amount * HOME_BUYERS_CREDIT.rate);
const ontarioUntil = new Date(`${ONTARIO_HST_RELIEF.until}T12:00:00Z`).toLocaleDateString(
  "en-CA",
  { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" },
);

export const ESTIMATE =
  "No. The results are estimates from the figures you enter and the published rules, which we last checked on the date shown on this page. Confirm the final numbers with a lawyer, lender or accountant before you rely on them.";

export const TOOLS: Tool[] = [
  {
    slug: "seller-net-sheet-calculator",
    calculator: "sellerNet",
    name: "Seller net sheet",
    metaTitle: "Seller Net Sheet Calculator for Canadian Agents",
    metaDescription:
      "Show a seller what they'll walk away with: sale price minus listing and buyer agent commission, legal fees, the mortgage payout and prepayment penalty, staging and moving. Free, no sign-up.",
    h1: "Seller net sheet calculator",
    intro:
      "Show a seller what they'll actually walk away with. Enter the sale price, both commissions and the mortgage, and get the net proceeds, including the prepayment penalty if they break their mortgage.",
    covers: [
      "Listing and buyer agent commission",
      "Mortgage payout, prepayment penalty and discharge fee",
      "Legal fees, staging, repairs and moving",
      "Prepaid property tax refunded at closing",
      "Porting the mortgage to the next home",
    ],
    audience: "agents",
    group: "selling",
    faqs: [
      {
        q: "What is a seller net sheet?",
        a: "A one-page estimate of what a seller keeps after the sale: the sale price minus commissions, legal fees, the mortgage payout and any prepayment penalty, moving and other costs, plus any prepaid property tax refunded at closing.",
      },
      {
        q: "How is the prepayment penalty estimated?",
        a: "It depends on the rate type. Enter the mortgage rate, the time left in the term and, for a fixed rate, the lender's current rate for that time. The calculator estimates the penalty from those figures; the lender's payout statement has the final number.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "real-estate-commission-calculator",
    calculator: "commission",
    name: "Commission",
    metaTitle: "Real Estate Commission Calculator for Agents in Canada",
    metaDescription:
      "Work out your take-home on a sale: flat or tiered commission, your brokerage split, referral fee and transaction fee. Free real estate commission calculator for Canadian agents.",
    h1: "Real estate commission calculator",
    intro:
      "Work out what you take home from a sale. Set the commission as a flat rate or tiered, then your brokerage split, any referral fee and the transaction fee.",
    covers: [
      "Flat or tiered commission (a rate on the first part, another on the rest)",
      "Your side's share of the commission",
      "Your brokerage split and transaction fee",
      "Referral fees",
    ],
    audience: "agents",
    group: "agents",
    faqs: [
      {
        q: "How does a tiered commission work?",
        a: "One rate applies to the first part of the sale price and a lower rate to the rest, for example a higher percentage on the first $100,000. Choose Tiered, set the threshold and both rates, and the calculator splits the price for you.",
      },
      {
        q: "Does it include HST or GST?",
        a: "It works on the commission before sales tax. Your client pays sales tax on top of the commission, and your brokerage remits it.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "land-transfer-tax-calculator",
    calculator: "landTransfer",
    name: "Land transfer tax",
    metaTitle: "Land Transfer Tax Calculator for Every Canadian Province",
    metaDescription:
      "Free land transfer tax calculator for every Canadian province, with first-time buyer relief and the municipal tax in Toronto and Montréal.",
    h1: "Land transfer tax calculator",
    intro:
      "Every province's land transfer tax, or its equivalent, with first-time buyer relief. Toronto and Montréal add their own municipal tax, and the calculator includes it.",
    covers: [
      "Every province and territory's transfer tax or registration fees",
      "First-time buyer rebates and exemptions",
      "Toronto's municipal land transfer tax",
      "Montréal's welcome tax tiers",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "Do I pay land transfer tax twice in Toronto?",
        a: "Yes. Buyers in the City of Toronto pay Ontario's land transfer tax and Toronto's municipal land transfer tax, so the total is roughly double. First-time buyers can claim relief on both.",
      },
      {
        q: "Which provinces don't charge a land transfer tax?",
        a: "Alberta, Saskatchewan and Newfoundland and Labrador charge land titles or registration fees instead, which are much smaller, and the territories charge land titles fees. In Nova Scotia the deed transfer tax is set by each municipality. The calculator shows the right charge for each province.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "first-time-home-buyer-calculator",
    calculator: "firstTimeBuyer",
    name: "First-time buyer",
    metaTitle: "First-Time Home Buyer Calculator: Rebates in Canada",
    metaDescription:
      "Add up every first-time home buyer rebate in Canada for your price and province: land transfer tax relief, the GST/HST rebate on new homes, Ontario's HST relief, the home buyers' tax credit, and FHSA and RRSP money for the down payment.",
    h1: "First-time home buyer calculator",
    intro:
      "Everything a first-time buyer can get back on a home, added up for your price and province, and how much the FHSA and the RRSP Home Buyers' Plan put toward the down payment.",
    covers: [
      "First-time buyer land transfer tax relief in every province, Toronto and Montréal",
      "The GST/HST new housing rebate and the first-time buyers' rebate on new homes",
      `Ontario's HST relief on new homes, for agreements signed by ${ontarioUntil}`,
      `The home buyers' tax credit: ${ftbCredit} for ${HOME_BUYERS_CREDIT.year}`,
      "FHSA and RRSP Home Buyers' Plan limits, for one buyer or a couple",
    ],
    audience: "everyone",
    group: "buying",
    preset: { purchase: { firstTimeBuyer: true } },
    faqs: [
      {
        q: "How much do first-time home buyers get back in Canada?",
        a: `It depends on the province, the price and whether the home is new. On an $800,000 resale home in Toronto, a first-time buyer gets ${money0(ftbToronto.landTransferRelief)} off land transfer tax and the ${ftbCredit} tax credit: ${money0(ftbToronto.total)} in all. On a new home, the GST rebate adds up to $50,000 more, and in Ontario much of the HST comes back too.`,
      },
      {
        q: "Is there a GST rebate for first-time buyers of new homes?",
        a: `Yes. First-time buyers get back all the GST, or the federal part of the HST, on a new home worth up to $1 million, up to $50,000, reduced between $1 million and $1.5 million. On a $600,000 new home in Alberta that's ${money0(ftbNewAlberta.federalSalesTax)}.`,
      },
      {
        q: "What HST relief is there on new homes in Ontario?",
        a: `For agreements signed from April 1, 2026 to ${ontarioUntil}, any buyer of a new home they'll live in, first-time or not, can get back the whole 13% HST on a home up to $1 million, a flat $130,000 up to $1.5 million, and less above that, down to $24,000 at $1.85 million. After that, first-time buyers can still get Ontario's part back, up to $80,000.`,
      },
      {
        q: "What is the first-time home buyers' tax credit worth?",
        a: `${ftbCredit} for ${HOME_BUYERS_CREDIT.year}: you claim $10,000, credited at the lowest federal tax rate of ${Math.round(HOME_BUYERS_CREDIT.rate * 100)}%. A couple can split it, but the total can't go over ${ftbCredit}.`,
      },
      {
        q: "Which provinces give first-time buyers land transfer tax relief?",
        a: `Ontario (and Toronto on top), BC, Quebec (and Montréal) and PEI. In BC, a first-time buyer of a $700,000 home saves ${money0(ftbBc.landTransferRelief)}. The other provinces and territories charge first-time buyers the same as everyone else.`,
      },
      {
        q: "Do the FHSA and Home Buyers' Plan count as savings?",
        a: "Not in the total: they're your own money, taken out tax-free. Each buyer can use up to $40,000 from an FHSA and $60,000 from their RRSPs, so a couple can put $200,000 toward the down payment. FHSA contributions also lower your income tax the year you make them.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "mortgage-affordability-calculator",
    calculator: "affordability",
    name: "Mortgage affordability",
    metaTitle: "Canadian Mortgage Affordability Calculator (Stress Test)",
    metaDescription:
      "How much house can a buyer afford in Canada? Free affordability calculator with the mortgage stress test and the GDS and TDS limits, from household income, debts and down payment.",
    h1: "Mortgage affordability calculator",
    intro:
      "The most a buyer qualifies for under the stress test. Enter household income, debts and the down payment saved, and see the maximum purchase price with the GDS and TDS ratios behind it.",
    covers: [
      "The stress test: the higher of 5.25% or the contract rate plus 2%",
      "Debt limits: 39% GDS and 44% TDS",
      "Property tax, heating and condo fees",
      "Other monthly debt payments",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "What is the mortgage stress test?",
        a: "Lenders check that you could afford the payment at a higher rate than you'll actually pay: the greater of 5.25% or your contract rate plus 2 percentage points. The calculator qualifies the buyer at that rate.",
      },
      {
        q: "What are GDS and TDS?",
        a: "GDS (gross debt service) is housing costs as a share of income: mortgage, property tax, heating and half of condo fees, up to 39%. TDS (total debt service) adds your other debts, up to 44%.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "closing-costs-calculator",
    calculator: "closing",
    name: "Closing costs",
    metaTitle: "Closing Costs Calculator for Home Buyers in Canada",
    metaDescription:
      "How much cash does a buyer need on closing day? Down payment, land transfer tax (with Toronto and Montréal), legal fees, title insurance, inspection, appraisal and adjustments.",
    h1: "Closing costs calculator",
    intro:
      "The cash a buyer needs on closing day: the down payment, land transfer tax, legal fees and every smaller cost that catches first-time buyers out.",
    covers: [
      "Down payment and land transfer tax, with first-time buyer relief",
      "Toronto and Montréal municipal transfer tax",
      "Legal fees, title insurance and tax adjustments",
      "Home inspection, appraisal, moving and condo costs",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "How much are closing costs in Canada?",
        a: "Plan for roughly 1.5% to 4% of the price on top of the down payment, depending on the province and city. Land transfer tax is usually the biggest part, and in Toronto and Montréal there's a municipal tax as well.",
      },
      {
        q: "What are tax adjustments?",
        a: "If the seller prepaid property tax or condo fees past the closing date, the buyer reimburses them for those days. The lawyer works out the exact amount on the statement of adjustments.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "rental-property-calculator",
    calculator: "rental",
    name: "Rental property",
    metaTitle: "Rental Property Calculator for Canada: Cash Flow, Cap Rate",
    metaDescription:
      "Will a rental property cash flow? Free calculator for Canadian investors: monthly cash flow, cap rate and cash-on-cash return, with CMHC's average rents for 40 metro areas and Canadian mortgage rules.",
    h1: "Rental property calculator",
    intro:
      "Does the rental pay? Enter the price, the rent and the real costs, and get monthly cash flow, cap rate and cash-on-cash return, with Canadian mortgage rules built in.",
    covers: [
      "Monthly cash flow after the mortgage and every cost",
      "Cap rate (net income ÷ price) and cash-on-cash return",
      "Vacancy, maintenance and management as a share of rent",
      "Property tax, insurance, condo fees and utilities",
      "CMHC's average rent for the area, by bedroom count, in every analysis",
    ],
    audience: "everyone",
    group: "investing",
    faqs: [
      {
        q: "What rent should I use?",
        a: "Start from what similar units nearby rent for today. CMHC's survey gives average rents by bedroom count for each metro area (linked below), and every Areaview analysis starts its rental calculator from the figure for the home's area and size. Those averages include long-time tenants, so a new lease usually asks more.",
      },
      {
        q: "What's the difference between cap rate and cash-on-cash return?",
        a: "Cap rate is the net operating income divided by the price, ignoring the mortgage, so you can compare properties. Cash-on-cash is your yearly cash flow divided by the cash you put in (down payment, closing and setup costs), so it's your actual return.",
      },
      {
        q: "How much should I budget for vacancy and maintenance?",
        a: "Set both as a share of rent. Even with a great tenant, leaving them at zero makes almost any property look like it cash flows. Use your own figures for the building and the area.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "rent-vs-buy-calculator",
    calculator: "rentVsBuy",
    name: "Rent vs buy",
    metaTitle: "Rent vs Buy Calculator for Canada",
    metaDescription:
      "Is it better to rent or buy? Compare your net worth from buying versus renting and investing the difference, with Canadian mortgage rules, rent increases and home value growth.",
    h1: "Rent vs buy calculator",
    intro:
      "Compare net worth from buying with renting and investing the difference, over the years you choose. Rent increases, home value growth, maintenance and selling costs are all in.",
    covers: [
      "Net worth if buying vs. renting, over any period",
      "Rent increases and the return on invested savings",
      "Home value growth, maintenance and condo fees",
      "Selling costs at the end",
    ],
    audience: "everyone",
    group: "investing",
    faqs: [
      {
        q: "How does the rent vs buy comparison work?",
        a: "Buying builds equity as the mortgage is paid down and the home's value grows. Renting frees up the down payment and any monthly difference to invest. The calculator compares the net worth of each path at the end of the period, after selling costs.",
      },
      {
        q: "Which inputs matter most?",
        a: "Home value growth, the investment return and how long you stay. Over short periods, buying and selling costs usually tip it towards renting.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },

  {
    slug: "mortgage-payment-calculator",
    calculator: "payment",
    name: "Mortgage payment",
    metaTitle: "Mortgage Payment Calculator for Canada (with CMHC)",
    metaDescription:
      "Work out a mortgage payment with Canadian rules: semi-annual compounding, CMHC insurance and monthly, bi-weekly or accelerated payments, with the full amortization schedule. Free.",
    h1: "Mortgage payment calculator",
    intro:
      "Your payment with Canadian rules built in: fixed rates compound twice a year, mortgage insurance is added when you put down less than 20%, and you choose monthly, bi-weekly or accelerated payments. Open the full schedule to see every year.",
    covers: [
      "Monthly, semi-monthly, bi-weekly, weekly and accelerated payments",
      "Semi-annual compounding on fixed rates, monthly on variable",
      "CMHC insurance, with the sales tax on it in Ontario, Quebec and Saskatchewan",
      "A check against the minimum down payment for the price",
      "25- or 30-year amortization, with the first-time buyer and new-build rules",
      "The year-by-year amortization schedule, downloadable as a spreadsheet",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "How is a mortgage payment calculated in Canada?",
        a: "By law, fixed-rate mortgages in Canada compound twice a year, not monthly, so the payment is a little lower than an American calculator shows at the same rate. Variable rates usually compound monthly. The calculator uses the right method for the rate type you choose.",
      },
      {
        q: "What is an accelerated bi-weekly payment?",
        a: "Your monthly payment split in two and paid every two weeks. With 26 payments a year, you pay the equivalent of one extra monthly payment each year, all of it towards the principal, which takes years off the mortgage.",
      },
      {
        q: "When do I need mortgage insurance?",
        a: "When your down payment is less than 20% of the price. The premium, from 2.8% to 4% of the loan, is added to the mortgage. Homes priced at $1.5 million or more can't be insured, so they need at least 20% down.",
      },
      {
        q: "Can I see the full amortization schedule?",
        a: "Yes. Select Full schedule above the chart to see each year's payments, principal, interest and remaining balance, and download it as a CSV file for Excel or Google Sheets.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "down-payment-calculator",
    calculator: "downPayment",
    name: "Down payment",
    metaTitle: "Down Payment Calculator for Canada: Minimum and Savings",
    metaDescription:
      "How much down payment do you need in Canada? See the minimum for any price, what 5%, 10%, 15% and 20% down cost in insurance and monthly payments, and how long each takes to save.",
    h1: "Down payment calculator",
    intro:
      "The minimum down payment for any price, what each common amount means for mortgage insurance and your monthly payment, and how long it will take to save for it.",
    covers: [
      "The minimum: 5% of the first $500,000 and 10% of the rest; 20% from $1.5 million",
      "Minimum, 10%, 15% and 20% down, side by side",
      "The CMHC insurance premium and the monthly payment for each",
      "How long each takes to save, from what you have and what you save each month",
      "Closing costs to keep on top: about 1.5% of the price",
      "The FHSA and RRSP Home Buyers' Plan limits for first-time buyers",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "What is the minimum down payment in Canada?",
        a: "5% of the first $500,000 of the price and 10% of the part above it, for homes under $1.5 million. From $1.5 million it's 20%, because insured mortgages aren't available. On an $800,000 home, the minimum is $55,000.",
      },
      {
        q: "Is it worth putting 20% down?",
        a: "At 20% or more there's no mortgage default insurance, which costs 2.8% to 4% of the loan with less down, and you borrow less, so the payment is lower. Saving longer has a cost too if prices rise, so the calculator shows how long each option takes to save.",
      },
      {
        q: "Can I use my RRSP or FHSA for a down payment?",
        a: "Yes, if you're a first-time buyer. You can withdraw up to $60,000 from your RRSPs under the Home Buyers' Plan and repay it over 15 years, and use up to $40,000 saved in a First Home Savings Account, tax-free. A couple can each use both.",
      },
      {
        q: "Can my down payment be a gift?",
        a: "Yes. Most lenders accept a gift from an immediate family member for all or part of the down payment, with a signed gift letter saying it doesn't have to be paid back.",
      },
      {
        q: "Do I need money for closing costs too?",
        a: "Yes. Lenders expect about 1.5% of the price saved for closing costs on top of the down payment: land transfer tax, legal fees and adjustments. The closing costs calculator has the full list.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "price-per-square-foot-calculator",
    calculator: "pricePerSqFt",
    name: "Price per square foot",
    metaTitle: "Price per Square Foot Calculator: Compare Homes and Sales",
    metaDescription:
      "Work out a home's price per square foot and per square metre, then compare it with recent sales nearby: their average, where the home sits against it, and what its size is worth at that rate.",
    h1: "Price per square foot calculator",
    intro:
      "Divide the price by the living area, then line the home up against nearby sales. See whether it's priced above or below them per square foot, and what its size is worth at their average.",
    covers: [
      "Price per square foot and per square metre",
      "Up to five nearby homes compared side by side",
      "Their average, lowest and highest price per square foot",
      "Where this home sits against the average, in percent",
      "What this home's size is worth at the average rate",
    ],
    audience: "everyone",
    group: "buying",
    // Example sales so the comparison shows on arrival; visitors replace them.
    preset: {
      size: {
        squareFeet: 1_800,
        comps: [
          { label: "Example sale 1", price: 765_000, squareFeet: 1_700 },
          { label: "Example sale 2", price: 880_000, squareFeet: 2_050 },
          { label: "Example sale 3", price: 815_000, squareFeet: 1_750 },
        ],
      },
    },
    faqs: [
      {
        q: "How do you calculate price per square foot?",
        a: "Divide the price by the finished living area in square feet. An $800,000 home of 1,800 square feet is about $444 per square foot. For square metres, multiply the per-square-foot figure by 10.764.",
      },
      {
        q: "What counts as square footage?",
        a: "Finished living space above grade is the usual figure in listings. Basements, garages and balconies are often left out or listed separately, so check that the homes you compare measure the same way.",
      },
      {
        q: "Is a lower price per square foot a better deal?",
        a: "Not on its own. Larger homes usually cost less per square foot than small ones, and lot size, parking, condition, floor level and finishes all change value. Compare homes of a similar type, size and age nearby.",
      },
      {
        q: "Can I use it to price a home?",
        a: "As a starting point. Enter three to five recent nearby sales: the calculator shows the home's size at their average rate. An agent's comparative market analysis or an appraisal adjusts for the differences.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "condo-fee-calculator",
    calculator: "condoFee",
    name: "Condo fee check",
    metaTitle: "Condo Fee Calculator: Fee per Square Foot (Canada)",
    metaDescription:
      "Is a condo fee high? Work out the monthly fee per square foot, see where it sits against the usual Canadian range, and what it covers and what you'd pay on top. Free, no sign-up.",
    h1: "Condo fee calculator",
    intro:
      "Enter the monthly condo fee and the unit's size to see the fee per square foot, whether it's low, typical or high for a Canadian condo, and what you'd still pay on top once you know what it covers.",
    covers: [
      "Condo fee per square foot, each month and each year",
      "Low, typical, high or very high against the usual range",
      "What the fee covers: heat, hydro, water, parking and more",
      "What you'd pay on top of the fee",
      "The document to ask for in your province before you firm up",
    ],
    audience: "everyone",
    group: "buying",
    // An example unit so the check shows on arrival; visitors replace it.
    preset: { afford: { condoFees: 650 }, size: { squareFeet: 750 } },
    faqs: [
      {
        q: "How do you calculate condo fees per square foot?",
        a: "Divide the monthly fee by the unit's size in square feet. A $650 fee on a 750 square foot unit is about $0.87 per square foot a month.",
      },
      {
        q: "What is a normal condo fee per square foot in Canada?",
        a: "As a rule of thumb, about $0.50 to $0.85 per square foot a month. Newer buildings with few amenities sit lower; older buildings, full amenities and fees that include heat and hydro sit higher. Compare buildings of a similar age and with the same things included.",
      },
      {
        q: "What do condo fees usually cover?",
        a: "Common areas, building insurance, upkeep and the reserve fund for big repairs, and often water and heat. Some include hydro, parking, a locker or internet. Anything not included, you pay on top.",
      },
      {
        q: "Are low condo fees a good sign?",
        a: "Not always. Fees kept too low can leave the reserve fund short, which can mean a special assessment later. Before you firm up, read the status certificate in Ontario (the Form B in BC, the estoppel certificate in most other provinces) for the reserve fund and any planned increases.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "cmhc-mortgage-insurance-calculator",
    calculator: "payment",
    name: "CMHC insurance",
    metaTitle: "CMHC Mortgage Insurance Calculator for Canada",
    metaDescription:
      "Work out the mortgage default insurance premium on less than 20% down: the rate for your down payment, the 30-year surcharge and the sales tax due at closing in Ontario, Quebec and Saskatchewan.",
    h1: "CMHC mortgage insurance calculator",
    intro:
      "Put down less than 20% and the mortgage needs default insurance. Enter the price and your down payment to see the premium, the rate behind it and what it adds to your payment.",
    covers: [
      "Premium rates by down payment, from 2.8% to 4% of the loan",
      "The 0.2% surcharge on 30-year insured amortizations",
      "Sales tax on the premium: 8% in Ontario, 9% in Quebec, 6% in Saskatchewan",
      "The $1.5 million price limit for insured mortgages",
      "The minimum down payment: 5% of the first $500,000 and 10% of the rest",
      "The premium added to the mortgage and the payment",
    ],
    audience: "everyone",
    group: "buying",
    faqs: [
      {
        q: "How much is CMHC insurance?",
        a: "A share of the loan that depends on your down payment: 2.8% with 15% to 19.99% down, 3.1% with 10% to 14.99%, and 4% with 5% to 9.99%. A 30-year amortization adds 0.2%. The premium is added to the mortgage, so you pay it off with your payments.",
      },
      {
        q: "Do I pay tax on mortgage insurance?",
        a: "In Ontario, Quebec and Saskatchewan, yes: provincial sales tax of 8%, 9% and 6% on the premium. It can't be added to the mortgage, so it's paid in cash at closing.",
      },
      {
        q: "Is it only CMHC?",
        a: "Canada has three mortgage default insurers: CMHC, Sagen and Canada Guaranty. The calculator uses CMHC's published premiums; the other two charge similar rates.",
      },
      {
        q: "How do I avoid mortgage insurance?",
        a: "Put down at least 20% of the price. Insurance isn't required then.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "property-tax-calculator",
    calculator: "propertyTax",
    name: "Property tax",
    metaTitle: "Property Tax Calculator for Canada (City Rates)",
    metaDescription: `Estimate a home's yearly property tax from its assessed value, with ${PROPERTY_TAX_RATES_YEAR} rates for ${taxRates.length} Ontario municipalities, ${CANADA_TAX_RATES_YEAR} rates for ${otherTax.length} larger cities across Canada and a typical rate everywhere else.`,
    h1: "Property tax calculator",
    intro: `How much property tax will a home cost? Pick the municipality to use its total residential rate (Ontario's ${PROPERTY_TAX_RATES_YEAR} rates, and ${CANADA_TAX_RATES_YEAR} rates for Vancouver, Calgary, Edmonton, Winnipeg, Montréal, Halifax and other larger cities), or enter the rate for anywhere else in Canada, and see the yearly and monthly bill.`,
    covers: [
      `${PROPERTY_TAX_RATES_YEAR} total residential rates for ${taxRates.length} Ontario municipalities`,
      `${CANADA_TAX_RATES_YEAR} rates for ${otherTax.length} larger cities in the other provinces`,
      "Municipal and school or provincial tax in one rate",
      "The yearly and monthly bill",
      "A typical starting rate for every other place, to replace with your own",
    ],
    audience: "everyone",
    group: "owning",
    faqs: [
      {
        q: "How is property tax calculated in Ontario?",
        a: "The home's assessed value from MPAC times the municipality's total residential tax rate. That rate combines the municipal rate (upper and lower tier) and the provincial education rate.",
      },
      {
        q: "How is property tax calculated in the other provinces?",
        a: "The same way: the assessed value times the municipality's total residential rate. Who assesses differs (BC Assessment in BC, PVSC in Nova Scotia, the city in Alberta), and in Saskatchewan and Manitoba only part of the value is taxed, so the rates here are converted to a share of the full assessed value.",
      },
      {
        q: "Is property tax based on the price I paid?",
        a: "No. It's based on the assessed value, which is often below what a home sells for. The calculator works on the value you enter: use the assessment from the tax bill or MPAC for an accurate figure, or the price for a cautious one.",
      },
      {
        q: "Which Ontario municipality has the lowest property tax rate?",
        a: `Of the ${taxRates.length} municipalities on file, ${lowestTax[0]} has the lowest ${PROPERTY_TAX_RATES_YEAR} total residential rate (${pct(lowestTax[1])}) and ${highestTax[0]} the highest (${pct(highestTax[1])}). The Ontario median is ${pct(ONTARIO_MEDIAN_TAX_RATE)}. A lower rate doesn't always mean a lower bill: home values differ too.`,
      },
      {
        q: "Which Canadian city has the lowest property tax rate?",
        a: `Of the ${otherTax.length} larger cities outside Ontario on file, ${otherTax[0].name} has the lowest ${CANADA_TAX_RATES_YEAR} total residential rate (${pct(otherTax[0].rate)}) and ${otherTax.at(-1)!.name} the highest (${pct(otherTax.at(-1)!.rate)}). A lower rate doesn't always mean a lower bill: home values differ a lot between cities.`,
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "cost-of-owning-a-home-calculator",
    calculator: "ownership",
    name: "Cost of owning",
    metaTitle: "Cost of Owning a Home Calculator for Canada",
    metaDescription:
      "What does a home really cost each month? Add up the mortgage, property tax, home insurance, utilities, condo fees and a maintenance reserve for the true monthly cost of owning.",
    h1: "Cost of owning a home calculator",
    intro:
      "The mortgage is only part of it. Add property tax, home insurance, utilities, condo fees and money set aside for repairs to see what the home really costs each month.",
    covers: [
      "The mortgage payment, with Canadian compounding",
      "Property tax and home insurance",
      "Hydro, water and heating",
      "Condo fees",
      "A yearly maintenance reserve, spread over the months",
      "A breakdown of where each dollar goes",
    ],
    audience: "everyone",
    group: "owning",
    faqs: [
      {
        q: "How much should I budget for maintenance?",
        a: "A common rule of thumb is 1% to 3% of the home's value a year: more for an older house, less for a newer condo, where the condo fees cover much of the building's upkeep.",
      },
      {
        q: "Why is the cost of owning higher than the mortgage payment?",
        a: "Property tax, insurance, utilities and upkeep come on top of the mortgage, and together they often add several hundred dollars a month or more. Lenders count property tax, heating and half the condo fees when they check what you can afford.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "mortgage-prepayment-calculator",
    calculator: "prepayment",
    name: "Mortgage prepayment",
    metaTitle: "Mortgage Prepayment Calculator: Pay Off Your Mortgage Faster",
    metaDescription:
      "See how much interest and how many years you save by paying extra on your mortgage: a little more each month, a lump sum every year or one now. Canadian compounding, free.",
    h1: "Mortgage prepayment calculator",
    intro:
      "Pay a little extra and the mortgage is gone years sooner. Try an extra amount each month, a lump sum every year or one now, and see the interest you save and how much sooner you're mortgage-free.",
    covers: [
      "Extra with each monthly payment",
      "A lump sum every year, such as a bonus or a tax refund",
      "A one-time lump sum now",
      "Interest saved and time taken off the mortgage",
      "The balance year by year, with and without the extra payments",
    ],
    audience: "everyone",
    group: "owning",
    faqs: [
      {
        q: "How much can I prepay without a penalty?",
        a: "It depends on the lender and the mortgage. Many allow a lump sum of 10% to 20% of the original amount each year and let you raise the payment by a similar share. Check your mortgage terms before paying more.",
      },
      {
        q: "Should I prepay my mortgage or invest?",
        a: "Prepaying earns a guaranteed return equal to your mortgage rate. Investing, for example in a TFSA or RRSP, may earn more but isn't guaranteed. Many people do some of both.",
      },
      {
        q: "Do extra payments lower my regular payment?",
        a: "Usually not: the regular payment stays the same and the mortgage is paid off sooner. Some lenders let you lower the payment at renewal instead.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "mortgage-refinance-calculator",
    calculator: "refinance",
    name: "Refinance and renewal",
    metaTitle: "Mortgage Refinance and Renewal Calculator for Canada",
    metaDescription:
      "Should you renew, switch or refinance? Compare the payment at a new rate, the penalty for breaking early (three months' interest or the IRD), the equity you can take out and the break-even.",
    h1: "Mortgage refinance and renewal calculator",
    intro:
      "Compare your mortgage with a new rate. See the monthly savings, the penalty if you break the term early, how much equity you could take out and how long the savings take to pay back the cost.",
    covers: [
      "Monthly savings at the new rate and amortization",
      "The penalty: three months' interest or the interest rate differential",
      "Equity you could borrow, up to 80% of the home's value",
      "Break-even: the months until the savings cover the penalty and fees",
      "Renewing at the end of the term, with no penalty",
      "Fixed and variable current rates",
    ],
    audience: "everyone",
    group: "owning",
    faqs: [
      {
        q: "What's the difference between renewing and refinancing?",
        a: "Renewing starts a new term when the current one ends, with no penalty. Refinancing replaces the mortgage, often to take out equity or change the amortization; done before the term ends, it comes with a penalty.",
      },
      {
        q: "How much can I take out when I refinance?",
        a: "Up to 80% of the home's value, minus what you still owe. The calculator shows the most you could take out.",
      },
      {
        q: "When is it worth breaking my mortgage?",
        a: "When the savings over the rest of the term are more than the penalty and fees. The break-even shows how many months that takes; if it's longer than the time left in the term, waiting for renewal is usually cheaper.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "mortgage-penalty-calculator",
    calculator: "refinance",
    name: "Mortgage penalty",
    metaTitle: "Mortgage Penalty Calculator: IRD and 3 Months' Interest",
    metaDescription:
      "Estimate the penalty for breaking a mortgage early in Canada: three months' interest on a variable rate, or the greater of that and the interest rate differential (IRD) on a fixed rate.",
    h1: "Mortgage penalty calculator",
    intro:
      "Breaking a mortgage before the term ends costs a prepayment penalty. Enter the balance, your rate, the time left in the term and the lender's rate for that time, and see the penalty and how it was worked out.",
    covers: [
      "Three months' interest, the usual penalty on a variable rate",
      "The interest rate differential (IRD) on a fixed rate",
      "Whichever is greater, as most lenders charge",
      "Any time left in the term, up to 5 years",
      "Whether a lower rate saves enough to cover the penalty",
    ],
    audience: "everyone",
    group: "owning",
    preset: { refi: { monthsLeftInTerm: 24 } },
    faqs: [
      {
        q: "How is a mortgage penalty calculated in Canada?",
        a: "On a variable rate it's usually three months' interest. On a fixed rate it's the greater of three months' interest and the interest rate differential: the gap between your rate and the lender's current rate for the time left, applied to the balance for the months remaining.",
      },
      {
        q: "Why can a bank's penalty be higher than this estimate?",
        a: "Some lenders work out the interest rate differential from their posted rates, minus the discount you got when you signed, which can make the gap, and the penalty, much bigger. Ask your lender for a payout statement before you decide.",
      },
      {
        q: "Can I avoid the penalty?",
        a: "Wait for renewal, port the mortgage to your next home, or use your yearly prepayment privilege to pay down some of the balance first, if your lender allows it.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
  {
    slug: "bridge-loan-calculator",
    calculator: "bridge",
    name: "Bridge loan",
    metaTitle: "Bridge Loan Calculator: Buying Before You Sell in Canada",
    metaDescription:
      "What does it cost to buy your next home before the current one sells? Bridge loan interest, lender and legal fees, and the cost of carrying two homes between the closing dates.",
    h1: "Bridge loan calculator",
    intro:
      "Buying before your sale closes? A bridge loan covers the down payment until the sale money arrives. Enter the amount, the rate and the days between closings to see what the gap costs.",
    covers: [
      "Bridge loan interest, charged daily",
      "The lender's admin fee and the extra legal fee",
      "Carrying costs on both homes between the closings",
      "The total extra cost of buying first",
    ],
    audience: "everyone",
    group: "selling",
    faqs: [
      {
        q: "What is a bridge loan?",
        a: "A short-term loan that covers the down payment on your new home when it closes before your current home's sale. It's repaid from the sale money, usually within a few months.",
      },
      {
        q: "Do I need a firm sale to get a bridge loan?",
        a: "Most lenders want a firm, unconditional agreement of purchase and sale on your current home before they approve a bridge loan.",
      },
      {
        q: "How much does bridge financing cost?",
        a: "Interest is usually a few points above prime, charged daily, plus a lender admin fee and an extra legal fee. The calculator adds them up for the days between the closings, with the cost of carrying your current home in the meantime.",
      },
      { q: "Is this financial advice?", a: ESTIMATE },
    ],
  },
];

export const toolPath = (t: Tool) => `/tools/${t.slug}`;
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug)!;
