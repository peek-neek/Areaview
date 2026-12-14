// /new-home-prices and /new-home-prices/[city]: new-home prices (Statistics
// Canada's New Housing Price Index) and housing starts (CMHC) by metro area.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { PriceIndexChart, StartsChart } from "@/components/globals/landing/new-homes-charts";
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
import {
  formatChange,
  formatMonth,
  MARKET_AREAS,
  type MarketArea,
  NHPI_SOURCE_URL,
  priceRead,
  STARTS_SOURCE_URL,
  startsRead,
} from "@/lib/housing-market";
import type { AreaMarket } from "@/server/housing-market";

export const NEW_HOMES_PATH = "/new-home-prices";
export const newHomesCityPath = (slug: string) => `${NEW_HOMES_PATH}/${slug}`;

const count = (n: number) => Math.round(n).toLocaleString("en-CA");
/** "4.3%" without a sign, for sentences that already say up or down. */
const pctAbs = (n: number) => `${Math.abs(n).toFixed(1)}%`;
const TONE = (pct: number | null) =>
  pct == null || Math.abs(pct) <= 0.5
    ? ""
    : pct > 0
      ? "text-emerald-700 dark:text-emerald-400"
      : "text-red-700 dark:text-red-400";

const EYEBROW = "flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase";
const H1 = "mt-6 text-[clamp(2.3rem,4.6vw,3.8rem)] leading-[1] font-semibold tracking-tighter text-balance";
const H2 = "text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance";

function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title: { absolute: `${title} | ${site.name}` },
    description,
    alternates: canadaAlternates(path),
    openGraph: { type: "article", siteName: site.name, locale: "en_CA", title, description, url: path },
    twitter: { card: "summary_large_image", title, description },
  };
}

