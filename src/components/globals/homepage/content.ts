import { formatCad } from "@/lib/billing";
import { BASIC_LIMITS, PLAN_LIMITS } from "@/lib/plan-limits";

export const site = {
  name: "Areaview",
  tagline: "AI property analysis for real estate agents",
  /**
   * Canonical origin for metadata, OG images, the sitemap and JSON-LD. Set
   * NEXT_PUBLIC_SITE_URL to the custom domain; on Vercel it otherwise falls
   * back to the project's production domain (a system env var).
   */
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
};

/**
 * Canonical plus hreflang for a page: every page is for English-speaking
 * Canada (en-CA), which tells search engines to show it to Canadian
 * searchers. x-default points at the same page for everyone else.
 */
export const canadaAlternates = (path: string) => ({
  canonical: path,
  languages: { "en-CA": path, "x-default": path },
});

/** Schema.org: the only country Areaview's data covers. */
export const CANADA = { "@type": "Country", name: "Canada" } as const;

/** Who runs Areaview, for the privacy policy and terms. */
export const legal = {
  operator: "Areaview",
  province: "Ontario",
  contactEmail: "neeraj.webdev26@gmail.com",
  /** Shown as "Last updated"; change it whenever either page changes. */
  updated: "December 12, 2026",
};

export const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

/**
 * Plans on the pricing table (C$, before tax); also the homepage's JSON-LD
 * offers. Basic is for everyone, Starter for buyers, Pro for sellers and
 * their agents. Annual = 10 × monthly (2 months free). Must match the Stripe
 * prices (scripts/stripe-reprice.mts creates them from these figures);
 * allowances come from lib/plan-limits, which the server enforces.
 */
export const pricingPlans = [
  {
    id: "basic",
    name: "Basic",
    for: "Try it on two homes and compare them, free.",
    monthly: 0,
    annual: 0,
    ...BASIC_LIMITS,
    highlight: false,
  },
  {
    id: "starter",
    name: "Starter",
    for: "For buyers: analyse every home on your list.",
    monthly: 29,
    annual: 290,
    ...PLAN_LIMITS.starter,
    highlight: false,
  },
  {
    id: "pro",
    name: "Pro",
    for: "For sellers and agents: market the home and collect verified leads.",
    monthly: 79,
    annual: 790,
    ...PLAN_LIMITS.pro,
    highlight: true,
  },
] as const;

const [, STARTER, PRO] = pricingPlans;

/** Under the address box on landing pages. */
export const PRICING_TAGLINE = `${BASIC_LIMITS.reports} free analyses · No card needed · From ${formatCad(STARTER.monthly)} a month`;

export const exampleAddresses = [
  "100 Queen St W, Toronto, ON",
  "800 Robson St, Vancouver, BC",
  "275 Rue Notre-Dame E, Montréal, QC",
  "5440 Spring Garden Rd, Halifax, NS",
];

/** Every source the reports actually read from. */
export const dataSources = [
  "Google Maps Platform (Places, Routes, Static Maps, Air Quality)",
  "Statistics Canada (2021 Census, crime severity, school list, New Housing Price Index)",
  "CMHC (rents, housing starts)",
  "Bank of Canada (policy, prime and posted mortgage rates)",
  "Police open data for neighbourhood crime rates (Toronto, Ottawa, Vancouver, Edmonton and Winnipeg police services)",
  "Land Information Ontario (road and rail networks)",
  "Transport Canada National Highway System",
  "North American Rail Network (US DOT, with Transport Canada)",
  "Ontario conservation authorities (flood and erosion regulated areas)",
  "Provincial flood hazard mapping from every other province, Yukon's flood maps and Halifax's flood maps",
  "Ontario school data and EQAO results",
  "BC Foundation Skills Assessment (FSA) results",
  "School boards' open attendance boundaries (HWDSB, WRDSB, OCSB, Edmonton Public, Winnipeg SD, HRCE, Surrey)",
  "Ontario Builds, Alberta Major Projects, BC Major Projects Inventory",
  "Infrastructure Canada (federally funded projects)",
  "Municipal open data (development applications)",
];

export type ReportItem = {
  label: string;
  source?: string;
  available: boolean;
};

export type ReportSection = {
  id: string;
  title: string;
  summary: string;
  items: ReportItem[];
  agentOnly?: boolean;
};

