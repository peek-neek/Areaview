import type { Metadata } from "next";
import { CheckIcon, MapPinIcon, ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { StandaloneCalculators } from "@/components/globals/report/calculators/standalone-calculators";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CLOSING_EXAMPLE,
  CLOSING_EXAMPLE_PRICES,
  CLOSING_PLACES,
  closingCopy,
  closingFaqs,
  closingNotes,
  closingPlacePath,
  placeClosing,
} from "./closing-places";
import { Faq } from "./faq";
import { JsonLd } from "./json-ld";
import { type LttPlace, lttPlacePath, money } from "./ltt-places";
import { BAND, SectionHead } from "./section-head";
import { checkedOn, OtherTools, ReportPitch } from "./tool-page";
import { ESTIMATE, toolBySlug, toolPath } from "./tools";

const ACCENT = SECTION_ACCENT.calculators;
const parent = toolBySlug("closing-costs-calculator");

export function closingPlaceMetadata(p: LttPlace): Metadata {
  const url = closingPlacePath(p);
  const { metaTitle, metaDescription } = closingCopy(p);
  return {
    title: { absolute: `${metaTitle} | ${site.name}` },
    description: metaDescription,
    alternates: canadaAlternates(url),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_CA",
      title: metaTitle,
      description: metaDescription,
      url,
    },
    twitter: { card: "summary_large_image", title: metaTitle, description: metaDescription },
  };
}

/** Links to every place's closing cost page (and back to the main one). */
export function ClosingPlaceLinks({ current }: { current?: string }) {
  return (
    <section aria-labelledby="closing-places-title" className={BAND.plain}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="closing-places-title"
          icon={MapPinIcon}
          accent={ACCENT}
          eyebrow="By province"
          title="Closing costs in each province and territory."
        />
        <ul className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {CLOSING_PLACES.filter((p) => p.slug !== current).map((p) => {
            const ex = placeClosing(p, CLOSING_EXAMPLE);
            return (
              <li key={p.slug}>
                <Link
                  href={closingPlacePath(p)}
                  className={cn(
                    WIDGET,
                    "flex h-full flex-col gap-0.5 px-4 py-3 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  )}
                >
                  <span className="text-sm font-semibold">{p.name}</span>
                  <span className="text-[13px] text-foreground/55 tabular-nums">
                    About {money(ex.closingCosts)} on {money(CLOSING_EXAMPLE)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {current && (
          <Button
            variant="link"
            nativeButton={false}
            render={<Link href={toolPath(parent)} />}
            className="mt-6 px-0"
          >
            All provinces in one calculator
          </Button>
        )}
      </div>
    </section>
  );
}

export function ClosingPlacePage({ place: p }: { place: LttPlace }) {
  const url = `${site.url}${closingPlacePath(p)}`;
  const copy = closingCopy(p);
  const faqs = closingFaqs(p, ESTIMATE);
  const notes = closingNotes(p);
  const ex = copy.example;
  const rows = CLOSING_EXAMPLE_PRICES.map((price) => {
    const full = placeClosing(p, price);
    const ftb = placeClosing(p, price, { firstTimeBuyer: true });
    return { price, closing: full.closingCosts, cash: full.cashToClose, ftb: ftb.closingCosts };
  });
  const showFtb = rows.some((r) => r.ftb < r.closing);
  const lines = ex.lines.filter((l) => l.amount > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": url,
        name: copy.h1,
        url,
        description: copy.metaDescription,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        inLanguage: "en-CA",
        isAccessibleForFree: true,
        areaServed: { "@type": "AdministrativeArea", name: p.name, containedInPlace: CANADA },
        offers: { "@type": "Offer", price: 0, priceCurrency: "CAD" },
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Free calculators", item: `${site.url}/tools` },
          { "@type": "ListItem", position: 3, name: parent.h1, item: `${site.url}${toolPath(parent)}` },
          { "@type": "ListItem", position: 4, name: p.name, item: url },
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
              Closing costs
            </Link>
            {" / "}
            <span className="text-foreground/80">{p.name}</span>
          </nav>
          <h1
            id="tool-title"
            className="mt-4 text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] font-semibold tracking-tighter text-balance"
          >
            {copy.h1}
          </h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-foreground/70 text-pretty">
            {copy.intro}
          </p>
        </section>

        <section aria-label="Calculator" className="bg-muted/50 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <StandaloneCalculators
              initialCalculator="closing"
              place={{ province: p.province, city: p.city }}
              fit
            />
          </div>
        </section>

        <section aria-labelledby="how-title" className={BAND.plain}>
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHead
                id="how-title"
                icon={ReceiptTextIcon}
                accent={ACCENT}
                eyebrow="What to budget"
                title={`Closing costs in ${p.name}.`}
              />
              <ul className="mt-8 space-y-3">
                {notes.map((n) => (
                  <li key={n} className="flex gap-2.5 leading-relaxed text-foreground/70">
                    <CheckIcon aria-hidden className="mt-1 size-4 shrink-0" style={{ color: ACCENT }} />
                    {n}
                  </li>
                ))}
              </ul>
              <Button
                variant="link"
                nativeButton={false}
                render={<Link href={lttPlacePath(p)} />}
                className="mt-4 px-0"
              >
                {p.name} {p.taxName}: rates and calculator
              </Button>
            </div>
            <div className="grid gap-4 lg:col-span-7">
              <div className={cn(WIDGET, "px-5 pt-4 pb-2")}>
                <h3 className="font-semibold">
                  Closing costs on a {money(CLOSING_EXAMPLE)} home
                </h3>
                <Table className="mt-2">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Cost</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell>{l.label}</TableCell>
                        <TableCell className="text-right tabular-nums">{money(l.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell className="font-semibold">Closing costs</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {money(ex.closingCosts)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Cash to close, with {money(ex.downPayment)} down</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {money(ex.cashToClose)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
                <p className="py-3 text-[13px] leading-relaxed text-foreground/55">
                  Typical starting figures for legal fees, title insurance,
                  inspection and moving; the {p.taxName} is worked out with the
                  calculator&apos;s rules{p.estimate ? " (estimate)" : ""}.
                </p>
              </div>

              <div className={cn(WIDGET, "px-5 pt-4 pb-2")}>
                <h3 className="font-semibold">Closing costs at common prices</h3>
                <div className="overflow-x-auto">
                  <Table className="mt-2">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Price</TableHead>
                        <TableHead className="text-right">Closing costs</TableHead>
                        {showFtb && <TableHead className="text-right">First-time buyer</TableHead>}
                        <TableHead className="text-right">Cash to close</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={r.price}>
                          <TableCell className="tabular-nums">{money(r.price)}</TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {money(r.closing)}
                          </TableCell>
                          {showFtb && (
                            <TableCell className="text-right tabular-nums">{money(r.ftb)}</TableCell>
                          )}
                          <TableCell className="text-right tabular-nums">{money(r.cash)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="py-3 text-[13px] leading-relaxed text-foreground/55">
                  Cash to close assumes 20% down. Rules checked {checkedOn}.
                </p>
              </div>
            </div>
          </div>
        </section>

        <ReportPitch audience={parent.audience} />
        <Faq items={faqs} title={`Questions about closing costs in ${p.name}.`} />
        <ClosingPlaceLinks current={p.slug} />
        <OtherTools current={parent.slug} />
      </main>
    </>
  );
}
