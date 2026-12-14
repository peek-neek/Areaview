// /llms.txt: a plain-text map of the site for AI assistants and answer
// engines (the llmstxt.org convention). Keep it in step with the pages.
import { pricingPlans, site } from "@/components/globals/homepage/content";
import { formatCad } from "@/lib/billing";
import { GUIDES, guidePath } from "@/components/globals/guides/guides";
import { AUDIENCES } from "@/components/globals/landing/audiences";
import { AFFORDABILITY_CITIES, affordabilityCityPath } from "@/components/globals/landing/affordability-cities";
import { closingPlacePath } from "@/components/globals/landing/closing-places";
import { commissionPlacePath } from "@/components/globals/landing/commission-places";
import { LTT_PLACES, lttPlacePath, money } from "@/components/globals/landing/ltt-places";
import { RENT_CITIES, rentCityPath, twoBed } from "@/components/globals/landing/rent-cities";
import { CMHC_RENT_YEAR } from "@/lib/finance/cmhc-rents";
import { MARKET_AREAS } from "@/lib/housing-market";
import { BOARD_LOCATORS, boardOf, CATCHMENT_SOURCES } from "@/lib/school-catchments";
import { TOOLS, toolPath } from "@/components/globals/landing/tools";

// No request data, so with Cache Components this prerenders at build time.
export function GET() {
  const u = site.url;
  const body = `# Areaview

> Property analysis for Canadian real estate agents, for Canadian addresses only. Type any Canadian address and see how easy or hard it will be to sell, rent or buy there (a 1-to-5 sell / rent / buy score with the fact behind every factor), plus neighbourhood research, compliant listing copy, a showing playbook, 16 calculators on Canadian rules, a branded PDF, a map video and a view-only link to share with clients. Buyers can mark homes as toured, rate them 1 to 5 stars, and set their priorities (errands, transit, commute, schools, safety, quiet, growth, affordability) to see a personal fit score out of 100 for every home. For condos, the condo fee check shows the fee per square foot against the usual range and what the fee covers. Two analyses free. Starter (for buyers) adds unlimited analyses and AI chat, with ${pricingPlans[1].newAreasPer30Days} new neighbourhoods every 30 days; Pro (for sellers) adds the marketing kit, playbook, map video, share links and verified leads (visitors unlock the full analysis with a code sent by email or text, and can request a tour or add the open house to their calendar). Plans from ${formatCad(pricingPlans[1].monthly)} a month, plus tax.

## Main pages

- [Home](${u}/): what's in an analysis, pricing and FAQ
- [Coverage across Canada](${u}/coverage): what analyses include in each province and territory; Canadian addresses only
- [How the sell / rent / buy score works](${u}/sell-rent-ease-score): the eight factors, their weights, the cut-offs and what the score leaves out
${Object.values(AUDIENCES)
  .map((a) => `- [${a.metaTitle}](${u}/for/${a.slug}): ${a.metaDescription}`)
  .join("\n")}

## Guides

${GUIDES.map((g) => `- [${g.h1}](${u}${guidePath(g)}): ${g.metaDescription}`).join("\n")}

## Free calculators (no sign-up)

${TOOLS.map((t) => `- [${t.h1}](${u}${toolPath(t)}): ${t.metaDescription}`).join("\n")}

## Mortgage rates today

- [Bank of Canada rate today and mortgage rates in Canada](${u}/mortgage-rates): the policy rate, prime, the big banks' posted 1-, 3- and 5-year fixed rates and the 5-year bond yield, from the Bank of Canada, with history since 2019, what a rate change costs and the stress test. The calculators show this week's posted rate under every interest rate field.

## New home prices and housing starts

- [New home prices and housing starts in Canada, by city](${u}/new-home-prices): Statistics Canada's New Housing Price Index and CMHC housing starts, under construction and completions for 36 metro areas, monthly, with five years of history. Every analysis shows the same figures for the home's metro on its Neighbourhood tab.
${MARKET_AREAS.map((a) => `- [${a.name}](${u}/new-home-prices/${a.slug})`).join("\n")}

## School catchments

- [School catchments in Canada](${u}/school-catchments): how attendance boundaries work (separate public, Catholic, French-language and French Immersion boundaries, holding schools, overflow, out-of-area admission) and the official school finder for ${BOARD_LOCATORS.length} large boards. Every analysis shows the assigned schools where the board publishes its boundaries (${CATCHMENT_SOURCES.map((s) => boardOf(s).short).join(", ")}) and links to the board's school finder elsewhere.

## By province and city

${LTT_PLACES.map((p) => `- ${p.name}: [${p.taxName}](${u}${lttPlacePath(p)}), [closing costs](${u}${closingPlacePath(p)})${p.city ? "" : `, [real estate commission](${u}${commissionPlacePath(p)})`}`).join("\n")}

## How much house you can afford, by city (with each city's property tax rate)

${AFFORDABILITY_CITIES.map((c) => `- [${c.name}](${u}${affordabilityCityPath(c)})`).join("\n")}

## Average rent by metro area (CMHC, October ${CMHC_RENT_YEAR})

${RENT_CITIES.map((c) => `- [${c.name}](${u}${rentCityPath(c)}): 1 bedroom ${money(c.rents.one!)}, 2 bedrooms ${money(twoBed(c))} a month`).join("\n")}

## For AI agents

- [Use Areaview in ChatGPT, Claude and other agents](${u}/ai): MCP server at ${u}/api/mcp (Streamable HTTP, no authentication) with tools land_transfer_tax, mortgage_affordability, income_needed_to_buy, rental_property_cash_flow, mortgage_rates_today, new_home_prices, school_catchment and start_property_report

## Data sources

Google Maps Platform, Statistics Canada (2021 Census, crime severity, the national school list, new housing prices), CMHC, Bank of Canada, Transport Canada, Infrastructure Canada and municipal open data, plus provincial sources where they add detail (Ontario Builds, Alberta and BC major projects, EQAO, BC's Foundation Skills Assessment, the Toronto, Ottawa, Vancouver, Edmonton and Winnipeg police services' neighbourhood crime data, and flood mapping from Ontario's conservation authorities, the other provinces, Halifax and Yukon). Analyses are for reference only.
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
