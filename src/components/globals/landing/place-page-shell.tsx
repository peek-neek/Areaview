// The shared layout of the free calculator pages for one place (a
// province, territory or city): breadcrumb, heading, the real calculator
// opened on that place, notes beside worked tables, the report pitch, FAQ,
// links to the other places and the other calculators. Structured data
// (WebApplication, BreadcrumbList, FAQPage) is built from the same props.
import type { Metadata } from "next";
import { CheckIcon, type LucideIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { StandaloneCalculators } from "@/components/globals/report/calculators/standalone-calculators";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";
import type { Province } from "@/lib/finance/provinces";
import type { SavedCalculators } from "@/lib/finance/scenario";
import { Faq } from "./faq";
import { JsonLd } from "./json-ld";
import { BAND, SectionHead } from "./section-head";
import { OtherTools, ReportPitch } from "./tool-page";
import { type Tool, toolPath } from "./tools";

export const PLACE_ACCENT = SECTION_ACCENT.calculators;

export function placeMetadata(path: string, title: string, description: string): Metadata {
  return {
    title: { absolute: `${title} | ${site.name}` },
    description,
    alternates: canadaAlternates(path),
    openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: path },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** A grid of links to the same calculator for other places. */
export function PlaceLinkGrid({
  id,
  title,
  items,
  parent,
  showAll,
}: {
  id: string;
  title: string;
  items: { href: string; name: string; detail: string }[];
  parent: Tool;
  /** Show the link back to the all-places calculator. */
  showAll?: boolean;
}) {
  return (
    <section aria-labelledby={id} className={BAND.plain}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead id={id} icon={MapPinIcon} accent={PLACE_ACCENT} eyebrow="By place" title={title} />
        <ul className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((i) => (
            <li key={i.href}>
              <Link
                href={i.href}
                className={cn(
                  WIDGET,
                  "flex h-full flex-col gap-0.5 px-4 py-3 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                )}
              >
                <span className="text-sm font-semibold">{i.name}</span>
                <span className="text-[13px] text-foreground/55 tabular-nums">{i.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
        {showAll && (
          <Button
            variant="link"
            nativeButton={false}
            render={<Link href={toolPath(parent)} />}
            className="mt-6 px-0"
          >
            The {parent.name.toLowerCase()} calculator for anywhere in Canada
          </Button>
        )}
      </div>
    </section>
  );
}

export function PlacePageShell({
  parent,
  path,
  placeName,
  areaType = "AdministrativeArea",
  h1,
  intro,
  description,
  calculator,
  preset,
  notesIcon,
  notesEyebrow,
  notesTitle,
  notes,
  related,
  tables,
  faqs,
  faqTitle,
  links,
}: {
  parent: Tool;
  path: string;
  placeName: string;
  areaType?: "AdministrativeArea" | "City";
  h1: string;
  intro: string;
  description: string;
  calculator: { province: Province; city?: "toronto" | "montreal"; municipality?: string };
  /** Calculator figures this page opens on (e.g. the city's average rent). */
  preset?: SavedCalculators;
  notesIcon: LucideIcon;
  notesEyebrow: string;
  notesTitle: string;
  notes: string[];
  /** Links under the notes, to related pages for the same place. */
  related?: { href: string; label: string }[];
  /** Worked tables beside the notes. */
  tables: React.ReactNode;
  faqs: { q: string; a: string }[];
  faqTitle: string;
  /** Links to the other places. */
  links: React.ReactNode;
}) {
  const url = `${site.url}${path}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": url,
        name: h1,
        url,
        description,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        inLanguage: "en-CA",
        isAccessibleForFree: true,
        areaServed: { "@type": areaType, name: placeName, containedInPlace: CANADA },
        offers: { "@type": "Offer", price: 0, priceCurrency: "CAD" },
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Free calculators", item: `${site.url}/tools` },
          { "@type": "ListItem", position: 3, name: parent.h1, item: `${site.url}${toolPath(parent)}` },
          { "@type": "ListItem", position: 4, name: placeName, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        {/* Short on purpose: the calculator starts high on the screen. */}
        <section aria-labelledby="tool-title" className="mx-auto max-w-7xl px-5 pt-6 pb-6 sm:px-8 lg:pt-8">
          <nav aria-label="Breadcrumb" className="text-[13px] text-foreground/55">
            <Link href="/tools" className="hover:text-foreground">
              Free calculators
            </Link>
            {" / "}
            <Link href={toolPath(parent)} className="hover:text-foreground">
              {parent.name}
            </Link>
            {" / "}
            <span className="text-foreground/80">{placeName}</span>
          </nav>
          <h1
            id="tool-title"
            className="mt-4 text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] font-semibold tracking-tighter text-balance"
          >
            {h1}
          </h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-foreground/70 text-pretty">{intro}</p>
        </section>

        <section aria-label="Calculator" className="bg-muted/50 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <StandaloneCalculators
              initialCalculator={parent.calculator}
              place={calculator}
              preset={preset}
              fit
            />
          </div>
        </section>

        <section aria-labelledby="how-title" className={BAND.plain}>
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHead
                id="how-title"
                icon={notesIcon}
                accent={PLACE_ACCENT}
                eyebrow={notesEyebrow}
                title={notesTitle}
              />
              <ul className="mt-8 space-y-3">
                {notes.map((n) => (
                  <li key={n} className="flex gap-2.5 leading-relaxed text-foreground/70">
                    <CheckIcon aria-hidden className="mt-1 size-4 shrink-0" style={{ color: PLACE_ACCENT }} />
                    {n}
                  </li>
                ))}
              </ul>
              {related && related.length > 0 && (
                <div className="mt-4 flex flex-col items-start">
                  {related.map((r) => (
                    <Button
                      key={r.href}
                      variant="link"
                      nativeButton={false}
                      render={<Link href={r.href} />}
                      className="px-0"
                    >
                      {r.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid gap-4 lg:col-span-7">{tables}</div>
          </div>
        </section>

        <ReportPitch audience={parent.audience} />
        <Faq items={faqs} title={faqTitle} />
        {links}
        <OtherTools current={parent.slug} />
      </main>
    </>
  );
}

/** A titled card holding a worked table, with a note under it. */
export function WorkedTable({
  title,
  note,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(WIDGET, "px-5 pt-4 pb-2")}>
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-2 overflow-x-auto">{children}</div>
      {note && <p className="py-3 text-[13px] leading-relaxed text-foreground/55">{note}</p>}
    </div>
  );
}