export const reportSections: ReportSection[] = [
  {
    id: "cover",
    title: "Cover page",
    summary:
      "A branded first page with a map of the home and your contact details.",
    items: [
      {
        label: "Map of the home, address and analysis date",
        source: "Google",
        available: true,
      },
      {
        label: "Your logo, photo, name, phone, email and brokerage",
        source: "Saved branding",
        available: true,
      },
    ],
  },
  {
    id: "snapshot",
    title: "Snapshot summary",
    summary: "The one-page overview of the property and the area.",
    items: [
      {
        label: "AI headline summary of the property and area",
        source: "AI",
        available: true,
      },
      {
        label: "Key facts: type, beds, baths, size and price",
        available: true,
      },
      {
        label: "Top 5 highlights and top 3 watch-outs",
        source: "AI",
        available: true,
      },
      {
        label: "Walking and driving scores for everyday places, transit and schools",
        available: true,
      },
    ],
  },
  {
    id: "property",
    title: "Property details",
    summary: "Lot, zoning and permit history alongside the details you enter.",
    items: [
      {
        label: "Beds, baths, sq ft, year built, taxes, condo fees and features",
        source: "Agent-entered",
        available: true,
      },
      {
        label: "Lot size, shape and boundaries",
        source: "Provincial parcel data",
        available: false,
      },
      {
        label: "Zoning and permitted use",
        source: "City open data",
        available: false,
      },
      {
        label: "Building permits and development applications",
        source: "City open data",
        available: false,
      },
    ],
  },
  {
    id: "maps",
    title: "Maps and visuals",
    summary: "Every part of the analysis on a map.",
    items: [
      {
        label: "Location map with nearby places pinned",
        source: "Google",
        available: true,
      },
      {
        label: "Interactive maps of amenities, transit and schools",
        source: "Google",
        available: true,
      },
      {
        label: "Solar and roof potential",
        source: "Google Solar API",
        available: false,
      },
    ],
  },
  {
    id: "neighbourhood",
    title: "Neighbourhood and amenities",
    summary:
      "What's nearby, how long it takes to get there, and what daily life looks like.",
    items: [
      {
        label:
          "Groceries, cafes, parks, gyms, pharmacies and hospitals with walk times",
        source: "Google Places",
        available: true,
      },
      {
        label: "Transit stops and lines",
        source: "Google, transit agencies",
        available: true,
      },
      {
        label: "Commute times to downtown and key hubs",
        source: "Google Routes",
        available: true,
      },
      { label: "A day in this neighbourhood", source: "AI", available: true },
      {
        label: "Nearby schools and catchment areas",
        source: "Public school data",
        available: false,
      },
    ],
  },
  {
    id: "demographics",
    title: "Demographics",
    summary: "Who lives in the area, from census data.",
    items: [
      {
        label: "Age, household makeup, income and languages",
        source: "Statistics Canada",
        available: true,
      },
      {
        label: "Renters vs owners",
        source: "Statistics Canada",
        available: true,
      },
    ],
  },
  {
    id: "safety",
    title: "Safety and environment",
    summary: "Crime, flood risk, air quality and noise around the property.",
    items: [
      { label: "Air quality", source: "Google", available: true },
      {
        label: "Crime statistics",
        source: "Police open data",
        available: false,
      },
      {
        label: "Flood zones and regulated areas",
        source: "Conservation authorities and provincial flood maps",
        available: false,
      },
      {
        label: "Noise and traffic sources",
        source: "OpenStreetMap",
        available: false,
      },
    ],
  },
  {
    id: "outlook",
    title: "Future outlook",
    summary: "What's planned nearby that could change the area.",
    items: [
      {
        label: "Nearby development and rezoning applications",
        source: "City open data",
        available: false,
      },
      {
        label: "Planned transit and infrastructure projects",
        source: "Ontario Builds, Alberta and BC major projects, Infrastructure Canada",
        available: true,
      },
    ],
  },
  {
    id: "money",
    title: "Money",
    summary: "Payment, closing cost and investment estimates from your inputs.",
    items: [
      { label: "Mortgage payment estimate", available: false },
      { label: "Closing costs and land transfer tax", available: false },
      { label: "Rent vs buy comparison", available: false },
      { label: "Rental yield and cash flow for investors", available: false },
      { label: "AI price positioning comment", source: "AI", available: false },
    ],
  },
  {
    id: "playbook",
    title: "Agent playbook",
    summary: "Showing prep you keep to yourself. Only in the agent version.",
    agentOnly: true,
    items: [
      { label: "Talking points for showings", source: "AI", available: true },
      {
        label: "Likely objections with suggested answers",
        source: "AI",
        available: true,
      },
      { label: "Ideal buyer profile", source: "AI", available: true },
      { label: "Showing prep checklist", source: "AI", available: true },
    ],
  },
  {
    id: "marketing",
    title: "Marketing kit",
    summary: "Listing copy and social posts, ready to use.",
    items: [
      {
        label: "MLS-ready listing description in several tones",
        source: "AI",
        available: true,
      },
      { label: "Social captions and hashtags", source: "AI", available: true },
      { label: "Email blurb", source: "AI", available: true },
      { label: "QR code linking to the shareable analysis", available: true },
    ],
  },
  {
    id: "sources",
    title: "Sources and disclaimer",
    summary: "Every figure is traceable to its source.",
    items: [
      { label: "Data sources with “as of” dates", available: true },
      {
        label: "Reference-only disclaimer, verify before relying on it",
        available: true,
      },
    ],
  },
];

