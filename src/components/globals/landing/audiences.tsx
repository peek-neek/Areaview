// One page per kind of agent (/for/...). Each targets the narrow question
// that agent types into Google or ChatGPT, and only claims what the report
// really does: keep the copy in step with the product.
import type { ReactNode } from "react";
import { AmenitiesVisual } from "./visuals/amenities-visual";
import { CalculatorVisual } from "./visuals/calculator-visual";
import { CommuteVisual } from "./visuals/commute-visual";
import { CompareVisual } from "./visuals/compare-visual";
import { MarketingVisual } from "./visuals/marketing-visual";
import { PdfVisual } from "./visuals/pdf-visual";
import { SafetyVisual } from "./visuals/safety-visual";
import { SchoolsVisual } from "./visuals/schools-visual";
import { ScoreVisual } from "./visuals/score-visual";
import { VideoVisual } from "./visuals/video-visual";

export type AudienceChapter = {
  id: string;
  name: string;
  title: string;
  body: string;
  points: { lead: string; text: string }[];
  visual: ReactNode;
};

export type Audience = {
  slug: string;
  /** Short name for links and breadcrumbs. */
  label: string;
  /** Under 60 characters, so Google shows all of it. */
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  /** Two lines; the second is set in the brand colour. */
  headline: [string, string];
  intro: string;
  heroVisual: ReactNode;
  questionsTitle: string;
  questions: { q: string; a: string }[];
  chapters: AudienceChapter[];
  faqs: { q: string; a: string }[];
};

const COMPLIANCE_ANSWER =
  "It's written with human rights law and the provincial regulators' advertising rules (RECO, BCFSA, RECA, OACIQ and the rest) built in: it describes homes and places, never who should live there, and never labels a neighbourhood. You're still the licensee, so read it before you publish.";

