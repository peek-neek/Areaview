import type { Metadata } from "next";
import { faqs, pricingPlans, site } from "@/components/globals/homepage/content";
import { Footer } from "@/components/globals/homepage/footer";
import { Header } from "@/components/globals/homepage/header";
import { Compliance } from "@/components/globals/landing/compliance";
import { Faq } from "@/components/globals/landing/faq";
import { Features } from "@/components/globals/landing/features";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { Hero } from "@/components/globals/landing/hero";
import { Homework } from "@/components/globals/landing/homework";
import { HowItWorks } from "@/components/globals/landing/how-it-works";
import { Pricing } from "@/components/globals/landing/pricing";
import { Sources } from "@/components/globals/landing/sources";

const title =
  "Property Reports and Listing Copy for Canadian Real Estate Agents";
const description =
  "Type any Canadian address and get the neighbourhood research, compliant listing copy, showing playbook, calculators and a polished PDF in minutes. Amenities timed on foot and by car, nearby schools, commute, safety facts and a sell / rent ease score.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: { canonical: "/" },
  // Images come from src/app/opengraph-image.tsx.
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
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
      audience: { "@type": "Audience", audienceType: "Real estate agents" },
      areaServed: { "@type": "Country", name: "Canada" },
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
      <Header />
      {/* overflow-x-clip: the fanned PDF pages never cause sideways scroll. */}
      <main id="top" className="overflow-x-clip">
        <Hero />
        <Sources />
        <Homework />
        <Features />
        <HowItWorks />
        <Compliance />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
