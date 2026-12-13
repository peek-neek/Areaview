import type { Metadata } from "next";
import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Link from "next/link";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { StandaloneCalculators } from "@/components/globals/report/calculators/standalone-calculators";
import { Button } from "@/components/ui/button";
import { RULES_CHECKED } from "@/lib/finance/ontario-rules";
import { Faq } from "./faq";
import { JsonLd } from "./json-ld";
import { type Tool, TOOLS, toolPath } from "./tools";

export const checkedOn = new Date(`${RULES_CHECKED}T12:00:00`).toLocaleDateString(
  "en-CA",
  { month: "long", day: "numeric", year: "numeric" },
);

export function toolMetadata(t: Tool): Metadata {
  const url = toolPath(t);
  return {
    title: { absolute: `${t.metaTitle} | ${site.name}` },
    description: t.metaDescription,
    alternates: canadaAlternates(url),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_CA",
      title: t.metaTitle,
      description: t.metaDescription,
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: t.metaTitle,
      description: t.metaDescription,
    },
  };
}

/** Links to every other free calculator. */
export function OtherTools({ current }: { current?: string }) {
  return (
    <nav aria-label="More free calculators" className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
        <p className="shrink-0 text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">
          More free calculators
        </p>
        <ul className="flex flex-wrap gap-2">
          {TOOLS.filter((t) => t.slug !== current).map((t) => (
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
        </ul>
      </div>
    </nav>
  );
}

/** The pitch after the calculator: the numbers are one tab of a report. */
export function ReportPitch({ audience }: { audience: Tool["audience"] }) {
  return (
    <section aria-labelledby="pitch-title" className="border-t bg-card">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
            {audience === "agents" ? "For agents" : "Are you a real estate agent?"}
          </p>
          <h2
            id="pitch-title"
            className="mt-4 text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.1] font-semibold tracking-tight text-balance"
          >
            These calculators are one tab of an Areaview analysis.
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
            Type any Canadian address and the analysis starts every calculator
            from the list price, next to the neighbourhood research, a 1-to-5
            sell / rent / buy score, listing copy, a branded PDF and a map
            video.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
          <Button
            nativeButton={false}
            render={<Link href="/sign-up" />}
            className="group h-11 px-5"
          >
            Check your first address free
            <ArrowRightIcon
              data-icon="inline-end"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/" />}
            className="h-11 px-5"
          >
            See what&apos;s in an analysis
          </Button>
        </div>
      </div>
    </section>
  );
}

export function ToolPage({
  tool: t,
  children,
}: {
  tool: Tool;
  /** Extra sections after the calculator (e.g. links by province). */
  children?: React.ReactNode;
}) {
  const url = `${site.url}${toolPath(t)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": url,
        name: t.h1,
        url,
        description: t.metaDescription,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        inLanguage: "en-CA",
        isAccessibleForFree: true,
        areaServed: CANADA,
        offers: { "@type": "Offer", price: 0, priceCurrency: "CAD" },
        publisher: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Free calculators", item: `${site.url}/tools` },
          { "@type": "ListItem", position: 3, name: t.h1, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: t.faqs.map((faq) => ({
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
          <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
            <span className="h-px w-8 bg-primary" />
            Free calculator · No sign-up
          </p>
          <h1
            id="tool-title"
            className="mt-4 text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] font-semibold tracking-tighter text-balance"
          >
            {t.h1}
          </h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-foreground/70 text-pretty">
            {t.intro}
          </p>
        </section>

        <section aria-label="Calculator" className="bg-muted/50 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <StandaloneCalculators initialCalculator={t.calculator} preset={t.preset} fit />
          </div>
        </section>

        <section aria-labelledby="covers-title" className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <h2 id="covers-title" className="text-lg font-semibold">
            What the {t.name.toLowerCase()} calculator includes
          </h2>
          <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {t.covers.map((c) => (
              <li key={c} className="flex gap-2.5 text-sm leading-relaxed text-foreground/70">
                <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-foreground/50">
            Canadian rules checked {checkedOn}. Your figures stay in this
            browser.
          </p>
        </section>

        {children}
        <ReportPitch audience={t.audience} />
        <Faq items={t.faqs} title={`About the ${t.name.toLowerCase()} calculator.`} />
        <OtherTools current={t.slug} />
      </main>
    </>
  );
}