function jsonLd(path: string, name: string, description: string, faqs: { q: string; a: string }[], crumbs: { name: string; path: string }[], updated?: string) {
  const url = `${site.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name,
        description,
        url,
        inLanguage: "en-CA",
        ...(updated ? { dateModified: updated } : {}),
        spatialCoverage: CANADA,
        isBasedOn: [NHPI_SOURCE_URL, STARTS_SOURCE_URL],
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          ...crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 2, name: c.name, item: `${site.url}${c.path}` })),
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}

const GENERAL_FAQS = [
  {
    q: "What is the New Housing Price Index?",
    a: "A monthly Statistics Canada survey of what builders charge for new single-family homes (detached, semi-detached and townhouses) with the same features from month to month, house and land together. It's set to 100 in December 2016, so 120 means new homes cost about 20% more than then. It doesn't cover condo apartments or resale homes.",
  },
  {
    q: "What counts as a housing start?",
    a: "CMHC counts a home as started once the concrete has been poured for the whole of its footing. Every home in an apartment building starts at the same time, so one large tower can make a month jump. That's why comparing a full 12 months with the 12 before is steadier than any single month.",
  },
  {
    q: "Do these numbers tell me what a resale home is worth?",
    a: "No. They track new homes from builders and how many are being built, which shapes the market around resale homes: falling new-home prices and builder incentives compete with resale listings, and a wave of completions adds supply. For a resale price, compare recent sales nearby with your agent.",
  },
  {
    q: "How often are the figures updated?",
    a: "Both are monthly. Statistics Canada publishes the price index around the third week of the following month, and CMHC's starts come out mid-month. This page picks up new figures within a day of their release.",
  },
];

function Sources({ market }: { market: Pick<AreaMarket, "prices" | "starts"> }) {
  return (
    <p className="mt-3 text-xs text-foreground/50">
      Sources:{" "}
      <a href={NHPI_SOURCE_URL} className="underline underline-offset-4" target="_blank" rel="noopener">
        Statistics Canada, New Housing Price Index
      </a>
      {market.prices && ` (${formatMonth(market.prices.latest.month)})`} and{" "}
      <a href={STARTS_SOURCE_URL} className="underline underline-offset-4" target="_blank" rel="noopener">
        CMHC housing starts
      </a>
      {market.starts && ` (${formatMonth(market.starts.latestMonth)})`}.
    </p>
  );
}

function CityLinks({ current }: { current?: string }) {
  return (
    <nav aria-label="New home prices by city" className="border-t">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <p className="text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">
          New home prices and starts by city
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {MARKET_AREAS.filter((a) => a.slug !== current).map((a) => (
            <li key={a.slug}>
              <Button variant="outline" nativeButton={false} render={<Link href={newHomesCityPath(a.slug)} />} className="h-9 px-3">
                {a.name}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function Unavailable() {
  return (
    <p className="mt-8 border-y py-6 leading-relaxed text-foreground/70">
      The latest figures can&apos;t be loaded right now. They&apos;re always on{" "}
      <a href={NHPI_SOURCE_URL} className="underline underline-offset-4" target="_blank" rel="noopener">
        Statistics Canada&apos;s website
      </a>
      .
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Index                                                              */
/* ------------------------------------------------------------------ */

const INDEX_TITLE = "New Home Prices and Housing Starts in Canada, by City";
const INDEX_DESCRIPTION =
  "Are new home prices going up or down where you live? Statistics Canada's New Housing Price Index and CMHC housing starts for 36 Canadian cities, updated monthly, with what the numbers mean for buyers and sellers.";

export const newHomesIndexMetadata = () => pageMetadata(NEW_HOMES_PATH, INDEX_TITLE, INDEX_DESCRIPTION);

export function NewHomesIndexPage({ markets }: { markets: AreaMarket[] | null }) {
  const canada = markets?.find((m) => m.canada)?.canada ?? null;
  const updated = markets?.find((m) => m.prices)?.prices?.latest.month;
  const rows = markets?.filter((m) => m.area) ?? [];
  const falling = rows.filter((m) => m.prices && m.prices.scope === m.area!.name && (m.prices.yearChange ?? 0) < 0).length;
  const withOwnIndex = rows.filter((m) => m.prices && m.prices.scope === m.area!.name).length;

  return (
    <>
      <JsonLd
        data={jsonLd(NEW_HOMES_PATH, INDEX_TITLE, INDEX_DESCRIPTION, GENERAL_FAQS, [{ name: "New home prices", path: NEW_HOMES_PATH }], updated)}
      />
      <main id="top" className="overflow-x-clip">
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-7xl gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-20">
          <div className="lg:col-span-7">
            <p className={EYEBROW}>
              <span className="h-px w-8 bg-primary" />
              New homes · updated monthly
            </p>
            <h1 id="hero-title" className={H1}>
              <span className="block">New home prices and</span>
              <span className="block text-primary">housing starts, by city.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
              What builders charge for new homes compared with a year ago, and
              how many homes are going up, for 36 Canadian cities. Straight from
              Statistics Canada and CMHC.
            </p>
          </div>
          {canada && (
            <div className="self-end border-y py-6 lg:col-span-4 lg:col-start-9">
              <p className="text-sm text-foreground/60">New home prices across Canada</p>
              <p className={`mt-1 text-5xl font-semibold tracking-tight tabular-nums ${TONE(canada.yearChange)}`}>
                {canada.yearChange != null ? formatChange(canada.yearChange) : "—"}
              </p>
              <p className="mt-2 text-sm text-foreground/65">
                in the year to {formatMonth(canada.latest.month)}
                {canada.fromPeak < -0.5 && `, ${formatChange(canada.fromPeak)} from the ${formatMonth(canada.peak.month)} peak`}.
                {withOwnIndex > 0 && ` Prices fell in ${falling} of the ${withOwnIndex} cities with their own index.`}
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="table-title" className="border-t py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 id="table-title" className={H2}>
              Every city at a glance.
            </h2>
            {markets ? (
              <>
                <Table className="mt-8">
                  <TableHeader>
                    <TableRow>
                      <TableHead>City</TableHead>
                      <TableHead className="text-right">New home prices, 1 yr</TableHead>
                      <TableHead className="text-right">From the peak</TableHead>
                      <TableHead className="text-right">Starts, last 12 mo</TableHead>
                      <TableHead className="text-right">vs year before</TableHead>
                      <TableHead className="text-right">Under construction</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((m) => {
                      const a = m.area!;
                      const own = m.prices && m.prices.scope === a.name;
                      return (
                        <TableRow key={a.slug}>
                          <TableCell className="font-medium">
                            <Link href={newHomesCityPath(a.slug)} className="underline-offset-4 hover:underline">
                              {a.name}
                            </Link>
                            <span className="ml-1.5 text-xs text-foreground/50">{a.province}</span>
                          </TableCell>
                          <TableCell className={`text-right tabular-nums ${own ? TONE(m.prices!.yearChange) : ""}`}>
                            {m.prices?.yearChange != null ? formatChange(m.prices.yearChange) : "—"}
                            {m.prices && !own && <span className="ml-1 text-xs text-foreground/50">({m.prices.scope === a.nhpiNote ? "NB" : m.prices.scope})</span>}
                          </TableCell>
                          <TableCell className="text-right text-foreground/70 tabular-nums">
                            {m.prices ? (m.prices.fromPeak < -0.05 ? formatChange(m.prices.fromPeak) : "At peak") : "—"}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{m.starts ? count(m.starts.last12) : "—"}</TableCell>
                          <TableCell className={`text-right tabular-nums ${TONE(m.starts?.change ?? null)}`}>
                            {m.starts?.change != null ? formatChange(m.starts.change, 0) : "—"}
                          </TableCell>
                          <TableCell className="text-right text-foreground/70 tabular-nums">
                            {m.starts?.underConstruction != null ? count(m.starts.underConstruction) : "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <p className="mt-4 text-xs text-foreground/50">
                  Prices in brackets are the province&apos;s (or, in New Brunswick, Saint John,
                  Fredericton and Moncton together) where Statistics Canada doesn&apos;t publish the
                  city alone. A dash means CMHC doesn&apos;t publish monthly starts there.
                </p>
                <Sources market={rows.find((m) => m.prices && m.starts) ?? { prices: null, starts: null }} />
              </>
            ) : (
              <Unavailable />
            )}
          </div>
        </section>

        <Explainer />
        <Faq items={GENERAL_FAQS} title="Questions about new home prices." />
        <CityLinks />
        <FinalCta />
      </main>
    </>
  );
}

function Explainer({ name }: { name?: string }) {
  const points = [
    {
      lead: "Falling new-home prices",
      text: "mean builders are discounting or adding incentives to sell. Buyers of new builds have room to negotiate, and resale sellers compete with those deals.",
    },
    {
      lead: "Fewer housing starts",
      text: "mean less new supply in two to four years, when today's starts would have been finished. That tends to support prices later.",
    },
    {
      lead: "Lots under construction",
      text: `means a wave of completions is coming${name ? ` to ${name}` : ""}: more rentals and more condos for sale, often at once, which can soften rents and resale prices for a while.`,
    },
  ];
  return (
    <section aria-labelledby="meaning-title" className="border-t bg-card py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="meaning-title" className={H2}>
            What the numbers mean.
          </h2>
        </div>
        <ul className="space-y-5 border-t pt-6 lg:col-span-7 lg:col-start-6">
          {points.map((p) => (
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
  );
}

/* ------------------------------------------------------------------ */
/* City                                                               */
/* ------------------------------------------------------------------ */

const cityTitle = (a: MarketArea) => `New Home Prices and Housing Starts in ${a.name}`;
const cityDescription = (a: MarketArea) =>
  `Are new home prices in ${a.name} going up or down? The latest New Housing Price Index${a.nhpi == null ? ` for ${PROVINCE_NAMES[a.province]}` : ""} and CMHC housing starts${a.starts == null ? "" : ` for ${a.name}`}, with five years of history and what it means for buyers and sellers.`;

export const newHomesCityMetadata = (a: MarketArea) =>
  pageMetadata(newHomesCityPath(a.slug), cityTitle(a), cityDescription(a));

function cityFaqs(a: MarketArea, m: AreaMarket | null) {
  const p = m?.prices;
  const s = m?.starts;
  const where = p && p.scope !== a.name ? ` (Statistics Canada publishes ${p.scope === a.nhpiNote ? a.nhpiNote : p.scope} rather than ${a.name} alone)` : "";
  return [
    {
      q: `Are new home prices going down in ${a.name}?`,
      a: p
        ? `New home prices${where} ${p.yearChange == null ? "have no year-on-year figure yet" : p.yearChange < 0 ? `fell ${pctAbs(p.yearChange)}` : p.yearChange > 0 ? `rose ${pctAbs(p.yearChange)}` : "were flat"} in the year to ${formatMonth(p.latest.month)}${p.fromPeak < -0.5 ? `, and are ${pctAbs(p.fromPeak)} below their ${formatMonth(p.peak.month)} peak` : ""}. ${priceRead(p.yearChange)?.text ?? ""}`.trim()
        : `Statistics Canada doesn't publish a new home price index for ${a.name}.`,
    },
    {
      q: `How many homes are being built in ${a.name}?`,
      a: s
        ? `Builders started ${count(s.last12)} homes in the 12 months to ${formatMonth(s.latestMonth)}${s.change != null ? `, ${formatChange(s.change, 0)} on the 12 months before` : ""}${s.underConstruction != null ? `, and ${count(s.underConstruction)} were under construction` : ""}. ${startsRead(s.change)?.text ?? ""}`.trim()
        : `CMHC doesn't publish monthly housing starts for ${a.name}.`,
    },
    ...GENERAL_FAQS,
  ];
}

