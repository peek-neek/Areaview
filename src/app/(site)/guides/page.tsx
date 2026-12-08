import type { Metadata } from "next";
import { canadaAlternates, site } from "@/components/globals/homepage/content";
import { GuideCards } from "@/components/globals/guides/guide-page";
import { GUIDES, guidePath } from "@/components/globals/guides/guides";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";

const title = "Guides for Canadian Real Estate Agents and Buyers";
const description =
  "Plain answers on closing costs, land transfer tax and affordability in every province, plus how to write compliant listing copy and what to put in a neighbourhood analysis.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates("/guides"),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: "/guides" },
  twitter: { card: "summary_large_image", title, description },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${site.url}/guides`,
  name: title,
  description,
  inLanguage: "en-CA",
  hasPart: GUIDES.map((g) => ({ "@type": "Article", headline: g.h1, url: `${site.url}${guidePath(g)}` })),
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section className="mx-auto max-w-7xl px-5 pt-8 pb-16 sm:px-8 lg:pt-12">
          <h1 className="max-w-3xl text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.04] font-semibold tracking-tighter text-balance">
            Guides for Canadian agents and buyers
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-foreground/70 text-pretty">
            Closing costs, land transfer tax and affordability worked out for
            every province and city we cover, and the research and copy that
            win listings.
          </p>
          <div className="mt-10">
            <GuideCards />
          </div>
        </section>
        <FinalCta />
      </main>
    </>
  );
}
