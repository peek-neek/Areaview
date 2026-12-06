import type { Metadata } from "next";
import {
  BadgePercentIcon,
  CheckIcon,
  GlobeIcon,
  type LucideIcon,
  MapPinIcon,
  TableIcon,
  UserRoundCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { StandaloneCalculators } from "@/components/globals/report/calculators/standalone-calculators";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Bracket } from "@/lib/finance/ontario-rules";
import { Faq } from "./faq";
import { JsonLd } from "./json-ld";
import {
  EXAMPLE_PRICES,
  LTT_PLACES,
  type LttPlace,
  lttPlacePath,
  money,
  placeFaqs,
  placeTax,
  rate,
} from "./ltt-places";
import { BAND, SectionHead } from "./section-head";
import { checkedOn, OtherTools, ReportPitch } from "./tool-page";
import { ESTIMATE, toolBySlug, toolPath } from "./tools";

const ACCENT = SECTION_ACCENT.calculators;
const parent = toolBySlug("land-transfer-tax-calculator");

export function lttPlaceMetadata(p: LttPlace): Metadata {
  const url = lttPlacePath(p);
  return {
    title: { absolute: `${p.metaTitle} | ${site.name}` },
    description: p.metaDescription,
    alternates: canadaAlternates(url),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_CA",
      title: p.metaTitle,
      description: p.metaDescription,
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: p.metaTitle,
      description: p.metaDescription,
    },
  };
}

/** "Up to $55,000", "$55,000 to $250,000", "Above $2,000,000". */
function band(rows: Bracket[], i: number) {
  const from = rows[i].from;
  const to = rows[i + 1]?.from;
  if (to == null) return `Above ${money(from)}`;
  if (from === 0) return `Up to ${money(to)}`;
  return `${money(from)} to ${money(to)}`;
}

