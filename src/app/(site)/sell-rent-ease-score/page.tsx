import type { Metadata } from "next";
import * as motion from "motion/react-client";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { RelatedPages } from "@/components/globals/landing/audience-page";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { SampleTag } from "@/components/globals/landing/shared";
import { ScoreVisual } from "@/components/globals/landing/visuals/score-visual";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MARKET_LEVELS, PRICE_INCOME_RANGE } from "@/lib/market-score";

const path = "/sell-rent-ease-score";
const title = "How Easy Will It Be to Sell, Rent or Buy? The Score Explained";
const description =
  "How Areaview rates any Canadian address from 1 (hard) to 5 (very easy) to sell, rent or buy: the eight factors, their weights, the cut-offs, and what the score deliberately leaves out.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates(path),
  openGraph: { type: "article", siteName: site.name, locale: "en_CA", title, description, url: path },
  twitter: { card: "summary_large_image", title, description },
};

const EASE = [0.16, 1, 0.3, 1] as const;
const k = (n: number) => `$${n / 1000}K`;

// Keep in step with src/lib/market-score.ts.
const FACTORS = [
  {
    name: "Daily errands",
    weight: 20,
    text: "Travel time to the nearest grocery store (it counts double), pharmacy, café, restaurant and park, in the travel mode you pick.",
  },
  {
    name: "Transit",
    weight: 20,
    text: "Time to the nearest subway, LRT or train station. A bus stop on its own can earn at most 60% of this factor.",
  },
  {
    name: "Commute",
    weight: 15,
    text: "The faster of transit or your travel mode to the main destination in the analysis, such as downtown, at weekday rush hour. Full marks at 25 minutes or less, none at 75 or more.",
  },
  {
    name: "Schools",
    weight: 15,
    text: "The nearest elementary school: its provincial test results against the provincial average (EQAO in Ontario, FSA in BC), nudged up or down by how easy it is to reach.",
  },
  {
    name: "Safety",
    weight: 15,
    text: "The local crime severity index against the province's (half the province's earns full marks, one and a half times earns none). In Toronto, Ottawa, Vancouver, Edmonton and Winnipeg, the share of the city's neighbourhoods with more crime.",
  },
  {
    name: "Flood & noise",
    weight: 10,
    text: "Starts full and loses points for a flood or erosion regulated area (where it's mapped), a highway or rail line within 250 m, a nearby airport, or poor air quality.",
  },
  {
    name: "Future upside",
    weight: 5,
    text: "Public projects planned or underway nearby, more for transit under construction. A bonus only: no projects nearby is neutral.",
  },
  {
    name: "Price point",
    weight: 15,
    text: `Added once you enter a list price: the household income needed to qualify (20% down, stress test, local property tax). Full marks at ${k(PRICE_INCOME_RANGE[0])} or less, none at ${k(PRICE_INCOME_RANGE[1])} or more, because the higher the price, the smaller the pool of buyers.`,
  },
];

const CUTOFFS = [
  { level: 5, from: "78%" },
  { level: 4, from: "63%" },
  { level: 3, from: "48%" },
  { level: 2, from: "33%" },
  { level: 1, from: "below 33%" },
] as const;

const LEAVES_OUT = [
  {
    lead: "Condition",
    text: "it can't see the roof, the kitchen or the basement.",
  },
  {
    lead: "Recent sales and current rents",
    text: "it has no sales data, so it never judges a price against comparables. Use your board's MLS data for that.",
  },
  {
    lead: "Who lives there",
    text: "census facts about residents are left out on purpose, in line with human rights law.",
  },
];

const FAQS = [
  {
    q: "What is a good sell / rent / buy score?",
    a: "A 4 (easy) or 5 (very easy) means the location and price point work in the property's favour: errands and transit close by, a reasonable commute and few watch-outs. A 3 is moderate. A 1 or 2 means the location or price point will make it harder, and the factor list shows exactly why, so you can plan the pricing and marketing around it.",
  },
  {
    q: "Why does the score change between walking and driving?",
    a: "Errands, transit, commute and schools are timed in the travel mode you pick and judged against what's normal for it: a 15-minute walk to groceries is ordinary on foot and long by car. Switch the mode to see the property the way a car-free tenant or a two-car family would.",
  },
  {
    q: "Why doesn't the score use recent sales?",
    a: "It doesn't have sales data, so it can't compare a price with recent sales and doesn't pretend to. It rates what the location and price point make easy or hard. Pair it with your own comparables.",
  },
  {
    q: "What happens when some data is missing?",
    a: "Missing factors are left out and the remaining weights are rebalanced. The score only appears once at least three factors are in, including daily errands or transit, and every factor in the analysis shows the fact behind it.",
  },
  {
    q: "Can I use the score with clients?",
    a: "Yes. Every factor comes with its fact and weight, so you can explain the number in one sentence. It supports your advice rather than replacing it, and it describes places, never people, so it stays within human rights law and your regulator's rules.",
  },
];

