import type { Metadata } from "next";
import { CANADA, canadaAlternates, site } from "@/components/globals/homepage/content";
import { RelatedPages } from "@/components/globals/landing/audience-page";
import { FinalCta } from "@/components/globals/landing/final-cta";
import { JsonLd } from "@/components/globals/landing/json-ld";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const path = "/ai";
const title = "Use Areaview in ChatGPT, Claude and Other AI Agents";
const description =
  "Connect Areaview to ChatGPT, Claude or any MCP client to get Canadian land transfer tax, mortgage affordability, buyer-pool income and rental cash flow answers, and start a property analysis from a chat.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${site.name}` },
  description,
  alternates: canadaAlternates(path),
  openGraph: { type: "website", siteName: site.name, locale: "en_CA", title, description, url: path },
  twitter: { card: "summary_large_image", title, description },
};

const endpoint = `${site.url}/api/mcp`;

// Keep in step with src/app/api/mcp/route.ts.
const TOOLS = [
  ["land_transfer_tax", "Land transfer tax for any province, with first-time buyer relief and Toronto and Montréal municipal tax."],
  ["mortgage_affordability", "The most a household qualifies for under the stress test and the GDS / TDS limits."],
  ["income_needed_to_buy", "The household income a buyer needs at a price: how wide the buyer pool is."],
  ["rental_property_cash_flow", "Monthly cash flow, cap rate and cash-on-cash return for a rental."],
  ["new_home_prices", "New-home prices and housing starts for 36 Canadian cities, from Statistics Canada and CMHC."],
  ["mortgage_rates_today", "The Bank of Canada rate, prime and the banks' posted fixed rates, as of today."],
  ["school_catchment", "The assigned schools for a home where the board publishes boundaries, and each board's school finder."],
  ["start_property_report", "A link that starts a full Areaview analysis for a Canadian address."],
] as const;

const STEPS = [
  {
    name: "Claude (web and desktop)",
    steps: `Settings → Connectors → Add custom connector. Name it Areaview and paste ${endpoint}`,
  },
  {
    name: "ChatGPT",
    steps: `Settings → Apps & Connectors → Advanced → turn on developer mode, then Create. Paste ${endpoint} with no authentication.`,
  },
  {
    name: "Claude Code",
    steps: `Run: claude mcp add --transport http areaview ${endpoint}`,
  },
  {
    name: "Cursor, Windsurf and other MCP clients",
    steps: `Add a remote (Streamable HTTP) server with the URL ${endpoint}. For stdio-only clients: npx -y mcp-remote ${endpoint}`,
  },
];

const EXAMPLES = [
  "What's the land transfer tax on a $1M condo in Toronto for a first-time buyer?",
  "What income does a buyer need for a $1.35M house in Oakville?",
  "Would a $650K rental with $3,200 rent cash flow with 20% down?",
  "Start an Areaview analysis for 77 King St N, Waterloo.",
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: title,
  description,
  url: `${site.url}${path}`,
  inLanguage: "en-CA",
  about: { "@id": `${site.url}/#organization` },
  spatialCoverage: CANADA,
};

export default function AiPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <main id="top" className="overflow-x-clip">
        <section aria-labelledby="ai-title" className="mx-auto max-w-7xl px-5 pt-8 pb-14 sm:px-8 lg:pt-12">
          <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
            <span className="h-px w-8 bg-primary" />
            MCP server · Free · No account needed
          </p>
          <h1
            id="ai-title"
            className="mt-5 max-w-4xl text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1] font-semibold tracking-tighter text-balance"
          >
            Ask ChatGPT or Claude. Get Areaview&apos;s numbers.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/70 text-pretty">
            Connect Areaview to your AI assistant and it can answer Canadian
            real estate money questions with the same calculators as our
            analyses, then start a full analysis for any address.
          </p>
          <div className="mt-8 max-w-2xl border bg-card p-4">
            <p className="text-xs font-medium tracking-wide text-foreground/50 uppercase">
              Server URL
            </p>
            <p className="mt-1 font-mono text-sm break-all select-all">{endpoint}</p>
          </div>
        </section>

        <section aria-labelledby="connect-title" className="border-t py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <h2
              id="connect-title"
              className="text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.1] font-semibold tracking-tight text-balance lg:col-span-4"
            >
              Connect it in a minute.
            </h2>
            <ol className="divide-y border-y lg:col-span-8">
              {STEPS.map((s, i) => (
                <li key={s.name} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 py-5">
                  <span className="text-sm font-semibold text-primary tabular-nums">{i + 1}</span>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{s.name}</h3>
                    <p className="mt-1 leading-relaxed break-words text-foreground/70">{s.steps}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="tools-title" className="border-t bg-card py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                id="tools-title"
                className="text-[clamp(1.7rem,3vw,2.5rem)] leading-[1.1] font-semibold tracking-tight text-balance"
              >
                What your assistant can do.
              </h2>
              <p className="mt-4 leading-relaxed text-foreground/65">
                Every tool is a calculation on Canadian rules. Nothing is
                stored and no account is needed.
              </p>
            </div>
            <div className="min-w-0 lg:col-span-8">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tool</TableHead>
                    <TableHead>What it answers</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TOOLS.map(([name, what]) => (
                    <TableRow key={name}>
                      <TableCell className="align-top font-mono text-xs">{name}</TableCell>
                      <TableCell className="min-w-56 whitespace-normal text-foreground/70">{what}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-8 text-sm font-medium">Try asking</p>
              <ul className="mt-3 space-y-2">
                {EXAMPLES.map((e) => (
                  <li key={e} className="border-l-2 border-primary pl-3 leading-relaxed text-foreground/75">
                    “{e}”
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <RelatedPages />
        <FinalCta />
      </main>
    </>
  );
}