export function NewHomesCityPage({ area: a, market: m }: { area: MarketArea; market: AreaMarket | null }) {
  const path = newHomesCityPath(a.slug);
  const faqs = cityFaqs(a, m);
  const p = m?.prices;
  const s = m?.starts;
  const pRead = priceRead(p?.yearChange ?? null);
  const sRead = startsRead(s?.change ?? null);
  const scopeNote = p && p.scope !== a.name ? (p.scope === a.nhpiNote ? a.nhpiNote! : p.scope) : null;

  return (
    <>
      <JsonLd
        data={jsonLd(
          path,
          cityTitle(a),
          cityDescription(a),
          faqs,
          [
            { name: "New home prices", path: NEW_HOMES_PATH },
            { name: a.name, path },
          ],
          p?.latest.month,
        )}
      />
      <main id="top" className="overflow-x-clip">
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-7xl gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-20">
          <div className="lg:col-span-6">
            <p className={EYEBROW}>
              <span className="h-px w-8 bg-primary" />
              <Link href={NEW_HOMES_PATH} className="hover:text-foreground">New homes</Link> · {PROVINCE_NAMES[a.province]}
            </p>
            <h1 id="hero-title" className={H1}>
              <span className="block">New home prices and starts</span>
              <span className="block text-primary">in {a.name}.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
              Whether builders are raising or cutting prices, and how many new
              homes are on the way, from Statistics Canada and CMHC.
            </p>
            <div className="relative z-20 mt-8 max-w-xl">
              <AddressSearch />
            </div>
            <p className="mt-4 text-sm text-foreground/50">
              Check any {a.name} address: neighbourhood, schools, commute and every calculator. Your first two are free.
            </p>
          </div>

          {m ? (
            <div className="grid gap-px self-start border bg-border sm:grid-cols-2 lg:col-span-6">
              {p && (
                <div className="bg-card p-5">
                  <p className="text-sm text-foreground/60">New home prices, 1 year{scopeNote && ` (${scopeNote})`}</p>
                  <p className={`mt-1 text-4xl font-semibold tracking-tight tabular-nums ${TONE(p.yearChange)}`}>
                    {p.yearChange != null ? formatChange(p.yearChange) : "—"}
                  </p>
                  <p className="mt-2 text-sm text-foreground/65">
                    {p.fromPeak < -0.5
                      ? `${formatChange(p.fromPeak)} from the ${formatMonth(p.peak.month, { short: true })} peak`
                      : `At its five-year high`}
                    {m.canada && m.canada.yearChange != null && ` · Canada ${formatChange(m.canada.yearChange)}`}
                  </p>
                </div>
              )}
              {s && (
                <div className="bg-card p-5">
                  <p className="text-sm text-foreground/60">Homes started, last 12 months</p>
                  <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{count(s.last12)}</p>
                  <p className="mt-2 text-sm text-foreground/65 tabular-nums">
                    {s.change != null && <span className={TONE(s.change)}>{formatChange(s.change, 0)} on the year before</span>}
                    {s.change != null && s.underConstruction != null && " · "}
                    {s.underConstruction != null && `${count(s.underConstruction)} under construction`}
                  </p>
                </div>
              )}
              {(pRead || sRead) && (
                <div className="space-y-2 bg-card p-5 text-sm leading-relaxed sm:col-span-2">
                  {pRead && <p>{pRead.text}</p>}
                  {sRead && <p>{sRead.text}</p>}
                </div>
              )}
            </div>
          ) : (
            <div className="lg:col-span-6">
              <Unavailable />
            </div>
          )}
        </section>

        {p && (
          <section aria-labelledby="prices-title" className="border-t py-20 sm:py-24">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 id="prices-title" className={H2}>
                  New home prices since {p.series[0].month.slice(0, 4)}.
                </h2>
                <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                  Statistics Canada&apos;s New Housing Price Index for {scopeNote ?? a.name}, against
                  Canada&apos;s. December 2016 is 100: {p.latest.value.toFixed(1)} means new homes cost
                  about {Math.abs(Math.round(p.latest.value - 100))}% {p.latest.value >= 100 ? "more" : "less"} than then.
                </p>
              </div>
              <div className="lg:col-span-8">
                <PriceIndexChart area={p.series} areaLabel={scopeNote ?? a.name} canada={p.scope === "Canada" ? null : (m?.canada?.series ?? null)} />
              </div>
            </div>
          </section>
        )}

        {s && (
          <section aria-labelledby="starts-title" className="border-t py-20 sm:py-24">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 id="starts-title" className={H2}>
                  Homes started each month.
                </h2>
                <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                  CMHC&apos;s count for the {a.name} area, all home types. Apartment buildings start all
                  their units at once, so single months jump around.
                  {s.completions12 != null && ` ${count(s.completions12)} homes were finished in the last 12 months.`}
                </p>
              </div>
              <div className="lg:col-span-8">
                <StartsChart data={s.series} />
              </div>
            </div>
          </section>
        )}

        {m && (
          <div className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
            <Sources market={m} />
          </div>
        )}

        <Explainer name={a.name} />
        <Faq items={faqs} title={`Questions about new homes in ${a.name}.`} />
        <nav aria-label="Related" className="border-t">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-5 py-10 sm:px-8">
            <Button variant="outline" nativeButton={false} render={<Link href={NEW_HOMES_PATH} />} className="group h-9 px-3">
              All cities
              <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/mortgage-rates" />} className="h-9 px-3">
              Mortgage rates today
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/tools/mortgage-affordability-calculator" />} className="h-9 px-3">
              How much house you can afford
            </Button>
            <Button variant="ghost" nativeButton={false} render={<a href={NHPI_SOURCE_URL} target="_blank" rel="noopener" />} className="h-9 px-3">
              Statistics Canada data
              <ArrowUpRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </nav>
        <CityLinks current={a.slug} />
        <FinalCta />
      </main>
    </>
  );
}
