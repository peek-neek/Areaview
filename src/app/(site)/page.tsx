import type { Metadata } from "next";
import { CANADA, canadaAlternates, faqs, pricingPlans, site } from "@/components/globals/homepage/content";
import { Compliance } from "@/components/globals/landing/compliance";
import { Faq } from "@/components/globals/landing/faq";
import { Features } from "@/components/globals/landing/features";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { FreeTools } from "@/components/globals/landing/free-tools";
import { Hero } from "@/components/globals/landing/hero";
import { Homework } from "@/components/globals/landing/homework";
import { HowItWorks } from "@/components/globals/landing/how-it-works";
import { Pricing } from "@/components/globals/landing/pricing";
import { Questions } from "@/components/globals/landing/questions";
import { Sources } from "@/components/globals/landing/sources";

// Google shows roughly the first 60 characters of the title and 155 of the
// description, so the search terms come first; social cards lead with the
// hook instead.
const title = "Neighbourhood Analysis for Canadian Realtors";
const description =
  "Type any Canadian address for a neighbourhood analysis in minutes: sell / rent score, schools, commute, safety, compliant MLS copy, calculators and a PDF.";
const socialTitle = "Is this property worth your time? Neighbourhood analysis for Canadian realtors";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates("/"),
  // Images come from src/app/opengraph-image.tsx.
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title: socialTitle, description, url: "/" },
  twitter: { card: "summary_large_image", title: socialTitle, description },
};

const orgId = `${site.url}/#organization`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": orgId,
      name: site.name,
      url: site.url,
      // Raster, at least 112px: what Google accepts for a logo.
      logo: `${site.url}/icon/512`,
      // Canadian business, Canadian data: region only, no street address.
      areaServed: CANADA,
      address: { "@type": "PostalAddress", addressRegion: "ON", addressCountry: "CA" },
    },
    {
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      inLanguage: "en-CA",
      publisher: { "@id": orgId },
    },
    {
      "@type": "SoftwareApplication",
      name: site.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description,
      url: site.url,
      image: `${site.url}/opengraph-image`,
      publisher: { "@id": orgId },
      audience: {
        "@type": "Audience",
        audienceType: "Realtors and real estate agents",
      },
      areaServed: CANADA,
      offers: pricingPlans.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        description: plan.for,
        price: plan.monthly,
        priceCurrency: "CAD",
        ...(plan.monthly > 0 && {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: plan.monthly,
            priceCurrency: "CAD",
            unitCode: "MON",
          },
        }),
      })),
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

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* overflow-x-clip: the fanned PDF pages never cause sideways scroll. */}
      <main id="top" className="overflow-x-clip">
        <Hero />
        <Sources />
        <Questions />
        <Homework />
        <Features />
        <FreeTools />
        <HowItWorks />
        <Compliance />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
    </>
  );
}
