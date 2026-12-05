// Free public calculator pages (/tools/...). Free tools bring the most
// search traffic (Nevo's Postiz playbook); each page runs the real
// calculator and points agents to a full report. Keep every claim in step
// with the calculator it names.
import type { CalculatorId } from "@/components/globals/report/calculators/calculators-tab";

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
  faqs: { q: string; a: string }[];
};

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
      "Will a rental property cash flow? Free calculator for Canadian investors: monthly cash flow, cap rate and cash-on-cash return, with vacancy, maintenance, management and Canadian mortgage rules.",
    h1: "Rental property calculator",
    intro:
      "Does the rental pay? Enter the price, the rent and the real costs, and get monthly cash flow, cap rate and cash-on-cash return, with Canadian mortgage rules built in.",
    covers: [
      "Monthly cash flow after the mortgage and every cost",
      "Cap rate (net income ÷ price) and cash-on-cash return",
      "Vacancy, maintenance and management as a share of rent",
      "Property tax, insurance, condo fees and utilities",
    ],
    audience: "everyone",
    faqs: [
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
];

export const toolPath = (t: Tool) => `/tools/${t.slug}`;
export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug)!;