export const AUDIENCES = {
  "listing-agents": {
    slug: "listing-agents",
    label: "Listing agents",
    metaTitle: "Is This Listing Worth Taking? For Canadian Listing Agents",
    metaDescription:
      "Check any Canadian address before the listing appointment. See how easy it will be to sell and why, then walk in with the neighbourhood research, compliant listing copy, a branded PDF and a map video.",
    eyebrow: "For listing agents",
    headline: ["Know if a listing", "is worth taking."],
    intro:
      "Type the address before you book the appointment. See how easy it will be to sell, what helps and what holds it back, then walk in with the research, the marketing and the numbers already done.",
    heroVisual: <ScoreVisual />,
    questionsTitle: "What you know before you knock.",
    questions: [
      {
        q: "Is it worth my time?",
        a: "The sell / rent / buy score rates the location and price point from 1 (hard) to 5 (very easy), with the fact and weight behind every factor. A hard sell shows up before you've spent an evening on it.",
      },
      {
        q: "What will the seller push back on?",
        a: "The analysis lists the top highlights and watch-outs. Enter the list price and it shows the household income a buyer needs to afford it, so you can talk about the buyer pool before you set the price.",
      },
      {
        q: "How do I win the listing?",
        a: "Open the analysis at the kitchen table, leave a branded PDF behind and send a view-only link afterwards. The seller sees the agent who clearly did the homework. Once it's listed, put the same link on the listing page and at the open house: on Pro, every visitor who unlocks the full analysis or requests a tour becomes a verified lead.",
      },
    ],
    chapters: [
      {
        id: "presentation",
        name: "Listing presentation",
        title: "An analysis worth leaving on the kitchen table.",
        body: "One click turns the analysis into a polished PDF: the property first, the scores explained, then every section on its own page with a linked contents page. Send the live version as a view-only link the seller can tap through on their phone.",
        points: [
          {
            lead: "Your branding",
            text: "logo or headshot, brokerage and contact details on every page, on Pro.",
          },
          {
            lead: "Seller net",
            text: "seller net sheet and commission calculators start from the list price.",
          },
          {
            lead: "Every figure sourced",
            text: "so the seller can see where each number came from.",
          },
        ],
        visual: <PdfVisual />,
      },
      {
        id: "listing-copy",
        name: "Listing copy",
        title: "Copy that sounds like you, and stays compliant.",
        body: "MLS descriptions in four tones, Instagram, Facebook and LinkedIn posts, an email and a five-stage campaign from Coming Soon to Sold, written from the home's real surroundings instead of generic adjectives.",
        points: [
          {
            lead: "Four tones",
            text: "Professional, Warm, Luxury and an MLS-length short version.",
          },
          {
            lead: "A whole campaign",
            text: "stage posts, a Reel script, a carousel and ad copy.",
          },
          {
            lead: "Regulator-aware",
            text: "describes the home and the places nearby, never who should live there.",
          },
        ],
        visual: <MarketingVisual />,
      },
      {
        id: "listing-video",
        name: "Map video",
        title: "A listing video, without filming a thing.",
        body: "A 30-second vertical map tour of the home: lines out to the groceries, the train station and the schools, each with its real travel time, under an AI voiceover and captions. Ready for Reels, TikTok and Stories the day you list.",
        points: [
          {
            lead: "Real places, real times",
            text: "every stop comes from the analysis, never a stock clip.",
          },
          {
            lead: "Script you can check",
            text: "every line on screen, with compliance flags highlighted.",
          },
          {
            lead: "Your sign-off",
            text: "ends on your logo, brokerage and contacts, on Pro.",
          },
        ],
        visual: <VideoVisual />,
      },
    ],
    faqs: [
      {
        q: "How do I know if a listing will be hard to sell?",
        a: "Run the address before the appointment. The sell / rent / buy score weighs daily errands, transit, commute, schools, safety, flood and noise, planned projects and, once you enter a list price, the income a buyer needs to afford it. Each factor shows its fact, so you can see exactly what holds the property back. It scores location and price point only, never condition or recent sales.",
      },
      {
        q: "Can I run an analysis before I've signed the listing?",
        a: "Yes. All you need is the address. Add the list price, beds and baths whenever you have them; the list price adds the price point factor to the score and fills in the calculators. Your first two analyses are free.",
      },
      {
        q: "Can I show the seller what they'll walk away with?",
        a: "Yes. The seller net sheet and commission calculators start from the list price, use your province's rules, and go into the PDF as three scenarios in clean tables.",
      },
      {
        q: "Can buyers book a showing or add my open house to their calendar from the link?",
        a: "Yes, on Pro. Add your open house dates in the home's details and the shared analysis shows each one with an Add to calendar button (Google Calendar, Apple Calendar or Outlook). A Request a tour button asks when suits them; once they confirm by a code sent by text or email, the request lands in your Leads tab and your inbox with their name, phone and preferred times. Share buttons post the link to Facebook, X, WhatsApp or LinkedIn in one tap.",
      },
      {
        q: "Will the listing copy pass my regulator's advertising rules?",
        a: COMPLIANCE_ANSWER,
      },
    ],
  },

  "buyer-agents": {
    slug: "buyer-agents",
    label: "Buyer agents",
    metaTitle: "Is It a Good Buy? Property Analysis for Canadian Buyer Agents",
    metaDescription:
      "Check any Canadian home before your buyer falls for it: crime compared with the province, highway and rail distances, flood regulation, commute, schools, affordability and closing costs, and up to five homes side by side.",
    eyebrow: "For buyer agents",
    headline: ["Is it a good buy", "for your client?"],
    intro:
      "Type the address and see the watch-outs before the showing: crime, noise, flood regulation, the commute and the schools. Then run affordability and closing costs, and put up to five homes side by side.",
    heroVisual: <CompareVisual />,
    questionsTitle: "The questions your buyer will ask. Answered first.",
    questions: [
      {
        q: "What doesn't the listing say?",
        a: "The watch-outs up front: crime severity compared with the province, the nearest highway and main rail line, airports, flood regulation where it's mapped, air quality and what's being built nearby.",
      },
      {
        q: "Can my client afford it?",
        a: "Affordability with the stress test, CMHC premiums, your province's land transfer tax with first-time buyer relief, closing costs and rent vs buy, starting from the list price.",
      },
      {
        q: "Which of these two should they pick?",
        a: "Put two to five analyses side by side: scores, errands, commute, schools, safety and the numbers, with the best home on every row marked. Add or swap a home at any time, then ask the chat about all of them at once.",
      },
    ],
    chapters: [
      {
        id: "watch-outs",
        name: "Watch-outs",
        title: "Facts your buyer should know before they offer.",
        body: "Crime severity compared with the province for every police service in Canada, highway and rail distances, airports and air quality, plus flood hazard maps wherever the province or conservation authority has mapped them and neighbourhood crime rates in Toronto, Ottawa, Vancouver, Edmonton and Winnipeg, each with its source.",
        points: [
          {
            lead: "Crime, compared",
            text: "the local police service's severity index next to the province's, from Statistics Canada.",
          },
          {
            lead: "Noise sources",
            text: "the nearest highway and main rail line anywhere in Canada, in metres.",
          },
          {
            lead: "No labels",
            text: "areas are never called safe, unsafe or high-crime: you give facts.",
          },
        ],
        visual: <SafetyVisual />,
      },
      {
        id: "buyer-commute",
        name: "Commute",
        title: "The real commute, at rush hour.",
        body: "The nearest train station, subway, LRT and bus stops, and door-to-door trips to downtowns and airports, timed at a weekday 8:00 a.m. departure by transit and by car.",
        points: [
          {
            lead: "Transit and car side by side",
            text: "so your buyer can weigh the train against the drive.",
          },
          {
            lead: "Their workplace",
            text: "ask the chat for a route to any address and it plans it live.",
          },
          {
            lead: "Every errand timed",
            text: "groceries, pharmacy, parks and 20 more categories, on foot and by car.",
          },
        ],
        visual: <CommuteVisual />,
      },
      {
        id: "buyer-schools",
        name: "Schools",
        title: "The nearest schools, in every system.",
        body: "The closest elementary and secondary schools (English and French, public and Catholic), with walk and drive times, anywhere in Canada. In Ontario and BC, test results (EQAO or FSA) next to the provincial average.",
        points: [
          {
            lead: "Every board",
            text: "not just the one closest to the home.",
          },
          {
            lead: "Test results in context",
            text: "EQAO in Ontario and FSA in BC, each result next to the provincial average.",
          },
          {
            lead: "Boundary-safe",
            text: "distances, never a promised catchment: confirm with the board.",
          },
        ],
        visual: <SchoolsVisual />,
      },
      {
        id: "buyer-numbers",
        name: "The numbers",
        title: "Run the numbers in front of your client.",
        body: "Calculators built on Canadian rules: semi-annual compounding, CMHC premiums, the stress test, every province's land transfer tax with first-time buyer relief, closing costs and rent vs buy, starting from the list price.",
        points: [
          {
            lead: "Monthly cost",
            text: "beside the list price: mortgage, property tax and condo fees, and the income a lender will want.",
          },
          {
            lead: "Cash to close",
            text: "down payment, land transfer tax, CMHC and closing costs in one total.",
          },
          {
            lead: "Rent vs buy",
            text: "for the client who isn't sure buying is the right move yet.",
          },
        ],
        visual: <CalculatorVisual />,
      },
    ],
    faqs: [
      {
        q: "How do I check a neighbourhood for a buyer client?",
        a: "Type the address. In a few minutes you have errands and transit timed on foot and by car, the rush-hour commute, the nearest schools, crime compared with the province, highway and rail distances, flood regulation where it's mapped, air quality and planned development, each with its source. Share it as a view-only link or a PDF.",
      },
      {
        q: "Does it show how close a home is to a highway or rail line?",
        a: "Yes. The analysis gives the distance to the nearest highway and main rail line anywhere in Canada, and flags nearby airports. Within 250 metres they also lower the flood and noise factor of the score.",
      },
      {
        q: "Does the analysis show what a home will cost each month?",
        a: "Yes. Beside the list price is the monthly cost: the mortgage payment (with CMHC insurance under 20% down), property tax at the city's rate, condo fees and heating, plus the household income a lender will want under the stress test. Change any figure in the calculators and it updates. Comparing two homes shows both side by side.",
      },
      {
        q: "Can I compare several homes for a buyer?",
        a: "Yes. Put up to five analyses side by side: every tab lined up row by row with the best home marked, and one chat that answers questions about all of them, like which has the shortest school run.",
      },
      {
        q: "Can I see how well a home fits what my buyer wants?",
        a: "Yes. Open Your priorities in the account menu and set them once (everyday errands, transit, commute, schools, safety, quiet and dry, growth nearby, affordability), each as skip, nice to have, important or a must-have. Every analysis then shows a fit score out of 100 with the fact behind each part and warns when a home falls short on a must-have. It reuses the analysis's own data, so it's instant, and it never uses facts about who lives in the area.",
      },
      {
        q: "Can I keep track of the homes a buyer has seen?",
        a: "Yes. Beside each address, mark the home as toured (with the day) and give it 1 to 5 stars. The ticks and stars show in your list of analyses, side by side when you compare homes, and on the dashboard's Recently opened row, so after a weekend of showings you can see at a glance which ones made the cut. Your take is private: it never shows on a shared link.",
      },
      {
        q: "Does it describe neighbourhoods as safe or unsafe?",
        a: "No. It gives facts with sources, such as the crime severity index next to the province's, and never labels an area. That keeps you on the right side of human rights law and your regulator's rules.",
      },
    ],
  },

  "rentals-and-investors": {
    slug: "rentals-and-investors",
    label: "Rentals and investors",
    metaTitle: "Will It Rent? Rental Property Analysis for Canadian Agents",
    metaDescription:
      "For agents with landlord and investor clients. See how easy any Canadian address will be to rent, what homes rent for in the area (CMHC), what tenants can reach on foot and by transit, and whether the numbers work: cash flow, cap rate and rent vs buy.",
    eyebrow: "For agents with landlord and investor clients",
    headline: ["Will it rent,", "and will it pay?"],
    intro:
      "Type any Canadian address and see how easy it will be to rent, from the errands, transit and commute tenants care about, and what homes that size rent for in the area. Then turn the rent into monthly cash flow, cap rate and cash-on-cash return for your investor client.",
    heroVisual: <AmenitiesVisual />,
    questionsTitle: "Before your client buys a rental.",
    questions: [
      {
        q: "Will tenants want to live here?",
        a: "The sell / rent / buy score weighs what tenants ask about first: groceries and errands on foot, the nearest rapid transit, and the rush-hour commute downtown. Every factor shows its fact.",
      },
      {
        q: "Will the numbers work?",
        a: "The rental calculator starts from CMHC's average rent for a home that size in the area, takes off vacancy, taxes, insurance, condo fees, maintenance and management, and gives monthly cash flow, cap rate and cash-on-cash return.",
      },
      {
        q: "Should my client rent or buy?",
        a: "The rent vs buy calculator compares the two over time with Canadian mortgage rules, for the client who is deciding which side of the lease to be on.",
      },
    ],
    chapters: [
      {
        id: "rent-ease",
        name: "Sell / rent / buy score",
        title: "How easy will it be to rent? One number, with the reasons.",
        body: "Errands, transit, commute, schools, safety, flood and noise and planned investment roll up into one 1-to-5 rating for each travel mode, so you can see whether a car-free tenant would be well served.",
        points: [
          {
            lead: "Walk or car",
            text: "the score follows the travel mode, judged against what's normal for it.",
          },
          {
            lead: "Transparent weights",
            text: "the analysis shows exactly how much each factor counts.",
          },
          {
            lead: "Location, honestly",
            text: "the score rates the location only, never the unit's condition or recent sales.",
          },
        ],
        visual: <ScoreVisual />,
      },
      {
        id: "rent-transit",
        name: "Transit",
        title: "What a tenant without a car can reach.",
        body: "The nearest train station, subway, LRT and bus stops, with door-to-door trips to downtowns and airports timed at weekday rush hour, by transit and by car.",
        points: [
          {
            lead: "Rapid transit first",
            text: "subway, LRT and train stations count more than bus stops.",
          },
          {
            lead: "Rush-hour times",
            text: "planned for a weekday 8:00 a.m. departure.",
          },
          {
            lead: "Any destination",
            text: "ask the chat for the route to a campus or hospital.",
          },
        ],
        visual: <CommuteVisual />,
      },
      {
        id: "rent-numbers",
        name: "Investor numbers",
        title: "Cash flow, cap rate and cash-on-cash, from the list price.",
        body: "Fifteen calculators built on Canadian rules, including a rental calculator with vacancy, maintenance and management, rent vs buy, CMHC premiums, every province's land transfer tax and closing costs.",
        points: [
          {
            lead: "Rental analysis",
            text: "monthly cash flow, cap rate and cash-on-cash return.",
          },
          {
            lead: "Area rents",
            text: "CMHC's average for the home's size is the starting rent, with real costs taken off.",
          },
          {
            lead: "In the PDF",
            text: "three scenarios of every calculation, in clean tables.",
          },
        ],
        visual: <CalculatorVisual />,
      },
    ],
    faqs: [
      {
        q: "How do I know if a property will rent easily?",
        a: "The sell / rent / buy score rates the location from 1 (hard) to 5 (very easy). It weighs daily errands, transit, commute, schools, safety, flood and noise and planned projects, and switches between walking and driving so you can judge it for a tenant without a car.",
      },
      {
        q: "What does the rental calculator show?",
        a: "Enter the rent, other income, vacancy, property tax, insurance, condo fees, utilities, maintenance and management. It gives monthly cash flow, cap rate (net income ÷ price) and cash-on-cash return, starting from the list price and your down payment.",
      },
      {
        q: "Does the analysis show what homes rent for in the area?",
        a: "Yes. The Neighbourhood tab shows CMHC's average rents for the home's metro area by bedroom count, with this home's size picked out, the gross yield and the monthly cash flow at that rent. They're averages for current tenants, so a new lease usually asks more: pair them with listings for similar units.",
      },
      {
        q: "Does the score use rent or sales data?",
        a: "No. The score rates location and price point only. CMHC's rents are shown beside it but don't change it, and it doesn't know recent sales or the condition of the unit, so pair it with your own comparables.",
      },
    ],
  },
} satisfies Record<string, Audience>;

export type AudienceSlug = keyof typeof AUDIENCES;

export const audienceList: Audience[] = Object.values(AUDIENCES);
