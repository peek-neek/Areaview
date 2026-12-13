import type { Metadata } from "next";
import { canadaAlternates, site } from "@/components/globals/homepage/content";
import { RelatedPages } from "@/components/globals/landing/audience-page";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { TOOLS, toolPath } from "@/components/globals/landing/tools";
import { ToolsDirectory } from "@/components/globals/landing/tools-directory";

const title = "Free Real Estate Calculators for Canada";
const description =
  "Free calculators built on Canadian rules: mortgage payments with the amortization schedule, CMHC insurance, affordability, land transfer tax, closing costs, property tax, refinancing and penalties, seller net sheet, commission and rental cash flow. No sign-up.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates("/tools"),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: "/tools" },
  twitter: { card: "summary_large_image", title, description },
};


const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: title,
  itemListElement: TOOLS.map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: t.h1,
    url: `${site.url}${toolPath(t)}`,
  })),
};

export default function ToolsPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section aria-labelledby="tools-title" className="mx-auto max-w-7xl px-5 pt-8 pb-8 sm:px-8 lg:pt-12">
          <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
            <span className="h-px w-8 bg-primary" />
            Free · No sign-up · Canadian rules
          </p>
          <h1
            id="tools-title"
            className="mt-5 max-w-3xl text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1] font-semibold tracking-tighter text-balance"
          >
            Free real estate calculators for Canada.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/70 text-pretty">
            The same calculators that come with every Areaview analysis, free to
            use on their own. Built on Canadian rules: semi-annual compounding,
            CMHC premiums, the stress test and every province&apos;s land transfer
            tax.
          </p>
        </section>

        <ToolsDirectory />

        <RelatedPages />
        <FinalCta />
      </main>
    </>
  );
}
