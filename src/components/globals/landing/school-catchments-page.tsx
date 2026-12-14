// /school-catchments: how school catchments work in Canada, and each large
// board's own "find your school" tool.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PROVINCE_NAMES } from "@/lib/finance/provinces";
import { BOARD_LOCATORS, boardOf, CATCHMENT_SOURCES } from "@/lib/school-catchments";

export const SCHOOL_CATCHMENTS_PATH = "/school-catchments";

const EYEBROW = "flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase";
const H1 = "mt-6 text-[clamp(2.3rem,4.6vw,3.8rem)] leading-[1] font-semibold tracking-tighter text-balance";
const H2 = "text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance";

const TITLE = "School Catchments in Canada: Find the Assigned School for Any Address";
const DESCRIPTION =
  "Which school is a home zoned for? How school catchments work in Canada, the school finder for each large board (TDSB, Peel, York, Ottawa, Calgary, Edmonton, Vancouver and more), and the assigned schools for homes where boards publish their boundaries.";

export const schoolCatchmentsMetadata = (): Metadata => ({
  title: { absolute: `${TITLE} | ${site.name}` },
  description: DESCRIPTION,
  alternates: canadaAlternates(SCHOOL_CATCHMENTS_PATH),
  openGraph: { type: "article", siteName: site.name, locale: "en_CA", title: TITLE, description: DESCRIPTION, url: SCHOOL_CATCHMENTS_PATH },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
});

/** Boards whose boundaries reports read directly. */
const OPEN = new Set(CATCHMENT_SOURCES.map((s) => s.board));
const openBoards = CATCHMENT_SOURCES.map((s) => boardOf(s));

const FAQS = [
  {
    q: "What is a school catchment?",
    a: "The area a school serves. Every address in Canada falls inside one boundary per school system: an English public school, and in Ontario, Alberta and Saskatchewan a Catholic one too, plus French-language schools for families with the right to French-language education. Boards also draw separate boundaries for French Immersion and some other programs. In Ontario the same idea is often called the school boundary or attendance area, and in BC the catchment.",
  },
  {
    q: "Is the closest school the one a home is assigned to?",
    a: "Not always. Boundaries follow streets, rivers, highways and enrolment, not distance, so the school down the street can belong to another catchment. Elementary, middle and secondary boundaries are also drawn separately, which is why two neighbours can share an elementary school and go to different high schools.",
  },
  {
    q: "Does living in a catchment guarantee my child a spot?",
    a: "Usually, for the regular program, but not always. A full school can redirect new students to another one (Calgary calls this overflow), and new subdivisions are often assigned to a school further away until one is built nearby. Specialty programs such as French Immersion, IB or arts often have their own boundaries, applications or lotteries.",
  },
  {
    q: "How do I check a home's catchment before I buy?",
    a: "Enter the address in each board's school finder (the list above links to them), and call the board's planning or admissions office if the home is in a new development or near a boundary. Listings sometimes name the wrong school, or a school whose boundary has since moved, so don't rely on the listing alone. An Areaview report lists the nearby schools for any address, shows the assigned schools where the board publishes its boundaries, and links to the board's finder everywhere else.",
  },
  {
    q: "Can my child go to a school outside our catchment?",
    a: "Often, through the board's out-of-area or optional attendance process, but only if the school has room, and usually without busing. Seats can be refused or withdrawn as the school fills up, so a sought-after school outside the catchment is never a sure thing.",
  },
  {
    q: "Do school catchments affect home prices?",
    a: "They can. Buyers with children often limit their search to the boundary of a school they want, and homes on the right side of a sought-after boundary can sell faster or for more. The effect varies by neighbourhood and changes when boundaries are redrawn, so check the current boundary, not the one the seller remembers.",
  },
];

const POINTS = [
  {
    lead: "Each school system draws its own boundaries.",
    text: "A home has an English public catchment school and, where they exist, Catholic and French-language ones. French Immersion often has separate, larger boundaries.",
  },
  {
    lead: "Levels are separate.",
    text: "The elementary, middle and secondary schools are assigned one by one, and a grade 7 student can go somewhere other than the elementary school next door.",
  },
  {
    lead: "Boundaries move.",
    text: "Boards review them as neighbourhoods grow, usually for the next September. New developments are often given a holding school until their own opens.",
  },
  {
    lead: "A full school can send students elsewhere.",
    text: "Some boards cap enrolment and redirect new families, even inside the boundary. Ask about it if you're buying for a specific school.",
  },
  {
    lead: "You register with proof of address.",
    text: "Many boards accept a signed purchase agreement or lease, so families can register before they move in.",
  },
];

function jsonLd() {
  const url = `${site.url}${SCHOOL_CATCHMENTS_PATH}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name: TITLE,
        description: DESCRIPTION,
        url,
        inLanguage: "en-CA",
        spatialCoverage: CANADA,
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "School catchments", item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: "School finders by board",
        itemListElement: BOARD_LOCATORS.map((l, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${l.name} school finder`,
          url: l.url,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}

