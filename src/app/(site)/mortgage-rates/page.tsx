import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import * as motion from "motion/react-client";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { RateHistoryChart } from "@/components/globals/landing/rate-history-chart";
import { toolBySlug, toolPath } from "@/components/globals/landing/tools";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BOC_RATE_LABELS,
  BOC_SOURCE_URL,
  type BocRateId,
  formatRate,
  formatRateChange,
  formatRateDate,
} from "@/lib/boc-rates";
import { qualifyingRate } from "@/lib/finance/affordability";
import { payment } from "@/lib/finance/mortgage";
import { type BocData, getBocData } from "@/server/boc-rates";

const path = "/mortgage-rates";
const baseTitle = "Bank of Canada Rate Today and Mortgage Rates in Canada";
const description =
  "Today's Bank of Canada policy rate, prime rate, the big banks' posted 1-, 3- and 5-year fixed rates and the 5-year bond yield, updated from the Bank of Canada, with history since 2019 and what each rate means for your mortgage.";

const titleFor = (data: BocData | null) =>
  data
    ? `Bank of Canada Rate Today: ${formatRate(data.rates.policy.value)} · Prime ${formatRate(data.rates.prime.value)}`
    : baseTitle;

export async function generateMetadata(): Promise<Metadata> {
  const data = await getBocData();
  const title = titleFor(data);
  return {
    title: { absolute: `${title} | ${site.name}` },
    description,
    alternates: canadaAlternates(path),
    openGraph: { type: "article", siteName: site.name, locale: "en_CA", title, description, url: path },
    twitter: { card: "summary_large_image", title, description },
  };
}

const EASE = [0.16, 1, 0.3, 1] as const;
const reveal = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.8, ease: EASE },
} as const;

const CARDS: BocRateId[] = ["prime", "fixed5", "fixed3", "fixed1", "bond5"];
const EXAMPLE_MORTGAGE = 500_000;
const EXAMPLE_RATES = [3.5, 4, 4.5, 5, 5.5, 6, 6.5];
const money = (n: number) => `$${Math.round(n).toLocaleString("en-CA")}`;

const WHICH_RATE = [
  {
    lead: "Variable mortgages and HELOCs",
    text: "follow prime, and banks move prime the same day the Bank of Canada changes its rate. A variable rate is usually prime minus a discount, so a 0.25-point cut lowers it by 0.25 points.",
  },
  {
    lead: "Fixed mortgages",
    text: "track 5-year Government of Canada bond yields more than the policy rate. Fixed rates can rise while the Bank of Canada is cutting, and fall before it does.",
  },
  {
    lead: "Renewals",
    text: "reset to whatever rates are on your renewal date. Compare offers from other lenders a few months ahead: switching at renewal usually needs no penalty.",
  },
  {
    lead: "Breaking a fixed mortgage early",
    text: "costs the greater of three months' interest or the interest rate differential, which many big banks work out from their posted rates. That's why posted rates still matter even though few people pay them.",
  },
];