/** Links to every province's page (and back to the all-provinces one). */
export function LttPlaceLinks({ current }: { current?: string }) {
  return (
    <section aria-labelledby="ltt-places-title" className={BAND.plain}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="ltt-places-title"
          icon={MapPinIcon}
          accent={ACCENT}
          eyebrow="By province"
          title="Land transfer tax in each province and territory."
        />
        <ul className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {LTT_PLACES.filter((p) => p.slug !== current).map((p) => (
            <li key={p.slug}>
              <Link
                href={lttPlacePath(p)}
                className={cn(
                  WIDGET,
                  "flex h-full flex-col gap-0.5 px-4 py-3 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                )}
              >
                <span className="text-sm font-semibold">{p.name}</span>
                <span className="text-[13px] text-foreground/55 first-letter:uppercase">
                  {p.taxName}
                </span>
              </Link>
            </li>
          ))}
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

function Fact({
  icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <IconTile icon={icon} accent={ACCENT} size="sm" className="mt-0.5" />
      <div className="min-w-0">
        <p className="text-[13px] font-semibold" style={{ color: ACCENT }}>
          {label}
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-foreground/70 text-pretty">
          {children}
        </p>
      </div>
    </li>
  );
}

export function LttPlacePage({ place: p }: { place: LttPlace }) {
  const url = `${site.url}${lttPlacePath(p)}`;
  const faqs = placeFaqs(p, ESTIMATE);
  const examples = EXAMPLE_PRICES.map((price) => ({
    price,
    full: placeTax(p, price, false).total,
    ftb: placeTax(p, price, true).total,
  }));
  const showFtb = examples.some((e) => e.ftb < e.full);
  const Tax = p.taxName.charAt(0).toUpperCase() + p.taxName.slice(1);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": url,
        name: p.h1,
        url,
        description: p.metaDescription,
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
              Land transfer tax
            </Link>
            {" / "}
            <span className="text-foreground/80">{p.name}</span>
          </nav>
          <h1
            id="tool-title"
            className="mt-4 text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] font-semibold tracking-tighter text-balance"
          >
            {p.h1}
          </h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-foreground/70 text-pretty">
            {p.intro}
          </p>
        </section>

        <section aria-label="Calculator" className="bg-muted/50 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <StandaloneCalculators
              initialCalculator="landTransfer"
              place={{ province: p.province, city: p.city }}
              fit
            />
          </div>
        </section>

        <section aria-label={`${Tax} at a glance`} className="mx-auto max-w-7xl px-5 pt-14 sm:px-8">
          <ul className={cn(WIDGET, "grid gap-4 p-5 md:grid-cols-3 md:gap-6")}>
            <Fact icon={TableIcon} label={Tax}>
              {!p.brackets
                ? p.rule
                : p.brackets.length > 1
                  ? "Two taxes, Ontario's and Toronto's, each charged in bands."
                  : `Charged in ${p.brackets[0].rows.length} bands, from ${rate(p.brackets[0].rows[0].rate)} to ${rate(p.brackets[0].rows.at(-1)!.rate)}.`}
            </Fact>
            <Fact icon={UserRoundCheckIcon} label="First-time buyers">
              {p.firstTimeBuyer ?? "No first-time buyer relief."}
            </Fact>
            {p.nonResident && (
              <Fact icon={GlobeIcon} label="Non-residents">
                {p.nonResident}
              </Fact>
            )}
          </ul>
          <p className="mt-3 text-xs text-foreground/50">
            Rules checked {checkedOn}. Your figures stay in this browser.
          </p>
        </section>

        <section aria-labelledby="how-title" className={BAND.plain}>
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHead
                id="how-title"
                icon={BadgePercentIcon}
                accent={ACCENT}
                eyebrow="How it's worked out"
                title={`${Tax} in ${p.name}.`}
              />
              {p.notes.length > 0 && (
                <ul className="mt-8 space-y-3">
                  {p.notes.map((n) => (
                    <li key={n} className="flex gap-2.5 leading-relaxed text-foreground/70">
                      <CheckIcon aria-hidden className="mt-1 size-4 shrink-0" style={{ color: ACCENT }} />
                      {n}
                    </li>
                  ))}
                </ul>
              )}
              <Button
                variant="link"
                nativeButton={false}
                render={<Link href={`/tools/closing-costs-calculator/${p.slug}`} />}
                className="mt-4 px-0"
              >
                Every closing cost in {p.name}, not just the tax
              </Button>
            </div>
            <div className="grid gap-4 lg:col-span-7">
              {p.brackets ? (
                p.brackets.map((b) => (
                  <div key={b.title} className={cn(WIDGET, "px-5 pt-4 pb-2")}>
                    <h3 className="font-semibold">{b.title}</h3>
                    <Table className="mt-2">
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>Part of the price</TableHead>
                          <TableHead className="text-right">Rate</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {b.rows.map((row, i) => (
                          <TableRow key={row.from}>
                            <TableCell className="tabular-nums">{band(b.rows, i)}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {rate(row.rate)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {b.note && (
                      <p className="py-3 text-[13px] leading-relaxed text-foreground/55">{b.note}</p>
                    )}
                  </div>
                ))
              ) : (
                <div className={cn(WIDGET, "p-5")}>
                  <h3 className="font-semibold">How it&apos;s charged</h3>
                  <p className="mt-2 leading-relaxed text-foreground/70">{p.rule}</p>
                </div>
              )}

              <div className={cn(WIDGET, "px-5 pt-4 pb-2")}>
                <h3 className="font-semibold">
                  {Tax} at common prices{p.estimate ? " (estimates)" : ""}
                </h3>
                <Table className="mt-2">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Purchase price</TableHead>
                      <TableHead className="text-right">{Tax}</TableHead>
                      {showFtb && (
                        <TableHead className="text-right">First-time buyer</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {examples.map((e) => (
                      <TableRow key={e.price}>
                        <TableCell className="tabular-nums">{money(e.price)}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {money(e.full)}
                        </TableCell>
                        {showFtb && (
                          <TableCell className="text-right tabular-nums">{money(e.ftb)}</TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="py-3 text-[13px] leading-relaxed text-foreground/55">
                  Worked out with the same rules as the calculator, for a home
                  with one single-family residence
                  {p.province === "QC" || p.province === "NB" || p.province === "PE"
                    ? ", where the price is at least the assessed value"
                    : ""}
                  .
                </p>
              </div>
            </div>
          </div>
        </section>

        <ReportPitch audience={parent.audience} />
        <Faq items={faqs} title={`Questions about the ${p.taxName} in ${p.name}.`} />
        <LttPlaceLinks current={p.slug} />
        <OtherTools current={parent.slug} />
      </main>
    </>
  );
}
