import type { Metadata } from "next";
import { ArrowRightIcon } from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { Button } from "@/components/ui/button";
import { type Audience, audienceList } from "./audiences";
import { Chapter } from "./chapter";
import { Faq } from "./faq";
import { FinalCta } from "./final-cta";
import { JsonLd } from "./json-ld";

const EASE = [0.16, 1, 0.3, 1] as const;

const line = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

export const audiencePath = (a: Audience) => `/for/${a.slug}`;

export function audienceMetadata(a: Audience): Metadata {
  const url = audiencePath(a);
  return {
    title: { absolute: `${a.metaTitle} | ${site.name}` },
    description: a.metaDescription,
    alternates: canadaAlternates(url),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_CA",
      title: a.metaTitle,
      description: a.metaDescription,
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: a.metaTitle,
      description: a.metaDescription,
    },
  };
}

/** Links to the other use-case pages and the score explainer. */
export function RelatedPages({ current }: { current?: string }) {
  const links = [
    ...audienceList
      .filter((a) => a.slug !== current)
      .map((a) => ({ href: audiencePath(a), label: `For ${a.label.toLowerCase()}` })),
    ...(current === "score"
      ? []
      : [{ href: "/sell-rent-ease-score", label: "How the sell / rent / buy score works" }]),
    { href: "/tools", label: "Free calculators" },
  ];
  return (
    <nav aria-label="Related pages" className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
        <p className="shrink-0 text-xs font-medium tracking-[0.14em] text-foreground/50 uppercase">
          More for agents
        </p>
        <ul className="flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.href}>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={l.href} />}
                className="group h-9 px-3"
              >
                {l.label}
                <ArrowRightIcon
                  data-icon="inline-end"
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export function AudiencePage({ audience: a }: { audience: Audience }) {
  const url = `${site.url}${audiencePath(a)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: a.metaTitle,
        description: a.metaDescription,
        inLanguage: "en-CA",
        isPartOf: { "@type": "WebSite", name: site.name, url: site.url },
        about: { "@id": `${site.url}/#organization` },
        spatialCoverage: CANADA,
        audience: { "@type": "Audience", audienceType: a.label, geographicArea: CANADA },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: a.label, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: a.faqs.map((faq) => ({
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
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-10 lg:pb-24"
        >
          <div className="lg:col-span-6 lg:pr-4">
            <motion.p
              {...line(0)}
              className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase"
            >
              <span className="h-px w-8 bg-primary" />
              {a.eyebrow}
            </motion.p>
            <h1
              id="hero-title"
              className="mt-6 text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.98] font-semibold tracking-tighter text-balance"
            >
              <motion.span {...line(0.08)} className="block">
                {a.headline[0]}
              </motion.span>
              <motion.span {...line(0.16)} className="block text-primary">
                {a.headline[1]}
              </motion.span>
            </h1>
            <motion.p
              {...line(0.3)}
              className="mt-6 max-w-md text-lg leading-relaxed text-foreground/70 text-pretty"
            >
              {a.intro}
            </motion.p>
            <motion.div {...line(0.42)} className="relative z-20 mt-8">
              <AddressSearch />
            </motion.div>
            <motion.p {...line(0.52)} className="mt-5 text-sm text-foreground/50">
              Your first address is free · No card needed · From C$109.95 a month
            </motion.p>
          </div>
          <div className="lg:col-span-6">{a.heroVisual}</div>
        </section>

        <section aria-labelledby="questions-title" className="border-t py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <motion.h2
              id="questions-title"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.8, ease: EASE }}
              className="max-w-4xl text-[clamp(1.9rem,3.6vw,3.1rem)] leading-[1.08] font-semibold tracking-tight text-balance"
            >
              {a.questionsTitle}
            </motion.h2>
            <ol className="mt-14 grid gap-px bg-border sm:mt-16 lg:grid-cols-3">
              {a.questions.map((item, i) => (
                <motion.li
                  key={item.q}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
                  className="bg-background py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0"
                >
                  <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-4 text-xl leading-snug font-medium text-pretty">
                    {item.q}
                  </h3>
                  <p className="mt-3 leading-relaxed text-foreground/65 text-pretty">
                    {item.a}
                  </p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-label="Features" className="mx-auto max-w-7xl px-5 sm:px-8">
          {a.chapters.map((c, i) => (
            <Chapter
              key={c.id}
              id={c.id}
              number={String(i + 1).padStart(2, "0")}
              name={c.name}
              title={c.title}
              body={c.body}
              points={c.points}
              visual={c.visual}
              flip={i % 2 === 1}
            />
          ))}
        </section>

        <Faq items={a.faqs} title={`Questions ${a.label.toLowerCase()} ask us.`} />
        <RelatedPages current={a.slug} />
        <FinalCta />
      </main>
    </>
  );
}