function faqsFor(data: BocData | null) {
  const p = data?.rates;
  return [
    {
      q: "What is the Bank of Canada rate today?",
      a: p
        ? `The Bank of Canada's target for the overnight rate is ${formatRate(p.policy.value)}${p.policy.changedOn && p.policy.previous != null ? `, changed from ${formatRate(p.policy.previous)} on ${formatRateDate(p.policy.changedOn)}` : ""}. It's the rate the Bank sets eight times a year, and it drives the prime rate that variable mortgages and lines of credit are priced from.`
        : "The Bank of Canada's target for the overnight rate is set eight times a year and drives the prime rate that variable mortgages and lines of credit are priced from. The current value is on the Bank of Canada's website.",
    },
    {
      q: "What is the prime rate in Canada today?",
      a: p
        ? `The prime rate at Canada's big banks is ${formatRate(p.prime.value)}, ${p.prime.followsPolicy ? `after the banks matched the Bank of Canada's change on ${formatRateDate(p.prime.date)}` : `as reported by the Bank of Canada for the week of ${formatRateDate(p.prime.date)}`}. Prime usually sits 2.20 points above the Bank of Canada's rate and moves with it.`
        : "Prime usually sits 2.20 points above the Bank of Canada's rate and moves with it.",
    },
    {
      q: "Why is the posted rate higher than the rate I'm offered?",
      a: "Posted rates are the big banks' list prices, published every week. Almost everyone gets a discount from them, often well over a point, from their bank, a broker or another lender. Shop around and treat the posted rate as a ceiling, not a quote.",
    },
    {
      q: "How does the mortgage stress test work?",
      a: "To get a mortgage from a federally regulated lender, you have to qualify at the greater of 5.25% or your contract rate plus 2 points. At a 4.5% rate you qualify at 6.5%. It caps how much you can borrow, not what you pay.",
    },
    {
      q: "How often does the Bank of Canada change rates?",
      a: "It announces its rate on eight scheduled dates a year, and can hold, raise or cut on each. Banks usually change prime the same day. Posted fixed rates change whenever the banks reprice, often weekly.",
    },
    {
      q: "Where do these numbers come from, and how current are they?",
      a: "Straight from the Bank of Canada's published data: the policy rate and bond yield daily, prime and the posted rates weekly. This page checks for new numbers every hour or so. For a decision, confirm the rate with your lender.",
    },
  ];
}

const RELATED = [
  "mortgage-payment-calculator",
  "mortgage-affordability-calculator",
  "mortgage-refinance-calculator",
  "mortgage-penalty-calculator",
  "mortgage-prepayment-calculator",
].map(toolBySlug);

export default async function Page() {
  const data = await getBocData();
  const faqs = faqsFor(data);
  const url = `${site.url}${path}`;
  const title = titleFor(data);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name: title,
        description,
        url,
        inLanguage: "en-CA",
        ...(data ? { dateModified: data.asOf } : {}),
        spatialCoverage: CANADA,
        isBasedOn: BOC_SOURCE_URL,
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Mortgage rates today", item: url },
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

  const policy = data?.rates.policy;
  const posted5 = data?.rates.fixed5.value;
  const closest = posted5 != null
    ? EXAMPLE_RATES.reduce((a, b) => (Math.abs(b - posted5) < Math.abs(a - posted5) ? b : a))
    : null;

  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid max-w-7xl items-start gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-24"
        >
          <div className="lg:col-span-5 lg:pr-4">
            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
              <span className="h-px w-8 bg-primary" />
              Rates today
            </p>
            <h1
              id="hero-title"
              className="mt-6 text-[clamp(2.3rem,4.6vw,3.8rem)] leading-[1] font-semibold tracking-tighter text-balance"
            >
              <span className="block">Bank of Canada rate today,</span>
              <span className="block text-primary">and what it means for your mortgage.</span>
            </h1>
            {policy ? (
              <div className="mt-8 border-y py-6">
                <p className="text-sm text-foreground/60">{BOC_RATE_LABELS.policy.label}</p>
                <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
                  {formatRate(policy.value)}
                </p>
                {policy.previous != null && policy.changedOn && (
                  <p className="mt-2 text-sm text-foreground/65 tabular-nums">
                    {policy.value > policy.previous ? "Raised" : "Cut"} from{" "}
                    {formatRate(policy.previous)} on {formatRateDate(policy.changedOn)} (
                    {formatRateChange(policy.value, policy.previous)})
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-8 border-y py-6 leading-relaxed text-foreground/70">
                Today&apos;s rates can&apos;t be loaded right now. They&apos;re always on the{" "}
                <a href={BOC_SOURCE_URL} className="underline underline-offset-4" rel="noopener" target="_blank">
                  Bank of Canada&apos;s website
                </a>
                .
              </p>
            )}
            <p className="mt-6 max-w-md text-lg leading-relaxed text-foreground/70 text-pretty">
              The rates that set what Canadians pay to borrow, straight from the
              Bank of Canada, with what each one moves.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href={toolPath(RELATED[0])} />}
                className="group"
              >
                Work out a payment
                <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href={toolPath(RELATED[1])} />}
              >
                How much can I afford?
              </Button>
            </div>
          </div>

          {data && (
            <div className="lg:col-span-7">
              <ul className="grid gap-px border bg-border sm:grid-cols-2">
                {CARDS.map((id) => {
                  const r = data.rates[id];
                  return (
                    <li key={id} className="flex flex-col bg-card p-5 first:sm:col-span-2">
                      <p className="text-sm text-foreground/60">{BOC_RATE_LABELS[id].label}</p>
                      <p className="mt-1 flex items-baseline gap-3">
                        <span className="text-3xl font-semibold tracking-tight tabular-nums">
                          {formatRate(r.value)}
                        </span>
                        {r.previous != null && r.changedOn && (
                          <span className="text-xs text-foreground/50 tabular-nums">
                            {formatRateChange(r.value, r.previous)}
                            {id === "bond5" ? " from the day before" : ` on ${formatRateDate(r.changedOn)}`}
                          </span>
                        )}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-foreground/65 text-pretty">
                        {BOC_RATE_LABELS[id].note}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-foreground/50">
                Source:{" "}
                <a href={BOC_SOURCE_URL} className="underline underline-offset-4" rel="noopener" target="_blank">
                  Bank of Canada
                </a>
                , as of {formatRateDate(data.asOf)}. Posted rates are the big banks&apos; weekly
                list prices.
              </p>
            </div>
          )}
        </section>

        {data && data.history.length > 1 && (
          <section aria-labelledby="history-title" className="border-t py-20 sm:py-28">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
              <motion.div {...reveal} className="lg:col-span-4">
                <h2
                  id="history-title"
                  className="text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance"
                >
                  Rates since {data.history[0].date.slice(0, 4)}.
                </h2>
                <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                  The policy rate and prime move together, in steps. Posted
                  fixed rates follow bond yields instead, so they can rise
                  while the Bank of Canada is cutting.
                </p>
              </motion.div>
              <motion.div {...reveal} className="lg:col-span-8">
                <RateHistoryChart data={data.history} />
              </motion.div>
            </div>
          </section>
        )}

        <section aria-labelledby="cost-title" className="border-t bg-card py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <motion.div {...reveal} className="lg:col-span-4">
              <h2
                id="cost-title"
                className="text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance"
              >
                What a rate change costs.
              </h2>
              <p className="mt-5 leading-relaxed text-foreground/65 text-pretty">
                The monthly payment on a {money(EXAMPLE_MORTGAGE)} mortgage over
                25 years, fixed rate. Each half point is about $135 to $150
                a month. The stress test column is the rate you&apos;d have to
                qualify at.
              </p>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={toolPath(RELATED[0])} />}
                className="group mt-6"
              >
                Try your own numbers
                <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5" />
              </Button>
            </motion.div>
            <motion.div {...reveal} className="lg:col-span-7 lg:col-start-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rate</TableHead>
                    <TableHead className="text-right">Monthly payment</TableHead>
                    <TableHead className="text-right">Qualify at</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {EXAMPLE_RATES.map((r) => (
                    <TableRow key={r} data-state={r === closest ? "selected" : undefined}>
                      <TableCell className="font-medium tabular-nums">
                        {formatRate(r)}
                        {r === closest && (
                          <span className="ml-2 text-xs font-normal text-foreground/55">
                            near today&apos;s posted 5-yr
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(
                          payment({
                            principal: EXAMPLE_MORTGAGE,
                            annualRate: r / 100,
                            years: 25,
                            frequency: "monthly",
                          }),
                        )}
                      </TableCell>
                      <TableCell className="text-right text-foreground/65 tabular-nums">
                        {formatRate(qualifyingRate(r / 100) * 100)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </motion.div>
          </div>
        </section>

        <section aria-labelledby="which-title" className="border-t py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <motion.div {...reveal} className="lg:col-span-4">
              <h2
                id="which-title"
                className="text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] font-semibold tracking-tight text-balance"
              >
                Which rate moves your mortgage.
              </h2>
            </motion.div>
            <motion.ul {...reveal} className="space-y-5 border-t pt-6 lg:col-span-7 lg:col-start-6">
              {WHICH_RATE.map((p) => (
                <li key={p.lead} className="flex gap-3">
                  <span className="mt-2 size-1.5 shrink-0 bg-primary" />
                  <p className="leading-relaxed text-foreground/70 text-pretty">
                    <span className="font-medium text-foreground">{p.lead}</span> {p.text}
                  </p>
                </li>
              ))}
            </motion.ul>
          </div>
        </section>

        <Faq items={faqs} title="Questions about rates." />

        <nav aria-label="Mortgage calculators" className="border-t">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
            <p className="shrink-0 text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">
              Put a rate to work
            </p>
            <ul className="flex flex-wrap gap-2">
              {RELATED.map((t) => (
                <li key={t.slug}>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={toolPath(t)} />}
                    className="h-9 px-3"
                  >
                    {t.name}
                  </Button>
                </li>
              ))}
              <li>
                <Button
                  variant="ghost"
                  nativeButton={false}
                  render={<a href={BOC_SOURCE_URL} target="_blank" rel="noopener" />}
                  className="h-9 px-3"
                >
                  Bank of Canada rates
                  <ArrowUpRightIcon data-icon="inline-end" />
                </Button>
              </li>
            </ul>
          </div>
        </nav>
        <FinalCta />
      </main>
    </>
  );
}
