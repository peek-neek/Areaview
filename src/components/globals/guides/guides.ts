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
import { HOME_BUYERS_CREDIT, ONTARIO_HST_RELIEF } from "@/lib/finance/first-time-buyer";
import { minDownPayment } from "@/lib/finance/mortgage";
import { ONTARIO_MEDIAN_TAX_RATE, PROPERTY_TAX_RATES_YEAR } from "@/lib/finance/property-tax-rates";

/** A list a reader ticks off, saved in their browser (see checklist.tsx). */
export type GuideChecklist = {
  heading: string;
  intro: string;
  groups: {
    id: string;
    heading: string;
    items: { id: string; text: string; detail?: string; link?: { href: string; label: string } }[];
  }[];
};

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
  /** Shown first, before the sections, with its own entry in "On this page". */
  checklist?: GuideChecklist;
  sections: { id: string; heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  related: { href: string; label: string }[];
};

/** A GFM table; columns after the first are right-aligned figures unless `text`. */
const table = (head: string[], rows: string[][], text = false) =>
  [
    `| ${head.join(" | ")} |`,
    `| ${head.map((_, i) => (i === 0 || text ? "---" : "---:")).join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");

const UPDATED = "2026-12-05";
const NEW = "2026-12-12";
/** The first-time buyer guide, after the 2026 credit and Ontario HST changes. */
const FTB_UPDATED = "2026-12-14";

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

// This guide compares Ontario cities (one rate year, one assessment system).
const cityRows = AFFORDABILITY_CITIES.filter((c) => c.province === "ON").map((c) => ({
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
// Figures for the checklists and first-time buyer guide
// ---------------------------------------------------------------------------

const longDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
/** The home buyers' tax credit this year, e.g. "$1,400". */
const credit = money(HOME_BUYERS_CREDIT.amount * HOME_BUYERS_CREDIT.rate);
const ontarioReliefEnds = longDay(ONTARIO_HST_RELIEF.until);

const share = (x: number) => `${(x * 100).toFixed(1)}%`;
const closingSpread = `from about ${share(cheapest.r.closingCostShare)} of the price in ${cheapest.p.name} to ${share(priciest.r.closingCostShare)} in ${priciest.p.name}`;
const minDown = minDownPayment(CLOSING_EXAMPLE);

const FTB_PRICES = [400_000, 500_000, 800_000];
const ftbSaving = (p: (typeof LTT_PLACES)[number], price: number) =>
  placeTax(p, price, false).total - placeTax(p, price, true).total;
const ftbPlaces = LTT_PLACES.filter((p) => FTB_PRICES.some((v) => ftbSaving(p, v) > 0));
const ftbTable = table(
  ["Province or city", ...FTB_PRICES.map((v) => `Saved on ${money(v)}`)],
  ftbPlaces.map((p) => [`[${p.name}](${lttPlacePath(p)})`, ...FTB_PRICES.map((v) => money(ftbSaving(p, v)))]),
);
const ftbBest = ftbPlaces
  .map((p) => ({ p, s: ftbSaving(p, 800_000) }))
  .sort((a, b) => b.s - a.s)[0];

/** Rent rules that change each year, from ontario.ca, gov.bc.ca and the TAL. */
const RENT = {
  year: 2027,
  ontario: "1.9%",
  ontarioPrev: "2.1%",
  bc: "2.2%",
  bcPrev: "2.3%",
  quebecYear: 2026,
  quebec: "3.1%",
};

// ---------------------------------------------------------------------------
// The guides
// ---------------------------------------------------------------------------

export const GUIDES: Guide[] = [
  {
    slug: "home-buying-checklist-canada",
    label: "Home buying checklist",
    metaTitle: "Home Buying Checklist for Canada: Every Step, in Order",
    metaDescription:
      "A printable, step-by-step home buying checklist for Canada: budget and pre-approval, the FHSA and Home Buyers' Plan, house hunting, offer conditions, the lawyer, insurance and closing day. Tick each step off as you go.",
    h1: "The home buying checklist for Canada",
    lede: "Buying a home comes in five stages: get your money ready, find the home, make an offer, firm it up and close. Tick off each step below as you go. Your progress stays saved in this browser.",
    updated: NEW,
    readMinutes: 7,
    checklist: {
      heading: "The checklist",
      intro: "Work from top to bottom. Each step says why it matters, and links to the calculator or guide that helps with it.",
      groups: [
        {
          id: "money",
          heading: "Get your money ready",
          items: [
            {
              id: "credit",
              text: "Check your credit report and score",
              detail: "Equifax and TransUnion give you your report for free. Fix any errors before a lender pulls it.",
            },
            {
              id: "budget",
              text: "Work out what you can afford",
              detail: "Lenders cap housing costs at 39% of gross income, tested at a higher rate than the one you'll pay.",
              link: { href: "/tools/mortgage-affordability-calculator", label: "Affordability calculator" },
            },
            {
              id: "down-payment",
              text: "Save the down payment",
              detail: "At least 5% of the first $500,000 and 10% of the rest, or 20% from $1.5 million. Under 20% down, the mortgage needs default insurance.",
              link: { href: "/tools/down-payment-calculator", label: "Down payment calculator" },
            },
            {
              id: "fhsa-hbp",
              text: "Use your FHSA and the RRSP Home Buyers' Plan",
              detail: "An FHSA takes $8,000 a year, up to $40,000, and the HBP lets you borrow up to $60,000 from your RRSPs, tax-free.",
              link: { href: "/guides/first-time-home-buyer-programs-canada", label: "First-time buyer programs" },
            },
            {
              id: "closing-cash",
              text: "Set aside cash for closing costs",
              detail: `Land transfer tax, legal fees, title insurance and adjustments. On an ${money(CLOSING_EXAMPLE)} home that's ${closingSpread}.`,
              link: { href: "/tools/closing-costs-calculator", label: "Closing costs calculator" },
            },
            {
              id: "pre-approval",
              text: "Get a mortgage pre-approval",
              detail: "It tells you your ceiling and usually holds a rate for 90 to 120 days. Compare a bank, a credit union and a broker.",
              link: { href: "/mortgage-rates", label: "Today's rates" },
            },
          ],
        },
        {
          id: "looking",
          heading: "Find the home",
          items: [
            {
              id: "agent",
              text: "Choose a buyer's agent and read the agreement",
              detail: "Ask how they're paid, how long the buyer representation agreement lasts and what it commits you to.",
            },
            {
              id: "must-haves",
              text: "List your must-haves and deal-breakers",
              detail: "Bedrooms, commute, parking, condo or freehold. Rank them so you can decide quickly when the right home comes up.",
            },
            {
              id: "neighbourhood",
              text: "Research the neighbourhood",
              detail: "Visit at rush hour and at night. Check travel times, transit, flood risk and noise.",
              link: { href: "/guides/neighbourhood-report-for-buyers", label: "What to research" },
            },
            {
              id: "catchment",
              text: "Confirm the catchment school",
              detail: "The nearest school isn't always the assigned one, and boards change boundaries.",
              link: { href: "/school-catchments", label: "Find the catchment" },
            },
            {
              id: "owning-cost",
              text: "Price the full cost of owning",
              detail: "Mortgage, property tax, insurance, utilities, maintenance and any condo fee, not just the payment.",
              link: { href: "/tools/cost-of-owning-a-home-calculator", label: "Cost of owning calculator" },
            },
            {
              id: "condo",
              text: "Buying a condo? Use the condo checklist too",
              detail: "The condo documents, reserve fund and fees need their own review.",
              link: { href: "/guides/condo-buying-checklist-canada", label: "Condo checklist" },
            },
          ],
        },
        {
          id: "offer",
          heading: "Make an offer",
          items: [
            {
              id: "comparables",
              text: "Check what similar homes sold for",
              detail: "Ask your agent for recent sales nearby, not asking prices.",
              link: { href: "/tools/price-per-square-foot-calculator", label: "Price per square foot" },
            },
            {
              id: "financing-condition",
              text: "Make it conditional on financing",
              detail: "Five banking days is common, for the lender to approve this property. Leave it out only with a firm approval in hand.",
            },
            {
              id: "inspection-condition",
              text: "Make it conditional on a home inspection",
              detail: "An inspection costs a few hundred dollars and can find repairs worth tens of thousands. In a bidding war, inspect before you offer.",
            },
            {
              id: "deposit",
              text: "Have the deposit ready",
              detail: "Often around 5% of the price, due soon after the offer is accepted and held in trust. It counts toward your down payment.",
            },
            {
              id: "inclusions",
              text: "List everything that's included",
              detail: "Appliances, light fixtures, window coverings. If it isn't in the agreement, it isn't included.",
            },
            {
              id: "cooling-off",
              text: "Know whether you can back out",
              detail: "BC gives buyers of most homes 3 business days to rescind, for 0.25% of the price. Ontario has no cooling-off period on resale homes, but new condos bought from a builder have 10 days.",
            },
          ],
        },
        {
          id: "firm",
          heading: "After the offer is accepted",
          items: [
            {
              id: "lawyer",
              text: "Hire a real estate lawyer (a notary in Quebec)",
              detail: "Send them the agreement right away. They search the title, check for liens and handle the money.",
            },
            {
              id: "conditions",
              text: "Clear each condition by its deadline",
              detail: "Most conditions end the deal if they aren't waived in writing in time, so diarize every date.",
            },
            {
              id: "mortgage",
              text: "Finalize the mortgage",
              detail: "Send the lender the agreement, the listing, a job letter and proof of your down payment. Get the commitment in writing. Don't change jobs or take on new debt until closing.",
            },
            {
              id: "insurance",
              text: "Arrange home insurance from closing day",
              detail: "The lender won't release the mortgage funds without proof of coverage.",
            },
            {
              id: "utilities",
              text: "Set up utilities and book movers",
              detail: "Hydro, gas, water and internet in your name from closing day. Movers book up fast at month-end.",
            },
            {
              id: "walkthrough",
              text: "Book the final visit",
              detail: "Most agreements allow a visit before closing. Check the inclusions are there and nothing new is damaged.",
            },
          ],
        },
        {
          id: "closing",
          heading: "Closing day",
          items: [
            {
              id: "balance",
              text: "Send your lawyer the balance",
              detail: "The down payment less the deposit, plus closing costs and adjustments, a day or two before closing.",
            },
            {
              id: "sign",
              text: "Sign the closing documents",
              detail: "Usually at your lawyer's office in the days before closing.",
            },
            {
              id: "rebate",
              text: "Claim your first-time buyer land transfer tax relief",
              detail: "Where it applies, your lawyer usually claims it when the deed is registered.",
              link: { href: "/tools/land-transfer-tax-calculator", label: "Land transfer tax calculator" },
            },
            {
              id: "keys",
              text: "Pick up the keys",
              detail: "Once the deed is registered and the seller is paid, usually in the afternoon.",
            },
            {
              id: "after",
              text: "Change the locks and file the paperwork",
              detail: "Keep the statement of adjustments and closing package for tax time and for when you sell.",
            },
          ],
        },
      ],
    },
    sections: [
      {
        id: "timeline",
        heading: "How long it takes",
        body: "From pre-approval to keys usually takes two to four months: a few weeks or months of looking, about a week of conditions once an offer is accepted, and a closing date 30 to 90 days out. A pre-approval usually holds its rate for 90 to 120 days, so get it shortly before you start looking seriously.",
      },
      {
        id: "cash",
        heading: "The cash you need",
        body: `You need two amounts in cash: the **down payment** and the **closing costs**. On an ${money(CLOSING_EXAMPLE)} home the minimum down payment is ${money(minDown)}, and closing costs run ${closingSpread}, mostly land transfer tax. Lenders check you have both before they approve the mortgage. See every province in [closing costs by province](/guides/closing-costs-canada).`,
      },
      {
        id: "mistakes",
        heading: "Mistakes that cost buyers the most",
        body: [
          "- **Changing jobs or taking on debt before closing.** The lender can recheck your finances and withdraw the mortgage.",
          "- **A firm offer without financing approval.** If the lender values the home below the price, you make up the gap in cash.",
          "- **Forgetting closing costs.** Land transfer tax alone can be tens of thousands of dollars in Ontario and BC.",
          "- **Skipping the condo documents.** A thin reserve fund can mean a special assessment the year after you buy.",
          "- **Assuming the nearest school is the assigned one.** Check the catchment with the board.",
        ].join("\n"),
      },
    ],
    faqs: [
      {
        q: "What's the first step to buying a house in Canada?",
        a: "Check your credit and work out your budget, then get a mortgage pre-approval so you know your ceiling before you start looking.",
      },
      {
        q: "How much money do I need to buy a house in Canada?",
        a: `The down payment plus closing costs. On an ${money(CLOSING_EXAMPLE)} home the minimum down payment is ${money(minDown)}, and closing costs run ${closingSpread}.`,
      },
      {
        q: "Can I back out after my offer is accepted?",
        a: "Only through a condition in the agreement, such as financing or inspection, or in BC through the 3-business-day rescission period, which costs 0.25% of the price. Otherwise you can lose your deposit and be sued for the seller's losses.",
      },
    ],
    related: [
      { href: "/tools/mortgage-affordability-calculator", label: "Mortgage affordability calculator" },
      { href: "/tools/closing-costs-calculator", label: "Closing costs calculator" },
      { href: "/guides/first-time-home-buyer-programs-canada", label: "First-time buyer programs" },
    ],
  },

  {
    slug: "condo-buying-checklist-canada",
    label: "Condo buying checklist",
    metaTitle: "Condo Buying Checklist: What to Check Before You Buy",
    metaDescription:
      "What to check before you buy a condo in Canada: the status certificate, Form B or estoppel certificate, reserve fund, fees, special assessments, bylaws, insurance and minutes. A printable checklist you can tick off.",
    h1: "The condo buying checklist",
    lede: "With a condo you buy into a corporation as well as a unit, so its money and rules matter as much as the suite. Make your offer conditional on a review of the condo documents, and work through this list with your lawyer.",
    updated: NEW,
    readMinutes: 6,
    checklist: {
      heading: "The checklist",
      intro: "Most of these answers are in the condo certificate and the documents that come with it. Your lawyer reads them; this list helps you ask the right questions.",
      groups: [
        {
          id: "documents",
          heading: "Get the documents",
          items: [
            {
              id: "certificate",
              text: "Order the condo certificate",
              detail: "A status certificate in Ontario, a Form B information certificate in BC, an estoppel certificate in Alberta. It shows the fees, arrears, reserve fund and special assessments.",
            },
            {
              id: "condition",
              text: "Make the offer conditional on your lawyer's review",
              detail: "Give your lawyer a few business days to read the documents before the offer goes firm.",
            },
            {
              id: "governing",
              text: "Get the declaration, bylaws, rules and budget",
              detail: "In Ontario they come with the status certificate. Elsewhere, ask the seller or the property manager.",
            },
            {
              id: "minutes",
              text: "Read the last year or two of board and AGM minutes",
              detail: "Minutes show problems before they reach the budget: leaks, lawsuits, elevator repairs, insurance claims.",
            },
          ],
        },
        {
          id: "money",
          heading: "Check the money",
          items: [
            {
              id: "reserve",
              text: "Compare the reserve fund with its study",
              detail: "The reserve fund study plans major repairs decades ahead. A balance well below what the study calls for is a warning.",
            },
            {
              id: "fees",
              text: "Check what the fee covers and how it has changed",
              detail: "Heat, water, hydro, parking? Steady rises are normal; a sudden jump can mean the reserve is catching up.",
              link: { href: "/tools/condo-fee-calculator", label: "Condo fee calculator" },
            },
            {
              id: "assessments",
              text: "Ask about special assessments, approved or planned",
              detail: "A one-time bill to every owner when the reserve can't cover a repair. The certificate shows approved ones; the minutes show ones under discussion.",
            },
            {
              id: "arrears",
              text: "Confirm the unit has no arrears",
              detail: "Unpaid fees can become a lien on the unit.",
            },
            {
              id: "budget",
              text: "Check the budget for a deficit",
              detail: "A corporation spending more than it collects will raise fees or bill owners.",
            },
          ],
        },
        {
          id: "rules",
          heading: "Check the rules",
          items: [
            {
              id: "pets",
              text: "Pets",
              detail: "Limits on number, size or breed, and whether pets already living there are allowed to stay.",
            },
            {
              id: "rentals",
              text: "Renting out, including short-term rentals",
              detail: "Many buildings set minimum lease terms or ban short stays. In BC, strata corporations can no longer ban long-term rentals but can still limit short-term ones.",
            },
            {
              id: "renovations",
              text: "Renovations and flooring",
              detail: "Many buildings need approval for renovations and have rules on hard flooring and noise.",
            },
            {
              id: "parking",
              text: "Parking, locker and bike storage",
              detail: "Check whether each is owned, leased or exclusive-use, and that it's in the agreement.",
            },
            {
              id: "plans",
              text: "Anything else you plan to do",
              detail: "A home business, a barbecue on the balcony, an EV charger. Check before you buy, not after.",
            },
          ],
        },
        {
          id: "building",
          heading: "Check the building",
          items: [
            {
              id: "deductible",
              text: "Find the corporation's insurance deductible",
              detail: "Owners can be charged the deductible for damage that starts in their unit. Buy unit-owner insurance that covers it.",
            },
            {
              id: "lawsuits",
              text: "Ask about lawsuits and claims",
              detail: "The certificate discloses legal action involving the corporation.",
            },
            {
              id: "repairs",
              text: "Ask which major repairs are coming",
              detail: "Roof, windows, garage membrane, elevators. The reserve fund study and minutes give the dates.",
            },
            {
              id: "common-areas",
              text: "Walk the common areas",
              detail: "The lobby, garage, hallways and amenities show how well the building is run.",
            },
            {
              id: "inspection",
              text: "Inspect the unit itself",
              detail: "A condo inspection is shorter but still worth it: windows, plumbing, the heating and cooling unit and signs of leaks.",
            },
          ],
        },
        {
          id: "new-build",
          heading: "Buying new from a builder",
          items: [
            {
              id: "rescission",
              text: "Use the cooling-off period",
              detail: "Ontario gives 10 days to cancel a new condo bought from a builder. BC gives 7 days on a presale.",
            },
            {
              id: "occupancy",
              text: "Budget for interim occupancy fees (Ontario)",
              detail: "If you move in before the building is registered, you pay monthly occupancy fees that don't go toward the price.",
            },
            {
              id: "adjustments",
              text: "Check what can be added on closing",
              detail: "Development charges, utility hookups and warranty enrolment can be added at closing unless the agreement caps them.",
            },
            {
              id: "warranty",
              text: "Know your new home warranty",
              detail: "Tarion in Ontario; 2-5-10 home warranty coverage in BC.",
            },
            {
              id: "gst",
              text: "Claim the GST/HST new housing rebates",
              detail: "First-time buyers can get back all the GST on a new home up to $1 million.",
              link: { href: "/guides/first-time-home-buyer-programs-canada", label: "First-time buyer programs" },
            },
          ],
        },
      ],
    },
    sections: [
      {
        id: "why",
        heading: "Why a condo needs its own checklist",
        body: "When you buy a condo you get a unit and a share of the common elements, and you join the corporation that runs the building. Its reserve fund, insurance and rules decide what you'll pay later and what you can do in your own unit. A great suite in a building with a thin reserve can cost more over time than a plain suite in a well-run one.",
      },
      {
        id: "certificate",
        heading: "The condo certificate in each province",
        body: `${table(
          ["Province", "Document", "What it covers"],
          [
            ["Ontario", "Status certificate", "Fees and arrears, reserve fund and its latest study, budget, insurance, lawsuits and special assessments, with the declaration, bylaws and rules"],
            ["British Columbia", "Form B information certificate", "Strata fees and arrears, the contingency reserve fund, special levies, bylaws, rental restrictions and parking and storage"],
            ["Alberta", "Estoppel certificate", "Contributions owed on the unit, the reserve fund, special levies and legal action"],
          ],
          true,
        )}\n\nOther provinces have similar documents. Your lawyer orders and reviews them.`,
      },
      {
        id: "red-flags",
        heading: "Red flags",
        body: [
          "- A reserve fund well below what the latest study calls for.",
          "- A special assessment approved, or under discussion in the minutes.",
          "- A lawsuit involving the corporation.",
          "- A high insurance deductible in a building with a history of water claims.",
          "- Fees that jumped, or many units in arrears.",
          "- The same unresolved repair coming up meeting after meeting.",
        ].join("\n"),
      },
      {
        id: "fees",
        heading: "Condo fees and what you can borrow",
        body: "Lenders count half of the monthly condo fee in your debt ratios, alongside the mortgage payment, property tax and heating, so a high fee lowers what you can borrow. Try it in the [condo fee calculator](/tools/condo-fee-calculator) and the [affordability calculator](/tools/mortgage-affordability-calculator).",
      },
    ],
    faqs: [
      {
        q: "What is a status certificate?",
        a: "In Ontario, a document from the condo corporation that shows the unit's fees and arrears, the reserve fund, budget, insurance, lawsuits and special assessments, with the declaration, bylaws and rules attached. The buyer's lawyer reviews it before the offer goes firm. BC's equivalent is the Form B, and Alberta's is the estoppel certificate.",
      },
      {
        q: "What is a healthy condo reserve fund?",
        a: "One that matches what the latest reserve fund study says it should hold, with contributions on schedule. There's no single number; compare the balance with the study.",
      },
      {
        q: "Can a condo stop me from renting out my unit?",
        a: "Many condo corporations set rules on rentals, such as minimum lease terms or bans on short stays, so check the declaration, bylaws and rules. In BC, strata corporations can no longer ban long-term rentals but can still limit short-term rentals.",
      },
    ],
    related: [
      { href: "/tools/condo-fee-calculator", label: "Condo fee calculator" },
      { href: "/guides/home-buying-checklist-canada", label: "Home buying checklist" },
      { href: "/tools/closing-costs-calculator", label: "Closing costs calculator" },
    ],
  },

  {
    slug: "first-time-home-buyer-programs-canada",
    label: "First-time buyer programs",
    metaTitle: "First-Time Home Buyer Programs in Canada, Explained",
    metaDescription:
      "Every first-time home buyer program in Canada: the FHSA, the RRSP Home Buyers' Plan, the home buyers' tax credit, the GST/HST rebate on new homes, 30-year insured mortgages and land transfer tax relief by province.",
    h1: "First-time home buyer programs in Canada",
    lede: `First-time buyers can save in a tax-free FHSA, borrow up to $60,000 from their RRSPs, claim a ${credit} tax credit and, on a new home, get back the GST. Several provinces also cut land transfer tax, by up to ${money(ftbBest.s)} in ${ftbBest.p.name} on an $800,000 home.`,
    updated: FTB_UPDATED,
    readMinutes: 7,
    sections: [
      {
        id: "at-a-glance",
        heading: "Every program at a glance",
        body: table(
          ["Program", "What you get", "Good to know"],
          [
            ["[First Home Savings Account (FHSA)](#fhsa)", "Deduct up to $8,000 a year, $40,000 in all, and withdraw tax-free for a home", "Room starts the year you open it, so open one early"],
            ["[RRSP Home Buyers' Plan](#hbp)", "Withdraw up to $60,000 from your RRSPs tax-free", "Repaid over 15 years"],
            ["[First-time home buyers' tax credit](#tax-credit)", `${credit} off your income tax`, "Claimed for the year you buy"],
            ["[GST/HST rebate on new homes](#gst)", "All the GST, or the federal part of the HST, on a new home up to $1 million", `Phases out up to $1.5 million; in Ontario, up to $130,000 of the HST for agreements signed by ${ontarioReliefEnds}`],
            ["[30-year insured mortgages](#amortization)", "Lower payments with under 20% down", "More interest over the life of the loan"],
            ["[Land transfer tax relief](#land-transfer-tax)", `Up to ${money(ftbBest.s)} off on an $800,000 home`, "Ontario, Toronto, BC, Quebec, Montréal and PEI"],
          ],
          true,
        ),
      },
      {
        id: "who",
        heading: "Who counts as a first-time buyer",
        body: "For the FHSA, the Home Buyers' Plan and the tax credit, you're a first-time buyer if you didn't live in a home that you or your current spouse or common-law partner owned in the current year or the four years before. So someone who sold a home five or more years ago can qualify again.\n\nLand transfer tax relief is stricter. Ontario's refund and BC's exemption require that you have never owned a home anywhere in the world, and each province adds its own conditions on residency and the price.",
      },
      {
        id: "fhsa",
        heading: "First Home Savings Account (FHSA)",
        body: [
          "- **Contribute** up to $8,000 a year, to a lifetime limit of $40,000. Up to $8,000 of unused room carries forward to the next year.",
          "- **Deduct** contributions from your income, like an RRSP.",
          "- **Withdraw** contributions and growth tax-free to buy a qualifying first home.",
          "- **Open it early.** Room only starts building the year you open the account, even with nothing in it.",
          "- If you don't buy, you can move the money to your RRSP without using RRSP room. The account can stay open for up to 15 years.",
        ].join("\n"),
      },
      {
        id: "hbp",
        heading: "RRSP Home Buyers' Plan",
        body: "The Home Buyers' Plan lets you withdraw up to **$60,000** from your RRSPs, tax-free, to buy or build a first home. Each buyer has their own limit, so a couple can take out up to $120,000. You repay it to your RRSP over 15 years; any year's repayment you miss is added to your income.\n\nRepayment normally starts in the second year after the withdrawal. For a first withdrawal made from 2022 to 2028 it's deferred to the fifth year: withdraw in 2026, and repayments start in 2031. You can use the HBP and an FHSA for the same home.\n\nRRSP contributions made less than 90 days before the withdrawal can't be deducted, so put the money in early.",
      },
      {
        id: "tax-credit",
        heading: "First-time home buyers' tax credit",
        body: `Claim $10,000 on your tax return for the year you buy a qualifying home, which cuts your federal tax by **${credit}** for ${HOME_BUYERS_CREDIT.year} (the credit is worked out at the lowest federal tax rate, now ${Math.round(HOME_BUYERS_CREDIT.rate * 100)}%). You and your spouse or common-law partner can split it, as long as the total is no more than ${credit}.`,
      },
      {
        id: "gst",
        heading: "GST/HST rebate on new homes",
        body: `First-time buyers get back **100% of the GST**, or the federal part of the HST, on a new home worth up to $1 million: up to $50,000. The rebate shrinks between $1 million and $1.5 million. It covers a new home bought from a builder or one you build yourself, for agreements signed on or after May 27, 2025, and sits on top of the existing GST/HST new housing rebate.\n\n**In Ontario**, a matching provincial rebate returns up to $80,000 of Ontario's part of the HST, on the same conditions. On top of that, for agreements signed from April 1, 2026 to ${ontarioReliefEnds}, Ontario's temporary HST relief covers **any** buyer of a new home they'll live in, first-time or not: the whole 13% HST on a home up to $1 million, a flat $130,000 up to $1.5 million, and less above that, down to $24,000 at $1.85 million.\n\nAdd up what you'd get, with land transfer tax relief and the tax credit, in the [first-time home buyer calculator](/tools/first-time-home-buyer-calculator).`,
      },
      {
        id: "amortization",
        heading: "30-year insured mortgages",
        body: "With less than 20% down, a mortgage needs default insurance. First-time buyers, and anyone buying a newly built home, can take an insured mortgage over 30 years instead of 25. The payment is lower, but you pay more interest overall. Insured mortgages are available on homes up to $1.5 million. Compare both in the [mortgage payment calculator](/tools/mortgage-payment-calculator), and see the premium in the [CMHC insurance calculator](/tools/cmhc-mortgage-insurance-calculator).",
      },
      {
        id: "land-transfer-tax",
        heading: "Land transfer tax relief, by province",
        body: `What an eligible first-time buyer saves, worked out with the same rules as our [land transfer tax calculator](/tools/land-transfer-tax-calculator). Click a place for its rules.\n\n${ftbTable}\n\nIn the other provinces and territories, our calculator charges first-time buyers the same as everyone else. Alberta, Saskatchewan, Newfoundland and Labrador and the territories charge only land titles or registration fees.`,
      },
      {
        id: "stack",
        heading: "How it adds up",
        body: `The programs stack. A couple who each max out an FHSA ($40,000) and the Home Buyers' Plan ($60,000) can put **$200,000** toward a down payment, before any growth in the FHSAs. Add the ${credit} tax credit, land transfer tax relief where they live and, on a new home, the GST rebate: the [first-time home buyer calculator](/tools/first-time-home-buyer-calculator) adds it all up. Work out the down payment you need with the [down payment calculator](/tools/down-payment-calculator).`,
      },
    ],
    faqs: [
      {
        q: "Can I use the FHSA and the Home Buyers' Plan together?",
        a: "Yes. You can withdraw from your FHSA and take up to $60,000 from your RRSPs under the Home Buyers' Plan for the same home, as long as you meet each program's conditions.",
      },
      {
        q: "Who is a first-time home buyer in Canada?",
        a: "For the FHSA, the Home Buyers' Plan and the tax credit, someone who didn't live in a home they or their current spouse owned in the current year or the four years before. Ontario's and BC's land transfer tax relief require never having owned a home anywhere.",
      },
      {
        q: "How much can a couple put toward a down payment from these programs?",
        a: "Up to $200,000 between them: $40,000 each from an FHSA, plus any growth, and $60,000 each from their RRSPs under the Home Buyers' Plan.",
      },
      {
        q: "Do first-time buyers pay land transfer tax?",
        a: `In Ontario, Toronto, BC, Quebec, Montréal and PEI they get relief, worth up to ${money(ftbBest.s)} in ${ftbBest.p.name} on an $800,000 home. Elsewhere they pay the same as other buyers.`,
      },
    ],
    related: [
      { href: "/tools/first-time-home-buyer-calculator", label: "First-time home buyer calculator" },
      { href: "/tools/down-payment-calculator", label: "Down payment calculator" },
      { href: "/tools/land-transfer-tax-calculator", label: "Land transfer tax calculator" },
    ],
  },

  {
    slug: "tenant-rights-canada",
    label: "Tenant rights by province",
    metaTitle: "Tenant Rights in Canada: Rent Increases and Deposits",
    metaDescription: `Rent increase limits, deposits and notice rules for tenants in Ontario, BC, Alberta and Quebec: the ${RENT.year} guidelines (${RENT.ontario} in Ontario, ${RENT.bc} in BC), what a landlord can charge up front and how much notice they must give.`,
    h1: "Tenant rights in Canada: rent increases, deposits and notice",
    lede: `For ${RENT.year}, Ontario caps most rent increases at ${RENT.ontario} and BC at ${RENT.bc}. Alberta has no cap, and Quebec sets increases with a tribunal formula. In all four provinces rent can go up only once every 12 months, with written notice.`,
    updated: NEW,
    readMinutes: 6,
    checklist: {
      heading: "Before you sign a lease",
      intro: "A short list to work through before you sign, whichever province you rent in.",
      groups: [
        {
          id: "before",
          heading: "Before you sign",
          items: [
            {
              id: "lease",
              text: "Get the lease in writing",
              detail: "Ontario requires the government's standard lease for most rentals. Read who pays each utility and whether parking is included.",
            },
            {
              id: "rent-control",
              text: "Find out whether the unit is rent-controlled",
              detail: "In Ontario, units first occupied after November 15, 2018 have no cap on increases.",
            },
            {
              id: "deposit",
              text: "Check the deposit is within the legal limit",
              detail: "Ontario allows only a last month's rent deposit; BC, half a month's rent; Alberta, one month's; Quebec, none.",
            },
            {
              id: "landlord",
              text: "Confirm who the landlord is",
              detail: "Get their full name and address for notices, and never pay a deposit before seeing the unit.",
            },
          ],
        },
        {
          id: "move-in",
          heading: "When you move in",
          items: [
            {
              id: "inspection",
              text: "Do a move-in inspection, with photos",
              detail: "BC and Alberta require a written condition inspection report. Elsewhere, take dated photos of every room.",
            },
            {
              id: "insurance",
              text: "Buy tenant insurance",
              detail: "The landlord's insurance doesn't cover your belongings or your liability. Many leases require it.",
            },
            {
              id: "receipts",
              text: "Keep receipts for rent and deposits",
              detail: "Pay in a way that leaves a record, and keep copies of every notice.",
            },
          ],
        },
      ],
    },
    sections: [
      {
        id: "compared",
        heading: "The rules in each province",
        body: `${table(
          ["Province", `Rent increase limit, ${RENT.year}`, "Notice of an increase", "Deposit allowed"],
          [
            ["Ontario", `${RENT.ontario} (${RENT.ontarioPrev} in ${RENT.year - 1}), on units first occupied by November 15, 2018`, "90 days in writing, once every 12 months", "Last month's rent only"],
            ["British Columbia", `${RENT.bc} (${RENT.bcPrev} in ${RENT.year - 1})`, "3 full months, once every 12 months", "Half a month's rent, plus half for a pet"],
            ["Alberta", "No limit", "3 months on a monthly tenancy, once every 365 days", "Up to one month's rent"],
            ["Quebec", `Set with the tribunal's formula; ${RENT.quebec} base in ${RENT.quebecYear}`, "3 to 6 months before a 12-month lease ends", "None; at most the first month's rent in advance"],
          ],
          true,
        )}`,
      },
      {
        id: "ontario",
        heading: "Ontario",
        body: [
          `- **Rent increases.** The guideline is ${RENT.ontario} for ${RENT.year} and can't exceed 2.5%. A landlord can raise the rent once every 12 months with 90 days' written notice on the Landlord and Tenant Board's form; a bigger increase needs the Board's approval.`,
          "- **Exempt units.** Units first occupied for residential purposes after November 15, 2018 aren't covered by the guideline, and a landlord can set any rent for a new tenant.",
          "- **Deposits.** Only a rent deposit, for the last month, of up to one month's rent. The landlord pays interest on it each year at the guideline rate. Damage deposits aren't allowed; a refundable key deposit is.",
          "- **Ending a tenancy.** A tenant gives 60 days' written notice, ending on the last day of a rental period. A landlord can evict only for a reason the law allows, and only with an order from the Board.",
        ].join("\n"),
      },
      {
        id: "british-columbia",
        heading: "British Columbia",
        body: [
          `- **Rent increases.** The limit is ${RENT.bc} for ${RENT.year}. A landlord can raise the rent once every 12 months with three full months' notice on the approved form. The limit applies to new buildings too, but not between tenants.`,
          "- **Deposits.** A security deposit of up to half a month's rent, and a pet damage deposit of up to half a month's rent. The landlord returns them, with interest, within 15 days of the later of the end of the tenancy and getting your forwarding address.",
          "- **Ending a tenancy.** On a month-to-month tenancy, a tenant gives one full month's written notice. Disputes go to the Residential Tenancy Branch.",
        ].join("\n"),
      },
      {
        id: "alberta",
        heading: "Alberta",
        body: [
          "- **Rent increases.** There's no limit on the amount, but rent can go up only once every 365 days. On a monthly tenancy, the landlord gives three full months' written notice.",
          "- **Deposits.** A security deposit of up to one month's rent, held in trust with interest, and returned within 10 days after you move out, less any documented deductions.",
          "- **Disputes** go to the Residential Tenancy Dispute Resolution Service or the courts.",
        ].join("\n"),
      },
      {
        id: "quebec",
        heading: "Quebec",
        body: [
          `- **Rent increases.** The landlord sends notice of an increase 3 to 6 months before a lease of 12 months or more ends. You have one month to refuse it and keep your lease. The landlord can then ask the Tribunal administratif du logement to set the rent, using its formula; the base was ${RENT.quebec} for ${RENT.quebecYear} on a unit with no major work, and the tribunal publishes new figures each January.`,
          "- **New buildings.** A lease in a building less than five years old can exclude the tribunal's review. Check section F of the lease.",
          "- **Deposits.** A landlord can't ask for a security or damage deposit; the most they can collect up front is the first month's rent.",
        ].join("\n"),
      },
      {
        id: "everywhere",
        heading: "Rights you have everywhere",
        body: [
          "- **Notice before entry.** Outside emergencies, a landlord must give written notice, usually at least 24 hours, before coming in.",
          "- **Repairs.** The landlord must keep the unit in good repair. Don't hold back rent on your own; apply to your province's tenancy board.",
          "- **No discrimination.** Every province's human rights code forbids refusing a tenant on protected grounds such as family status, ethnic origin, religion, disability or source of income.",
          "- **Eviction needs a process.** A landlord can't change the locks or remove your belongings without a tribunal order.",
        ].join("\n"),
      },
      {
        id: "buying",
        heading: "Thinking of buying instead?",
        body: "Compare renting and buying over the years you plan to stay with the [rent vs buy calculator](/tools/rent-vs-buy-calculator), and see what first-time buyers get from the FHSA, the Home Buyers' Plan and land transfer tax relief in [first-time buyer programs](/guides/first-time-home-buyer-programs-canada).",
      },
    ],
    faqs: [
      {
        q: `How much can my landlord raise the rent in ${RENT.year}?`,
        a: `In Ontario, ${RENT.ontario} on most units first occupied by November 15, 2018. In BC, ${RENT.bc}. Alberta has no limit, and in Quebec the tenant can refuse and the tribunal sets the rent with its formula.`,
      },
      {
        q: "Can a landlord ask for a security deposit in Ontario?",
        a: "No. An Ontario landlord can collect only a rent deposit of up to one month's rent, used for the last month and earning interest each year at the guideline rate, plus a refundable key deposit.",
      },
      {
        q: "Are new buildings exempt from rent control?",
        a: "In Ontario, units first occupied after November 15, 2018 are exempt from the guideline. BC's limit applies to new buildings. In Quebec, a lease in a building less than five years old can exclude the tribunal's review.",
      },
    ],
    related: [
      { href: "/tools/rent-vs-buy-calculator", label: "Rent vs buy calculator" },
      { href: "/guides/first-time-home-buyer-programs-canada", label: "First-time buyer programs" },
      { href: "/tools/rental-property-calculator", label: "Rental property calculator" },
    ],
  },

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
    metaDescription: `The household income needed for a $1,000,000 home in ${cityRows.length} Ontario cities, from ${money(lowCity.need)} in ${lowCity.c.name} to ${money(highCity.need)} in ${highCity.c.name}, with each city's ${PROPERTY_TAX_RATES_YEAR} property tax rate and the stress test.`,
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
        body: "List the nearest elementary and secondary schools with travel times. In Ontario (EQAO) and BC (FSA) you can add test results against the provincial average. Always tell buyers to **confirm the catchment with the school board**: boundaries change, and a nearby school isn't always the assigned one.",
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
        a: "Statistics Canada publishes a crime severity index by police service area, and some police services publish neighbourhood-level data: Toronto, Ottawa, Vancouver, Edmonton and Winnipeg among them.",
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
