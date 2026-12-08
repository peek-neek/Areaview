import type { Metadata } from "next";
import { CheckIcon, MapPinnedIcon } from "lucide-react";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { RelatedPages } from "@/components/globals/landing/audience-page";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const path = "/coverage";
const title = "Property Analysis for Every Canadian Province and Territory";
const description =
  "Areaview covers addresses anywhere in Canada: amenities, commute, schools, crime severity, census and air quality in every province and territory, plus EQAO, flood regulation and development applications where the data exists.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates(path),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: path },
  twitter: { card: "summary_large_image", title, description },
};

// Keep in step with the data the reports read (see the FAQ's coverage
// answer, server/development-sources.ts and lib/finance/provinces.ts).
const EVERYWHERE = [
  "Groceries, cafés, parks, pharmacies and 19 more categories, timed on foot and by car",
  "Rush-hour commute and the nearest transit, by car and by transit",
  "The nearest schools in every system: English and French, public and Catholic",
  "Crime severity for the local police service, next to the province's (Statistics Canada)",
  "Who lives in the area, from the 2021 Census",
  "Distance to the nearest highway and main rail line, and nearby airports",
  "Air quality",
  "Federally funded infrastructure projects in the municipality",
  "Calculators with your province's land transfer tax (or its equivalent) and sales tax rules",
  "Listing copy written to your provincial regulator's advertising rules",
];

const PROVINCES: {
  name: string;
  transfer: string;
  extra: string;
  development: string;
}[] = [
  {
    name: "Ontario",
    transfer: "Ontario land transfer tax, plus Toronto's municipal tax",
    extra: "EQAO results, conservation authority flood regulation, mapped Ontario Builds projects, Toronto neighbourhood crime rates, municipal property tax rates",
    development: "Toronto, Mississauga, Brampton, Oakville, Hamilton, Kitchener, Guelph, Kingston, Niagara Falls, Vaughan, Richmond Hill, Newmarket and York Region",
  },
  {
    name: "British Columbia",
    transfer: "Property transfer tax, with the first-time buyer exemption",
    extra: "Mapped projects from the BC Major Projects Inventory",
    development: "Vancouver (new buildings), Victoria",
  },
  {
    name: "Alberta",
    transfer: "Land titles registration fees (no land transfer tax)",
    extra: "Mapped projects from Alberta Major Projects",
    development: "Calgary, Edmonton",
  },
  {
    name: "Quebec",
    transfer: "Welcome tax, with Montréal's higher tiers",
    extra: "",
    development: "",
  },
  {
    name: "Manitoba",
    transfer: "Manitoba land transfer tax",
    extra: "",
    development: "Winnipeg",
  },
  {
    name: "Saskatchewan",
    transfer: "ISC title fees (no land transfer tax)",
    extra: "",
    development: "",
  },
  {
    name: "Nova Scotia",
    transfer: "Municipal deed transfer tax",
    extra: "",
    development: "Halifax",
  },
  { name: "New Brunswick", transfer: "Real property transfer tax", extra: "", development: "" },
  { name: "Prince Edward Island", transfer: "Real property transfer tax", extra: "", development: "" },
  { name: "Newfoundland and Labrador", transfer: "Registration fees", extra: "", development: "" },
  { name: "Yukon, Northwest Territories, Nunavut", transfer: "Land titles fees (estimates)", extra: "", development: "" },
];

const FAQS = [
  {
    q: "Does Areaview work for properties outside Canada?",
    a: "No. Areaview is built for Canadian addresses only. The address search only suggests Canadian addresses, the data comes from Canadian sources such as Statistics Canada and provincial and municipal open data, and the calculators and listing copy follow Canadian rules.",
  },
  {
    q: "Is the analysis the same in every province?",
    a: "The core of every analysis is the same anywhere in Canada: amenities and travel times, commute and transit, the nearest schools, crime severity compared with the province, census figures, highway and rail distances, air quality and the calculators. Some details depend on what each province or city publishes, such as EQAO results and flood regulation in Ontario and development applications in the cities listed on this page.",
  },
  {
    q: "Which places have the most detail?",
    a: "Ontario, especially the Greater Toronto and Hamilton Area, has the most: EQAO results, flood regulation, mapped provincial projects, development applications in 13 municipal datasets and, in Toronto, neighbourhood crime rates. Calgary, Edmonton, Vancouver, Victoria, Winnipeg and Halifax add development applications, and Alberta and BC add mapped provincial projects.",
  },
];

const url = `${site.url}${path}`;
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": url,
      url,
      name: title,
      description,
      inLanguage: "en-CA",
      spatialCoverage: CANADA,
      about: { "@id": `${site.url}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function CoveragePage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section
          aria-labelledby="coverage-title"
          className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-12"
        >
          <div className="lg:col-span-6 lg:pr-4">
            <p className="flex items-center gap-2 text-sm text-foreground/60">
              <MapPinnedIcon aria-hidden className="size-4 text-primary" />
              Canadian addresses only
            </p>
            <h1
              id="coverage-title"
              className="mt-5 text-[clamp(2.3rem,4.6vw,3.8rem)] leading-[1] font-semibold tracking-tighter text-balance"
            >
              Every province. Every territory.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
              Areaview is built for Canadian real estate. Type any address from
              St. John&apos;s to Victoria and the analysis fills in from Canadian
              sources, with more detail wherever a province or city publishes
              it.
            </p>
          </div>
          <div className="relative z-20 lg:col-span-6">
            <AddressSearch />
            <p className="mt-5 text-sm text-foreground/50">
              Your first address is free · No card needed
            </p>
          </div>
        </section>

        <section aria-labelledby="everywhere-title" className="border-t bg-card py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                id="everywhere-title"
                className="text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.1] font-semibold tracking-tight text-balance"
              >
                In every analysis, anywhere in Canada.
              </h2>
            </div>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:col-span-8">
              {EVERYWHERE.map((item) => (
                <li key={item} className="flex gap-3 leading-relaxed text-foreground/75">
                  <CheckIcon aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="provinces-title" className="border-t py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="max-w-3xl">
              <h2
                id="provinces-title"
                className="text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.1] font-semibold tracking-tight text-balance"
              >
                What each province adds.
              </h2>
              <p className="mt-4 leading-relaxed text-foreground/65 text-pretty">
                On top of the everywhere list. Development applications come
                from each city&apos;s open data; a blank means that province or
                city doesn&apos;t publish it in a form we can read yet.
              </p>
            </div>
            <div className="mt-10 overflow-x-auto">
              <Table className="min-w-[52rem]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-48">Province or territory</TableHead>
                    <TableHead>Transfer tax in the calculators</TableHead>
                    <TableHead>Extra data</TableHead>
                    <TableHead>Development applications</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PROVINCES.map((p) => (
                    <TableRow key={p.name}>
                      <TableCell className="align-top font-medium whitespace-normal">{p.name}</TableCell>
                      <TableCell className="align-top whitespace-normal text-foreground/70">{p.transfer}</TableCell>
                      <TableCell className="align-top whitespace-normal text-foreground/70">
                        {p.extra || <span className="text-foreground/35">—</span>}
                      </TableCell>
                      <TableCell className="align-top whitespace-normal text-foreground/70">
                        {p.development || <span className="text-foreground/35">—</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </section>

        <Faq items={FAQS} title="Questions about coverage." />
        <RelatedPages />
        <FinalCta />
      </main>
    </>
  );
}