const PROVINCES = [...new Set(BOARD_LOCATORS.map((l) => l.province))];

export function SchoolCatchmentsPage() {
  return (
    <>
      <JsonLd data={jsonLd()} />
      <main id="top" className="overflow-x-clip">
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-7xl gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-20">
          <div className="lg:col-span-7">
            <p className={EYEBROW}>
              <span className="h-px w-8 bg-primary" />
              School catchments · Canada
            </p>
            <h1 id="hero-title" className={H1}>
              <span className="block">Which school is</span>
              <span className="block text-primary">this home zoned for?</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
              The nearest school isn&apos;t always the assigned one. Check any
              address: nearby schools with test results in Ontario and BC, the assigned
              schools where boards publish their boundaries, and each board&apos;s
              own school finder.
            </p>
            <div className="relative z-20 mt-8 max-w-xl">
              <AddressSearch />
            </div>
            <p className="mt-4 text-sm text-foreground/50">
              Schools, neighbourhood, commute and every calculator in one report. Your first two are free.
            </p>
          </div>

          <div className="self-end border-y py-6 lg:col-span-4 lg:col-start-9">
            <p className="text-sm text-foreground/60">Assigned schools, straight from the board&apos;s map</p>
            <ul className="mt-3 space-y-2 text-sm">
              {openBoards.map((b) => (
                <li key={b.id} className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{b.area}</span>
                  <span className="text-right text-foreground/60">{b.short}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-foreground/50">
              These boards publish their attendance boundaries as open data.
              Everywhere else, reports link to the board&apos;s school finder.
            </p>
          </div>
        </section>

        <section aria-labelledby="finders-title" className="border-t py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 id="finders-title" className={H2}>
              Find the school for an address, board by board.
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-foreground/70">
              Each board&apos;s own tool is the final word on its boundaries. Enter
              the street address, and check the Catholic and French-language
              boards too if they matter to you.
            </p>
            {PROVINCES.map((province) => (
              <div key={province} className="mt-10">
                <h3 className="text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">
                  {PROVINCE_NAMES[province as keyof typeof PROVINCE_NAMES]}
                </h3>
                <Table className="mt-3">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[34%]">Area</TableHead>
                      <TableHead>Board</TableHead>
                      <TableHead className="max-sm:hidden">System</TableHead>
                      <TableHead className="text-right">School finder</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {BOARD_LOCATORS.filter((l) => l.province === province).map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="whitespace-normal">{l.area}</TableCell>
                        <TableCell className="whitespace-normal">
                          <span className="font-medium">{l.short}</span>
                          <span className="ml-1.5 text-foreground/55 max-sm:hidden">{l.name}</span>
                          {OPEN.has(l.id) && (
                            <Badge variant="secondary" className="ml-2">
                              Open boundaries
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-foreground/70 max-sm:hidden">{l.kind}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            nativeButton={false}
                            render={<a href={l.url} target="_blank" rel="noopener" />}
                            aria-label={`${l.name} school finder`}
                          >
                            Open
                            <ArrowUpRightIcon data-icon="inline-end" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
            <p className="mt-6 text-xs text-foreground/50">
              Not listed? Every board has one: search for the board&apos;s name and
              &ldquo;school locator&rdquo;, or call its admissions office. Boundary
              data from{" "}
              {CATCHMENT_SOURCES.map((s, i) => (
                <span key={s.board}>
                  {i > 0 && (i === CATCHMENT_SOURCES.length - 1 ? " and " : ", ")}
                  <a href={s.sourceUrl} className="underline underline-offset-4" target="_blank" rel="noopener">
                    {boardOf(s).short}
                  </a>
                </span>
              ))}
              .
            </p>
          </div>
        </section>

        <section aria-labelledby="how-title" className="border-t bg-card py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="how-title" className={H2}>
                How catchments work.
              </h2>
              <p className="mt-4 leading-relaxed text-foreground/70">
                Five things to know before you buy for a school.
              </p>
            </div>
            <ul className="space-y-5 border-t pt-6 lg:col-span-7 lg:col-start-6">
              {POINTS.map((p) => (
                <li key={p.lead} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 bg-primary" />
                  <p className="leading-relaxed text-foreground/70 text-pretty">
                    <span className="font-medium text-foreground">{p.lead}</span> {p.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Faq items={FAQS} title="Questions about school catchments." />

        <nav aria-label="Related" className="border-t">
          <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
            <p className="text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">Related</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[
                { href: "/new-home-prices", label: "New home prices by city" },
                { href: "/mortgage-rates", label: "Mortgage rates today" },
                { href: "/tools/mortgage-affordability-calculator", label: "Mortgage affordability" },
                { href: "/tools", label: "All free calculators" },
              ].map((l) => (
                <li key={l.href}>
                  <Button variant="outline" nativeButton={false} render={<Link href={l.href} />} className="h-9 px-3">
                    {l.label}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <FinalCta />
      </main>
    </>
  );
}
