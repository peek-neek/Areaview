import { LayoutDashboardIcon } from "lucide-react";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { AMENITY_CATEGORIES } from "@/lib/report-sections";
import { FeatureExplorer } from "./feature-explorer";
import { BAND, SectionHead } from "./section-head";
import { AmenitiesVisual } from "./visuals/amenities-visual";
import { CalculatorVisual } from "./visuals/calculator-visual";
import { ChatVisual } from "./visuals/chat-visual";
import { CommuteVisual } from "./visuals/commute-visual";
import { CompareVisual } from "./visuals/compare-visual";
import { MarketingVisual } from "./visuals/marketing-visual";
import { PdfVisual } from "./visuals/pdf-visual";
import { PlaybookVisual } from "./visuals/playbook-visual";
import { SafetyVisual } from "./visuals/safety-visual";
import { SchoolsVisual } from "./visuals/schools-visual";
import { ScoreVisual } from "./visuals/score-visual";
import { ShareVisual } from "./visuals/share-visual";
import { VideoVisual } from "./visuals/video-visual";

const CHAPTERS = [
  {
    id: "amenities",
    name: "Amenities",
    title: "Every errand, timed the way your buyer gets around.",
    body: `The nearest grocery store, café, park, pharmacy, gym and ${AMENITY_CATEGORIES.length - 5} more categories, each with real travel times on foot and by car. Switch the mode and the whole analysis follows, so a cyclist and a two-car household each see their own neighbourhood.`,
    points: [
      {
        lead: `${AMENITY_CATEGORIES.length} categories`,
        text: "from groceries and pharmacies to child care, EV charging, trails and vets.",
      },
      {
        lead: "Real routes",
        text: "travel times from Google Routes, not straight-line distance.",
      },
      {
        lead: "Photos and ratings",
        text: "for each place, so the analysis looks as good as it reads.",
      },
    ],
    visual: <AmenitiesVisual />,
  },
  {
    id: "commute",
    name: "Commute & transit",
    title: "Answer the commute question before it's asked.",
    body: "The nearest GO station, subway, LRT and bus stops, plus door-to-door trips to the downtowns and airports buyers actually travel to, timed at weekday rush hour by transit and by car.",
    points: [
      {
        lead: "Rush-hour times",
        text: "trips planned for a weekday 8:00 a.m. departure, not the middle of the night.",
      },
      {
        lead: "Transit and car side by side",
        text: "so buyers can weigh the GO train against the drive.",
      },
      {
        lead: "Any destination",
        text: "ask the chat for a route to a workplace and it plans it live.",
      },
    ],
    visual: <CommuteVisual />,
  },
  {
    id: "schools",
    name: "Schools",
    title: "The nearest schools, on one page.",
    body: "The closest elementary and secondary schools in every school system (English and French, public and Catholic), with walk and drive times, anywhere in Canada. In Ontario, EQAO results against the provincial average too.",
    points: [
      { lead: "Every board", text: "in Ontario, not just the one closest to the listing." },
      {
        lead: "EQAO in context",
        text: "for Ontario schools, each result next to the provincial average.",
      },
      {
        lead: "Boundary-safe wording",
        text: "distances, never a promised catchment.",
      },
    ],
    visual: <SchoolsVisual />,
  },
  {
    id: "safety",
    name: "Safety & environment",
    title: "Facts buyers ask about. Never adjectives.",
    body: "Crime severity compared with the province, neighbourhood crime rates in Toronto, flood regulation in Ontario, highway and rail distances across Canada, airports, and air quality, each with its source. You give clients facts, and you never have to describe a neighbourhood yourself.",
    points: [
      {
        lead: "Crime, compared",
        text: "the local police service's severity index next to the province's, from Statistics Canada.",
      },
      {
        lead: "Flood and noise",
        text: "conservation authority mapping (Ontario for now), and the nearest highway and main rail line anywhere in Canada.",
      },
      {
        lead: "No labels",
        text: "areas are never called safe, unsafe or high-crime.",
      },
    ],
    visual: <SafetyVisual />,
  },
  {
    id: "score",
    name: "Sell / rent / buy score",
    title: "How easy will it be to sell, rent or buy? One number, with the reasons.",
    body: "Daily errands, transit, commute, schools, safety, flood and noise, planned investment and the price point roll up into one 1-to-5 rating for each travel mode. Every factor shows the fact behind it, so it supports your advice instead of replacing it.",
    points: [
      {
        lead: "Price-aware",
        text: "the income a buyer needs at the list price, so the pool of buyers is part of the picture.",
      },
      {
        lead: "Transparent weights",
        text: "the analysis shows exactly how much each factor counts.",
      },
      {
        lead: "Location, honestly",
        text: "it never pretends to know condition or recent sales.",
      },
    ],
    visual: <ScoreVisual />,
  },
  {
    id: "marketing",
    name: "Marketing kit",
    title: "Copy that sounds like you on your best day.",
    body: "MLS descriptions in four tones, Instagram, Facebook and LinkedIn posts, an email, and a full five-stage campaign from Coming Soon to Sold, written from the home's real surroundings instead of generic adjectives.",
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
        lead: "Rewrite or translate",
        text: "any block in a click, until it sounds like you.",
      },
    ],
    visual: <MarketingVisual />,
  },
  {
    id: "playbook",
    name: "Showing playbook",
    title: "Walk into the showing with the answers.",
    body: "The questions buyers are likely to ask about this specific home and street, with answers drawn from the analysis, plus talking points, an open house plan and checklists you can tick off on the PDF.",
    points: [
      {
        lead: "Buyer questions",
        text: "answered with this street's real distances, schools and plans.",
      },
      {
        lead: "Open house plan",
        text: "what to highlight, in what order, for which buyers.",
      },
      { lead: "Tickable checklists", text: "fill them in on any PDF editor." },
    ],
    visual: <PlaybookVisual />,
  },
  {
    id: "calculators",
    name: "Calculators",
    title: "Run the numbers in front of the client.",
    body: "Thirteen calculators built on Canadian rules: semi-annual compounding, CMHC premiums, the stress test, every province's land transfer tax (or its equivalent) with first-time buyer relief, seller net sheets, commission splits and more, starting from the home's list price.",
    points: [
      {
        lead: "13 tools",
        text: "mortgage, affordability, land transfer tax, renewal, closing costs, seller net, commission, cost of owning, rental, rent vs buy, prepayment, bridge financing and property tax.",
      },
      {
        lead: "Provincial rules",
        text: "from Toronto's and Montréal's municipal tiers to BC's first-time buyer exemption and each province's sales tax.",
      },
      {
        lead: "Scenarios in the PDF",
        text: "three versions of every calculation, in clean tables.",
      },
    ],
    visual: <CalculatorVisual />,
  },
  {
    id: "pdf",
    name: "PDF analysis",
    title: "An analysis worth leaving on the kitchen table.",
    body: "One click turns the analysis into a polished PDF: photos and property details first, the scores explained, then every section, each on its own page, with a contents page that links straight to it.",
    points: [
      {
        lead: "Built for print",
        text: "clean tables, equal-sized boxes and travel times with icons.",
      },
      {
        lead: "Your branding",
        text: "your logo, brokerage and contact details on every page, on Pro.",
      },
      {
        lead: "Everything included",
        text: "every figure in the analysis, including the calculator scenarios.",
      },
    ],
    visual: <PdfVisual />,
  },
  {
    id: "video",
    name: "Map video",
    title: "A listing video, without filming a thing.",
    body: "One click makes a 30-second vertical map tour of the home: lines out to the groceries, the GO station and the schools, each with its real travel time, under an AI voiceover and burned-in captions. Ready for Reels, TikTok and Stories.",
    points: [
      {
        lead: "Real places, real times",
        text: "every stop comes from the analysis, never a stock clip.",
      },
      {
        lead: "Script you can check",
        text: "every line of the voiceover on screen, with compliance flags highlighted.",
      },
      {
        lead: "Your sign-off",
        text: "ends on your logo, brokerage and contacts, on Pro.",
      },
    ],
    visual: <VideoVisual />,
  },
  {
    id: "share",
    name: "Share links",
    title: "Send the analysis, and get verified leads back.",
    body: "Share a view-only link to the live analysis. Clients tap through the same tabs you see, on any phone. On Pro, put the link on a listing page or an open house QR code: visitors unlock the full analysis with a code sent by email or text, and you get their details.",
    points: [
      {
        lead: "Open or invite-only",
        text: "anyone with the link, or just the emails you list, with the tabs you pick.",
      },
      {
        lead: "Verified leads, on Pro",
        text: "name, email and phone, a follow-up status, and an email for every new lead.",
      },
      {
        lead: "Your listing link",
        text: "the address on the shared analysis opens your listing page.",
      },
    ],
    visual: <ShareVisual />,
  },
  {
    id: "chat",
    name: "AI chat",
    title: "Ask the analysis anything.",
    body: "When a client asks something the analysis doesn't cover, ask the chat. It reads the whole analysis, searches Google Maps, plans real routes, checks the web and runs the calculators, then tells you where each answer came from.",
    points: [
      {
        lead: "Grounded answers",
        text: "from the analysis, Google Maps, real routes or the web, always named.",
      },
      {
        lead: "Money questions",
        text: "payments, closing costs and seller net, from the calculators.",
      },
      {
        lead: "Drafts on request",
        text: "replies to buyers, captions and scripts, using only real facts.",
      },
    ],
    visual: <ChatVisual />,
  },
  {
    id: "compare",
    name: "Compare",
    title: "Two homes, side by side, in one view.",
    body: "Buyer torn between two listings? Put any two analyses next to each other: scores, errands, commute, schools, safety and the numbers, with the better side of every row marked. Then ask the chat about both at once.",
    points: [
      {
        lead: "Every tab",
        text: "the same sections as an analysis, lined up row by row.",
      },
      {
        lead: "Selling points",
        text: "what each home has going for it, side by side.",
      },
      {
        lead: "One chat for both",
        text: "“Which one has the shorter school run?”, answered from both analyses.",
      },
    ],
    visual: <CompareVisual />,
  },
];

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className={BAND.plain}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-6 pb-12 lg:grid-cols-12 lg:items-end lg:pb-14">
          <SectionHead
            id="features-title"
            icon={LayoutDashboardIcon}
            accent={SECTION_ACCENT.overview}
            eyebrow="What's in a neighbourhood analysis"
            title="Everything you'd research yourself, done before you arrive."
            className="lg:col-span-7"
          />
          <p className="max-w-md leading-relaxed text-foreground/65 text-pretty lg:col-span-5 lg:justify-self-end">
            Thirteen parts to every property analysis, from amenities and
            schools to MLS copy and a branded PDF. Pick one to see it working
            on a sample home in Oakville.
          </p>
        </div>
        <FeatureExplorer chapters={CHAPTERS} />
      </div>
    </section>
  );
}