export const faqs = [
  {
    q: "What exactly do I get for each address?",
    a: `A full location analysis (amenities timed on foot and by car, commute and transit, nearby schools (with provincial test results where they're published), crime, flood, noise and air quality, housing mix and planned development), a sell / rent / buy score, ready-to-post marketing copy, a showing playbook, 16 calculators, a downloadable PDF, a 30-second map video for Reels, TikTok and Stories, and an AI chat that can answer anything the analysis doesn't cover. You can also put up to five analyses side by side to compare them. On Pro, you also get a view-only link to share with clients, and every shared analysis collects verified leads.`,
  },
  {
    q: "What is a neighbourhood analysis for real estate agents?",
    a: "A summary of everything around one address that buyers and sellers ask about: the nearest groceries, parks and other everyday places with real travel times, transit and the commute at rush hour, nearby schools, crime compared with the province, flood and noise, and what's being built nearby. Areaview builds one for any Canadian address in a few minutes and shows where each figure came from, so you can bring it to a listing presentation, send it to a buyer or turn it into listing copy.",
  },
  {
    q: "Is Areaview a CMA or home valuation tool?",
    a: "No. Areaview doesn't estimate what a home is worth and never compares the list price with recent sales. It covers the location: what's nearby, how long trips take, schools, safety and environment, planned development, and how easy the location will be to sell, rent or buy at its price point. Agents use it alongside their CMA in a listing presentation.",
  },
  {
    q: "How can I tell if a property will be easy to sell, rent or buy?",
    a: "Every analysis gives the address a sell / rent / buy score from 1 (hard) to 5 (very easy). It weighs daily errands, transit, commute, schools, safety, flood and noise, planned projects nearby and, once you enter a list price, the income a buyer needs to afford it. Each factor shows the fact behind it and how much it counts, so you can see what helps most and what holds the property back. It scores location and price point only: it never guesses at condition or compares the price with recent sales.",
  },
  {
    q: "Can I check a property before I take the listing?",
    a: "Yes. Type the address before the listing appointment and you'll see the sell / rent / buy score, the highlights, the watch-outs and the neighbourhood facts in a few minutes. If it's a hard sell, you know why before you commit your time, and you walk in with the research to set the seller's expectations. Your first two analyses are free.",
  },
  {
    q: "Does it help with buyer clients and investors?",
    a: "Yes. For buyers, the analysis puts the watch-outs up front (crime compared with the province, the nearest highway and rail line, flood regulation where it's mapped and planned development) shows the monthly cost beside the list price (mortgage, property tax and condo fees, with the income a lender will want), and runs affordability, closing costs, land transfer tax and rent vs buy. For investors, the rental calculator gives monthly cash flow and cap rate. You can also compare up to five analyses side by side, mark the homes you've toured with your own 1-to-5 star rating, and see a personal fit score for each home based on what you said matters most. For a condo, the fee check shows the fee per square foot, whether it's high for its size and what it covers.",
  },
  {
    q: "Can I use Areaview in ChatGPT or Claude?",
    a: "Yes. Connect Areaview's free MCP server (https://areaview.co/api/mcp) to ChatGPT, Claude or any MCP client and your assistant can work out land transfer tax for any province, mortgage affordability under the stress test, the income a buyer needs at a price and rental cash flow, then start a full analysis for an address. No account is needed for the calculators. Setup steps are on the Use in ChatGPT and Claude page.",
  },
  {
    q: "Can I share an analysis with my clients?",
    a: "Yes, on every plan. Create a view-only link to the live analysis and choose which tabs it shows. Make it open to anyone with the link, or only to the email addresses you list (they sign in to view), and add your listing page so the address on the analysis opens it. You can turn the link off at any time.",
  },
  {
    q: "Can a shared analysis bring me leads?",
    a: "Yes, on Pro. Put the link on your listing page or an open house QR code: visitors see the overview and the calculators, and unlock the rest of the analysis by entering their name, email and phone and a code sent by email or text. You get each verified lead in the Leads tab of the analysis, with a status to track your follow-up, and an email the moment they unlock it. Visitors agree to be contacted about the property before they get the code. The link also shows your open house dates with an Add to calendar button, a Request a tour button that sends you their preferred times, and buttons to share it on Facebook, X, WhatsApp, LinkedIn or by email.",
  },
  {
    q: "Can I put my own branding on it?",
    a: "On Pro, your logo or headshot, brokerage and contact details go on every page of the PDF, on the closing card of the map video and at the top of every analysis you share. Other plans carry Areaview's branding.",
  },
  {
    q: "Does Areaview work for properties outside Canada?",
    a: "No. Areaview is built for Canadian real estate agents and Canadian addresses only. The address search only suggests Canadian addresses, the data comes from Canadian sources, and the calculators and listing copy follow Canadian rules. See what each province includes on the Coverage across Canada page.",
  },
  {
    q: "Which areas do you cover?",
    a: "Addresses anywhere in Canada. Amenities, commute, crime severity, census figures, schools, air quality and the calculators cover every province and territory. Some details vary by province: school test results are Ontario's EQAO and BC's FSA, and flood hazard maps cover what each province has mapped, the 14 Ontario conservation authorities that publish their maps, Halifax and Yukon; infrastructure projects are mapped in Ontario, Alberta and BC and listed by municipality elsewhere (federally funded); development applications cover Toronto, Brampton, Mississauga and ten more Ontario municipalities, plus Calgary, Edmonton, Winnipeg, Vancouver (new buildings), Victoria, Surrey and Halifax, and new-building permits in Montréal and Québec City; Toronto, Ottawa, Vancouver, Edmonton and Winnipeg add neighbourhood crime rates; and property tax uses the municipality's own rate in 128 Ontario municipalities and 26 large cities in the other provinces. Each section says where its data came from.",
  },
  {
    q: "Where does the data come from?",
    a: "Google Maps Platform (Places, Routes, Static Maps and Air Quality), Statistics Canada (the 2021 Census, crime severity for every police service, and the national list of schools), Transport Canada, the North American Rail Network, Infrastructure Canada, municipal open data, and provincial sources where they add detail: Ontario Builds, Alberta and BC major projects, EQAO and BC FSA results, police neighbourhood crime data, and flood mapping from Ontario's conservation authorities, the other provinces, Halifax and Yukon.",
  },
  {
    q: "Is the marketing copy safe to post?",
    a: "It's written with human rights law and the provincial regulators' advertising rules (RECO, BCFSA, RECA, OACIQ and the rest) built in: it describes homes and places, never who should live there, and never labels a neighbourhood. You're still the licensee, so read it before you publish.",
  },
  {
    q: "How do I write an MLS listing description that stays compliant?",
    a: "Describe the home and what's around it, never the kind of person who should live there, and give facts instead of labels: say how far the school or the train station is rather than calling an area safe or family-friendly. Areaview drafts MLS descriptions in four tones (Professional, Warm, Luxury and an MLS-length short version) from the home's real surroundings, with those rules built in. You review and publish.",
  },
  {
    q: "Are the real estate calculators free?",
    a: "Yes. Every calculator on the Free tools page works without an account: mortgage payments, down payment, CMHC insurance, affordability, land transfer tax, closing costs, property tax, refinancing, the seller net sheet, commission, rental property, price per square foot and more. Inside an analysis, all 16 calculators start from the home's list price and their scenarios go into the PDF.",
  },
  {
    q: "How long does an analysis take?",
    a: "Usually a few minutes. You can watch each section arrive, and the analysis is yours to revisit, regenerate or download whenever you need it.",
  },
  {
    q: "Can I try it for free?",
    a: `Yes. Every account starts on Basic: ${BASIC_LIMITS.reports} full analyses with AI chat, free, no card needed, so you can compare two homes. After that, Starter (${formatCad(STARTER.monthly)} a month, plus tax) gives buyers unlimited analyses and AI chat across every tab, with ${STARTER.newAreasPer30Days} new neighbourhoods every 30 days. Pro (${formatCad(PRO.monthly)} a month) is for selling: ${PRO.newAreasPer30Days} new neighbourhoods, plus the marketing kit, showing playbook, map video, share links and verified leads. Cancel anytime. Prices may increase in the future; we'll tell you at least 30 days before a new price applies to your plan.`,
  },
  {
    q: "Are the figures guaranteed?",
    a: "No. Analyses are for reference. Data is pulled from reputable sources and labelled, but confirm anything important, such as school boundaries, zoning or the tax bill, with the relevant authority.",
  },
];
