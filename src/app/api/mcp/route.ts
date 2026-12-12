// Areaview's MCP server: lets ChatGPT, Claude and other agents answer
// Canadian real estate money questions with Areaview's calculators, and
// hand the user a link to a full property report. Every tool is a pure
// calculation (no Google or AI calls, no account), so it is safe to expose
// publicly. Connect at https://areaview.co/api/mcp.
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { site } from "@/components/globals/homepage/content";
import { createRateLimiter } from "@/server/rate-limit";
import { maxAffordable, incomeToQualify } from "@/lib/finance/affordability";
import { DEFAULTS } from "@/lib/finance/defaults";
import { rentalAnalysis } from "@/lib/finance/investing";
import { RULES_CHECKED } from "@/lib/finance/ontario-rules";
import {
  ONTARIO_MEDIAN_TAX_RATE,
  propertyTaxRateFor,
} from "@/lib/finance/property-tax-rates";
import {
  PROVINCE_CODES,
  PROVINCE_NAMES,
  type Province,
  TYPICAL_PROPERTY_TAX,
  transferTax,
} from "@/lib/finance/provinces";

const province = z
  .enum(PROVINCE_CODES as unknown as [Province, ...Province[]])
  .describe("Two-letter province or territory code, e.g. ON, BC, QC");

const money = (n: number) =>
  `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-CA")}`;
const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** Property tax as a share of the price: Ontario city rates, else typical. */
const taxRate = (code: Province, city?: string) =>
  code === "ON"
    ? (propertyTaxRateFor(city)?.rate ?? ONTARIO_MEDIAN_TAX_RATE)
    : TYPICAL_PROPERTY_TAX[code];

const FOOTER = `\n\nEstimates from Areaview's calculators (Canadian rules checked ${RULES_CHECKED}). Not financial advice. For the full picture of a specific address (neighbourhood, schools, commute, a 1-to-5 sell / rent / buy score and every calculator), use the start_property_report tool or ${site.url}.`;

