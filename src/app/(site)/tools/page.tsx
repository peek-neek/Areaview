import type { Metadata } from "next";
import { ArrowRightIcon, CalculatorIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";
import { canadaAlternates, site } from "@/components/globals/homepage/content";
import { toolsNav } from "@/components/globals/homepage/nav";
import { RelatedPages } from "@/components/globals/landing/audience-page";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import { TOOLS, toolPath } from "@/components/globals/landing/tools";

const title = "Free Real Estate Calculators for Canada";
const description =
  "Free calculators built on Canadian rules: seller net sheet, commission, land transfer tax for every province, mortgage affordability with the stress test, closing costs, rental cash flow and rent vs buy. No sign-up.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates("/tools"),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: "/tools" },
  twitter: { card: "summary_large_image", title, description },
};

const GROUPS = [
  { label: "For agents", audience: "agents" as const },
  { label: "For buyers, sellers and investors", audience: "everyone" as const },
];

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
        <section aria-labelledby="tools-title" className="mx-auto max-w-7xl px-5 pt-8 pb-12 sm:px-8 lg:pt-12">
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

        {GROUPS.map((g) => (
          <section key={g.audience} aria-label={g.label} className="border-t">
            <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
              <h2 className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                {g.label}
              </h2>
              {/* Borders on the cards, not a gap-filled background, so a
                  short last row leaves no grey blocks. */}
              <ul
                className={cn(
                  "mt-6 grid border-t border-l sm:grid-cols-2",
                  TOOLS.filter((t) => t.audience === g.audience).length > 2 && "lg:grid-cols-3",
                )}
              >
                {TOOLS.filter((t) => t.audience === g.audience).map((t) => {
                  const Icon =
                    toolsNav.items.find((i) => i.href === toolPath(t))?.icon ??
                    CalculatorIcon;
                  return (
                    <li
                      key={t.slug}
                      className="group relative flex flex-col border-r border-b bg-background p-6 transition-colors hover:bg-card"
                    >
                      <span className="grid size-11 place-items-center border bg-card text-primary">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <h3 className="mt-5 text-lg font-semibold">
                        <Link href={toolPath(t)} className="after:absolute after:inset-0">
                          {t.h1}
                        </Link>
                      </h3>
                      <p className="mt-2 flex-1 leading-relaxed text-foreground/65 text-pretty">
                        {t.intro}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                        Open the calculator
                        <ArrowRightIcon
                          aria-hidden
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))}

        <RelatedPages />
        <FinalCta />
      </main>
    </>
  );
}
