import type { Metadata } from "next";
import { ArrowRightIcon, BookOpenIcon } from "lucide-react";
import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { Faq } from "@/components/globals/landing/faq";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checklist } from "./checklist";
import { GUIDES, type Guide, guidePath } from "./guides";

export function guideMetadata(g: Guide): Metadata {
  const path = guidePath(g);
  return {
    title: { absolute: `${g.metaTitle} | ${site.name}` },
    description: g.metaDescription,
    alternates: canadaAlternates(path),
    openGraph: {
      type: "article",
      siteName: site.name,
      locale: "en_CA",
      title: g.metaTitle,
      description: g.metaDescription,
      url: path,
      modifiedTime: g.updated,
    },
    twitter: { card: "summary_large_image", title: g.metaTitle, description: g.metaDescription },
  };
}

export const updatedLabel = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/** Markdown elements mapped to the site's type and shadcn components. */
const md: Components = {
  p: ({ children }) => <p className="mt-4 leading-relaxed text-foreground/75 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-5 text-foreground/75 marker:text-primary">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-2 pl-5 text-foreground/75 marker:text-primary">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className="font-medium text-primary underline-offset-4 hover:underline">
        {children}
      </Link>
    ) : (
      <a href={href} className="font-medium text-primary underline-offset-4 hover:underline">
        {children}
      </a>
    ),
  table: ({ children }) => (
    <div className="mt-5 overflow-x-auto rounded-md border">
      <Table>{children}</Table>
    </div>
  ),
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children, style }) => (
    <TableHead className={style?.textAlign === "right" ? "text-right" : undefined}>{children}</TableHead>
  ),
  td: ({ children, style }) => (
    <TableCell
      className={style?.textAlign === "right" ? "text-right tabular-nums" : "whitespace-normal"}
    >
      {children}
    </TableCell>
  ),
};

export function GuideCards({ current }: { current?: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {GUIDES.filter((g) => g.slug !== current).map((g) => (
        <li key={g.slug}>
          <Link
            href={guidePath(g)}
            className="flex h-full flex-col gap-2 rounded-lg border bg-card p-5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {g.checklist ? (
              <Badge variant="secondary" className="w-fit">
                Checklist
              </Badge>
            ) : null}
            <span className="font-semibold text-balance">{g.h1}</span>
            <span className="text-sm leading-relaxed text-foreground/60 text-pretty">{g.lede}</span>
            <span className="mt-auto pt-2 text-[13px] text-foreground/50">{g.readMinutes} min read</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GuidePage({ guide: g }: { guide: Guide }) {
  const url = `${site.url}${guidePath(g)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": url,
        headline: g.h1,
        description: g.metaDescription,
        url,
        inLanguage: "en-CA",
        image: `${site.url}/opengraph-image`,
        dateModified: g.updated,
        datePublished: g.updated,
        author: { "@id": `${site.url}/#organization` },
        publisher: { "@id": `${site.url}/#organization` },
        spatialCoverage: CANADA,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: site.url },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${site.url}/guides` },
          { "@type": "ListItem", position: 3, name: g.label, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: g.faqs.map((faq) => ({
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
        <article className="mx-auto max-w-7xl px-5 pt-6 pb-16 sm:px-8 lg:pt-10">
          <nav aria-label="Breadcrumb" className="text-[13px] text-foreground/55">
            <Link href="/guides" className="hover:text-foreground">
              Guides
            </Link>
            {" / "}
            <span className="text-foreground/80">{g.label}</span>
          </nav>
          <header className="max-w-3xl">
            <h1 className="mt-4 text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.04] font-semibold tracking-tighter text-balance">
              {g.h1}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-foreground/75 text-pretty">{g.lede}</p>
            <p className="mt-4 text-[13px] text-foreground/50">
              Updated {updatedLabel(g.updated)} · {g.readMinutes} min read
            </p>
          </header>

          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            <aside className="lg:col-span-3 print:hidden">
              <nav aria-label="On this page" className="lg:sticky lg:top-24">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <BookOpenIcon aria-hidden className="size-4 text-primary" />
                  On this page
                </p>
                <ul className="mt-3 space-y-2 border-l pl-4 text-sm">
                  {g.checklist ? (
                    <li>
                      <a href="#checklist" className="text-foreground/65 hover:text-foreground">
                        {g.checklist.heading}
                      </a>
                    </li>
                  ) : null}
                  {g.sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="text-foreground/65 hover:text-foreground">
                        {s.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
            <div className="min-w-0 lg:col-span-9 lg:max-w-3xl">
              {g.checklist ? (
                <section id="checklist" aria-labelledby="checklist-h" className="scroll-mt-24 pt-2 pb-10">
                  <h2 id="checklist-h" className="text-2xl font-semibold tracking-tight text-balance">
                    {g.checklist.heading}
                  </h2>
                  <p className="mt-3 leading-relaxed text-foreground/75 print:hidden">{g.checklist.intro}</p>
                  <div className="mt-5">
                    <Checklist slug={g.slug} checklist={g.checklist} />
                  </div>
                </section>
              ) : null}
              {g.sections.map((s) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24 pt-2 pb-8">
                  <h2 id={`${s.id}-h`} className="text-2xl font-semibold tracking-tight text-balance">
                    {s.heading}
                  </h2>
                  <div className="mt-4">
                    <Markdown remarkPlugins={[remarkGfm]} components={md}>
                      {s.body}
                    </Markdown>
                  </div>
                </section>
              ))}
              <div className="mt-2 flex flex-wrap gap-2 border-t pt-8 print:hidden">
                {g.related.map((r) => (
                  <Button
                    key={r.href}
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={r.href} />}
                    className="group h-9 px-3"
                  >
                    {r.label}
                    <ArrowRightIcon
                      data-icon="inline-end"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </article>

        <div className="print:hidden">
          <Faq items={g.faqs} title={`Questions about ${g.label.toLowerCase()}.`} />
        </div>

        <section aria-labelledby="more-guides" className="border-t print:hidden">
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
            <h2 id="more-guides" className="text-xl font-semibold tracking-tight">
              More guides
            </h2>
            <div className="mt-6">
              <GuideCards current={g.slug} />
            </div>
          </div>
        </section>
        <div className="print:hidden">
          <FinalCta />
        </div>
      </main>
    </>
  );
}