const text = (body: string) => ({
  content: [{ type: "text" as const, text: body + FOOTER }],
});

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "land_transfer_tax",
      {
        title: "Canadian land transfer tax",
        description:
          "Land transfer tax (or the provincial equivalent) on a home purchase anywhere in Canada, with first-time buyer relief and the municipal tax in Toronto and Montréal.",
        inputSchema: z.object({
          price: z.number().positive().describe("Purchase price in CAD"),
          province,
          firstTimeBuyer: z.boolean().default(false),
          inToronto: z.boolean().default(false).describe("Inside the City of Toronto (adds the municipal tax)"),
          inMontreal: z.boolean().default(false).describe("Inside the City of Montréal (higher welcome tax tiers)"),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ price, province: code, firstTimeBuyer, inToronto, inMontreal }) => {
        const r = transferTax({
          province: code,
          price,
          firstTimeBuyer,
          toronto: code === "ON" && inToronto,
          montreal: code === "QC" && inMontreal,
        });
        const lines = [
          `${r.label} on ${money(price)} in ${PROVINCE_NAMES[code]}${firstTimeBuyer ? " (first-time buyer)" : ""}: ${money(r.total)}${r.estimate ? " (estimate)" : ""}.`,
          r.provincial ? `Provincial: ${money(r.provincial)}${r.provincialRebate ? `, less ${money(r.provincialRebate)} first-time buyer relief` : ""}.` : "",
          r.municipal ? `Municipal: ${money(r.municipal)}${r.municipalRebate ? `, less ${money(r.municipalRebate)} first-time buyer relief` : ""}.` : "",
          r.note,
        ].filter(Boolean);
        return text(lines.join("\n"));
      },
    );

    server.registerTool(
      "mortgage_affordability",
      {
        title: "How much home a household can afford (Canada)",
        description:
          "The maximum purchase price a Canadian household qualifies for under the mortgage stress test (the higher of 5.25% or the contract rate + 2%) and the 39% GDS / 44% TDS limits.",
        inputSchema: z.object({
          annualIncome: z.number().positive().describe("Gross household income per year, CAD"),
          downPayment: z.number().min(0).describe("Down payment saved, CAD"),
          monthlyDebts: z.number().min(0).default(0).describe("Car loans, card and line-of-credit minimums, per month"),
          interestRatePercent: z.number().positive().max(25).default(DEFAULTS.rate * 100).describe("Contract mortgage rate, e.g. 4.5"),
          amortizationYears: z.number().int().min(5).max(30).default(DEFAULTS.amortization),
          province: province.default("ON"),
          city: z.string().optional().describe("City, for Ontario's municipal property tax rate"),
          condoFeesMonthly: z.number().min(0).default(0),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async (input) => {
        const r = maxAffordable({
          annualIncome: input.annualIncome,
          monthlyDebts: input.monthlyDebts,
          downPayment: input.downPayment,
          annualRate: input.interestRatePercent / 100,
          amortizationYears: input.amortizationYears,
          propertyTaxRate: taxRate(input.province, input.city),
          heatingMonthly: DEFAULTS.heating,
          condoFeesMonthly: input.condoFeesMonthly,
        });
        const limit = {
          "down-payment": "the down payment (minimum down payment rules)",
          gds: "housing costs (39% GDS limit)",
          tds: "total debt (44% TDS limit)",
          insurance: "mortgage insurance rules (not available at $1.5M or more with under 20% down)",
        } as const;
        return text(
          [
            `Maximum purchase price: about ${money(r.price)}.`,
            `Mortgage ${money(r.loan)}${r.insured ? " (insured, CMHC premium included)" : ""}; contract payment ${money(r.contractPayment)}/month.`,
            `Qualified at the stress-test rate of ${pct(r.qualifyingRate, 2)}: GDS ${pct(r.gds)}, TDS ${pct(r.tds)}.`,
            r.bindingLimit ? `What limits it: ${limit[r.bindingLimit]}.` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        );
      },
    );

    server.registerTool(
      "income_needed_to_buy",
      {
        title: "Household income needed for a price (buyer pool)",
        description:
          "The gross household income a buyer needs to qualify for a Canadian home at a given price (20% down, stress test, local property tax). Useful for judging how many buyers a list price reaches and how easy a home will be to sell.",
        inputSchema: z.object({
          price: z.number().positive().describe("List or purchase price, CAD"),
          province: province.default("ON"),
          city: z.string().optional().describe("City, for Ontario's municipal property tax rate"),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ price, province: code, city }) => {
        const income = incomeToQualify({
          price,
          annualRate: DEFAULTS.rate,
          amortizationYears: DEFAULTS.amortization,
          propertyTaxRate: taxRate(code, city),
          heatingMonthly: DEFAULTS.heating,
        });
        const rounded = Math.round(income / 1_000) * 1_000;
        const pool =
          rounded <= 120_000
            ? "Many two-income households earn this, so the buyer pool is wide."
            : rounded >= 320_000
              ? "Only a small share of households earn this, so the buyer pool is narrow."
              : "The higher the income needed, the smaller the pool of buyers.";
        return text(
          `A ${money(price)} home in ${city ? `${city}, ` : ""}${PROVINCE_NAMES[code]} needs about ${money(rounded)} gross household income to qualify, with 20% down at a ${pct(DEFAULTS.rate, 2)} contract rate (stress-tested), ${DEFAULTS.amortization}-year amortization and local property tax. ${pool}`,
        );
      },
    );

    server.registerTool(
      "rental_property_cash_flow",
      {
        title: "Rental property cash flow and cap rate (Canada)",
        description:
          "Monthly cash flow, cap rate and cash-on-cash return for a Canadian rental property, with vacancy, maintenance, management and Canadian mortgage rules.",
        inputSchema: z.object({
          price: z.number().positive(),
          downPayment: z.number().min(0),
          rentMonthly: z.number().min(0).describe("Rent per month, all units"),
          interestRatePercent: z.number().positive().max(25).default(DEFAULTS.rate * 100),
          amortizationYears: z.number().int().min(5).max(30).default(DEFAULTS.amortization),
          province: province.default("ON"),
          city: z.string().optional(),
          vacancyPercent: z.number().min(0).max(100).default(4),
          maintenancePercent: z.number().min(0).max(100).default(5).describe("Share of rent"),
          managementPercent: z.number().min(0).max(100).default(0).describe("Share of rent, 0 if self-managed"),
          insuranceMonthly: z.number().min(0).default(100),
          condoFeesMonthly: z.number().min(0).default(0),
          utilitiesMonthly: z.number().min(0).default(0),
          closingCosts: z.number().min(0).default(0).describe("Land transfer tax, legal and other one-time costs"),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async (i) => {
        const r = rentalAnalysis({
          price: i.price,
          downPayment: i.downPayment,
          rate: i.interestRatePercent / 100,
          amortizationYears: i.amortizationYears,
          rent: i.rentMonthly,
          otherIncome: 0,
          vacancy: i.vacancyPercent / 100,
          propertyTaxRate: taxRate(i.province, i.city),
          insuranceMonthly: i.insuranceMonthly,
          condoFeesMonthly: i.condoFeesMonthly,
          utilitiesMonthly: i.utilitiesMonthly,
          maintenance: i.maintenancePercent / 100,
          management: i.managementPercent / 100,
          closingCosts: i.closingCosts,
          setupCosts: 0,
          appreciation: 0.03,
          province: i.province,
        });
        return text(
          [
            `Monthly cash flow: ${money(r.cashFlowMonthly)} (${money(r.cashFlow)} a year).`,
            `Net operating income ${money(r.noi)} a year; mortgage ${money(r.mortgageMonthly)}/month.`,
            `Cap rate ${pct(r.capRate, 2)} · cash-on-cash ${pct(r.cashOnCash, 2)}.`,
            r.cashFlow < 0
              ? "It doesn't cash flow at these figures."
              : "Check it still cash flows with realistic vacancy and maintenance.",
          ].join("\n"),
        );
      },
    );

    server.registerTool(
      "start_property_report",
      {
        title: "Start an Areaview property analysis",
        description:
          "Get a link that starts an Areaview analysis for a Canadian address: amenities and transit timed on foot and by car, commute, schools, crime compared with the province, flood and noise, planned development, a 1-to-5 sell / rent / buy score, calculators and a PDF, with listing copy and a map video on Pro. The user signs in to run it; the first two analyses are free.",
        inputSchema: z.object({
          address: z.string().trim().min(3).max(500).describe("Full Canadian street address"),
        }),
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      async ({ address }) => {
        const url = `${site.url}/reports/new?${new URLSearchParams({ address, utm_source: "mcp" })}`;
        return {
          content: [
            {
              type: "text" as const,
              text: `Open this link to run an Areaview analysis for ${address}: ${url}\n\nThe user signs in (the first two analyses are free, no card needed), then the analysis builds in a few minutes. How the sell / rent / buy score works: ${site.url}/sell-rent-ease-score`,
            },
          ],
        };
      },
    );
  },
  {
    serverInfo: { name: "areaview", version: "1.0.0" },
  },
);

/**
 * Limits for this public, unauthenticated endpoint. Calls from ChatGPT and
 * Claude arrive from their servers, so many real users can share one IP:
 * the per-IP limit is generous, and a ceiling per server instance caps a
 * flood however it's spread. Counters are in memory per instance (see
 * server/rate-limit), which is enough for cheap, pure calculations.
 */
const perIp = createRateLimiter("mcp:ip", [
  { limit: 120, windowMs: 60_000 },
  { limit: 2_000, windowMs: 60 * 60_000 },
]);
const perInstance = createRateLimiter("mcp:all", [{ limit: 3_000, windowMs: 60_000 }]);

const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  req.headers.get("x-real-ip")?.trim() ||
  "unknown";

/** A JSON-RPC error with HTTP 429, so MCP clients can back off and retry. */
function tooMany(retryAfterMs: number) {
  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return Response.json(
    {
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32000,
        message: `Too many requests to Areaview's MCP server. Try again in ${seconds} s.`,
      },
    },
    { status: 429, headers: { "Retry-After": String(seconds) } },
  );
}

async function limited(req: Request) {
  const ip = perIp.check(clientIp(req));
  if (!ip.success) return tooMany(ip.retryAfterMs);
  const all = perInstance.check("all");
  if (!all.success) return tooMany(all.retryAfterMs);
  return handler(req);
}

export { limited as GET, limited as POST };