const url = `${site.url}${path}`;
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": url,
      headline: title,
      description,
      url,
      inLanguage: "en-CA",
      image: `${site.url}/opengraph-image`,
      author: { "@id": `${site.url}/#organization` },
      spatialCoverage: CANADA,
      publisher: { "@id": `${site.url}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: site.url },
        { "@type": "ListItem", position: 2, name: "Sell / rent / buy score", item: url },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ],
};

const reveal = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.8, ease: EASE },
} as const;

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-24"
        >
          <div className="lg:col-span-6 lg:pr-4">
            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
              <span className="h-px w-8 bg-primary" />
              Sell / rent / buy score
            </p>
            <h1
              id="hero-title"
              className="mt-6 text-[clamp(2.3rem,4.6vw,3.8rem)] leading-[1] font-semibold tracking-tighter text-balance"
            >
              <span className="block">How easy will it be to sell, rent or buy?</span>
              <span className="block text-primary">The score, explained.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-foreground/70 text-pretty">
              Every Areaview analysis rates the address from 1 (hard) to 5 (very
              easy), from eight factors you can see and check. Here is exactly
              how it works, and what it leaves out.
            </p>
            <div className="relative z-20 mt-8">
              <AddressSearch />
            </div>
            <p className="mt-5 text-sm text-foreground/50">
              Your first two analyses are free · No card needed
            </p>
          </div>
          <div className="lg:col-span-6">
            <ScoreVisual />
            <SampleTag className="mt-3" />
          </div>
        </section>

        <section aria-labelledby="factors-title" className="border-t py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <motion.div {...reveal} className="lg:col-span-4">
              <h2
                id="factors-title"
                className="text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance"
              >
                Eight factors, each with its weight.
              </h2>
              <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                Each factor scores from 0 (hurts) to 1 (helps). The score is
                their weighted average. Price point only counts once you enter
                a list price, and any factor without data is left out, with the
                others rebalanced.
              </p>
            </motion.div>
            <motion.div {...reveal} className="lg:col-span-8">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Factor</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead>What it measures</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {FACTORS.map((f) => (
                    <TableRow key={f.name}>
                      <TableCell className="align-top font-medium">{f.name}</TableCell>
                      <TableCell className="text-right align-top tabular-nums">
                        {f.weight}
                      </TableCell>
                      <TableCell className="min-w-64 whitespace-normal text-foreground/70">
                        {f.text}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </motion.div>
          </div>
        </section>

        <section aria-labelledby="levels-title" className="border-t bg-card py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <motion.div {...reveal} className="lg:col-span-5">
              <h2
                id="levels-title"
                className="text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance"
              >
                From the weighted average to 1-to-5.
              </h2>
              <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                The same cut-offs apply to the total and to each factor, so a
                factor that rates 2 is challenging on its own. The score
                appears once at least three factors are in, including daily
                errands or transit.
              </p>
              <ol className="mt-8 divide-y border-y">
                {CUTOFFS.map((c) => (
                  <li key={c.level} className="flex items-center gap-4 py-3">
                    <span
                      aria-hidden
                      className="size-3 shrink-0"
                      style={{ backgroundColor: MARKET_LEVELS[c.level].color }}
                    />
                    <span className="w-8 font-semibold tabular-nums">{c.level}</span>
                    <span className="flex-1 font-medium">
                      {MARKET_LEVELS[c.level].label}
                    </span>
                    <span className="text-sm text-foreground/55 tabular-nums">
                      {c.level === 1 ? c.from : `${c.from} or more`}
                    </span>
                  </li>
                ))}
              </ol>
            </motion.div>
            <motion.div {...reveal} className="lg:col-span-6 lg:col-start-7">
              <h2 className="text-[clamp(1.6rem,2.8vw,2.3rem)] leading-[1.1] font-semibold tracking-tight text-balance">
                What the score leaves out, on purpose.
              </h2>
              <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                It rates what the location and price point make easy or hard.
                It never pretends to know more than that.
              </p>
              <ul className="mt-8 space-y-4 border-t pt-6">
                {LEAVES_OUT.map((p) => (
                  <li key={p.lead} className="flex gap-3">
                    <span className="mt-2 size-1.5 shrink-0 bg-primary" />
                    <p className="leading-relaxed text-foreground/70 text-pretty">
                      <span className="font-medium text-foreground">{p.lead}:</span>{" "}
                      {p.text}
                    </p>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>

        <Faq items={FAQS} title="Questions about the score." />
        <RelatedPages current="score" />
        <FinalCta />
      </main>
    </>
  );
}
