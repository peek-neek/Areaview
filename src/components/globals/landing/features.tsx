import { LayoutDashboardIcon } from "lucide-react";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { AMENITY_CATEGORIES } from "@/lib/report-sections";
import { FEATURE_FILM_CLASS, FEATURE_FILM_SIZES, FeatureSections } from "./feature-sections";
import { FilmPlayer } from "./film-player";
import { BAND, SectionHead } from "./section-head";
import { SampleTag } from "./shared";
import { AmenitiesVisual } from "./visuals/amenities-visual";
import { CalculatorVisual } from "./visuals/calculator-visual";
import { CommuteVisual } from "./visuals/commute-visual";
import { MarketingVisual } from "./visuals/marketing-visual";
import { PdfVisual } from "./visuals/pdf-visual";
import { PlaybookVisual } from "./visuals/playbook-visual";
import { SafetyVisual } from "./visuals/safety-visual";
import { SchoolsVisual } from "./visuals/schools-visual";
import { ScoreVisual } from "./visuals/score-visual";
import { VideoVisual } from "./visuals/video-visual";

const CHAPTERS = [
  {
    id: "amenities",
    name: "Amenities",
    title: "Every errand, timed.",
    body: `${AMENITY_CATEGORIES.length} kinds of places, each with real walk and drive times.`,
    visual: <AmenitiesVisual />,
  },
  {
    id: "commute",
    name: "Commute & transit",
    title: "The commute, answered up front.",
    body: "GO, subway and bus stops, plus rush-hour trips to work.",
    visual: <CommuteVisual />,
  },
  {
    id: "schools",
    name: "Schools",
    title: "The nearest schools, on one page.",
    body: "Every school system, with walk times, and EQAO in Ontario.",
    visual: <SchoolsVisual />,
  },
  {
    id: "safety",
    name: "Safety & environment",
    title: "Facts buyers ask about.",
    body: "Crime, flood zones, highways and air quality, each sourced.",
    visual: <SafetyVisual />,
  },
  {
    id: "score",
    name: "Sell / rent / buy score",
    title: "One number for sell, rent or buy.",
    body: "A 1-to-5 rating, with the fact behind every factor.",
    visual: <ScoreVisual />,
  },
  {
    id: "marketing",
    name: "Marketing kit",
    title: "Copy that sounds like you.",
    body: "MLS descriptions, social posts and a full listing campaign.",
    visual: <MarketingVisual />,
  },
  {
    id: "playbook",
    name: "Showing playbook",
    title: "Walk into the showing ready.",
    body: "The questions buyers will ask, answered, plus talking points.",
    visual: <PlaybookVisual />,
  },
  {
    id: "calculators",
    name: "Calculators",
    title: "Run the numbers on the spot.",
    body: "Fifteen calculators, built on Canadian rules.",
    visual: <CalculatorVisual />,
  },
  {
    id: "pdf",
    name: "PDF analysis",
    title: "An analysis for the kitchen table.",
    body: "The whole analysis as a polished PDF, in one click.",
    visual: <PdfVisual />,
  },
  {
    id: "video",
    name: "Map video",
    title: "A listing video, no filming.",
    body: "A 30-second map tour with voiceover, ready for Reels.",
    visual: <VideoVisual />,
  },
  {
    id: "share",
    bleed: true,
    name: "Share links",
    title: "Send it, get verified leads back.",
    body: "On Pro: a view-only link for clients, with your open house dates and a Request a tour button. Visitors confirm by code and land in your leads.",
    visual: (
      <FilmPlayer
        src="/videos/homepage/areaview-share-leads.mp4"
        poster="/videos/homepage/areaview-share-leads-poster.jpg"
        label="Sharing an analysis: the buyer opens the link, confirms by text, and lands in your leads"
        posterAt={20}
        sizes="(min-width: 1280px) 1216px, 100vw"
        className={FEATURE_FILM_CLASS}
      />
    ),
  },
  {
    id: "chat",
    bleed: true,
    name: "AI chat",
    title: "Ask the analysis anything.",
    body: "Answers from the analysis, Maps and the web, with sources.",
    visual: (
      <FilmPlayer
        src="/videos/homepage/areaview-chat.mp4"
        poster="/videos/homepage/areaview-chat-poster.jpg"
        label="The AI chat answering questions about a property, with its sources"
        posterAt={20}
        sizes={FEATURE_FILM_SIZES}
        className={FEATURE_FILM_CLASS}
      />
    ),
  },
  {
    id: "compare",
    bleed: true,
    name: "Compare",
    title: "Up to five homes, side by side.",
    body: "Every section lined up, with the best home marked on each row.",
    visual: (
      <FilmPlayer
        src="/videos/homepage/areaview-compare.mp4"
        poster="/videos/homepage/areaview-compare-poster.jpg"
        label="Two homes compared side by side, section by section"
        posterAt={26}
        sizes={FEATURE_FILM_SIZES}
        className={FEATURE_FILM_CLASS}
      />
    ),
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
          <div className="max-w-md lg:col-span-5 lg:justify-self-end">
            <p className="leading-relaxed text-foreground/65 text-pretty">
              Thirteen parts to every property analysis, from amenities and
              schools to MLS copy and a branded PDF. Here is each one working
              on a sample home in Oakville.
            </p>
            {/* Said once here, for every visual below. */}
            <SampleTag className="mt-4" />
          </div>
        </div>
        {/* The launch film: every part of an analysis, in one tour. */}
        <FilmPlayer
          src="/videos/homepage/areaview-brand.mp4"
          poster="/videos/homepage/areaview-brand-poster.jpg"
          label="A tour of every part of a neighbourhood analysis"
          posterAt={14}
          className="mb-12 lg:mb-16"
        />
        <FeatureSections chapters={CHAPTERS} />
      </div>
    </section>
  );
}
