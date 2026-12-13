import type { Metadata } from "next";
import { WalletCardsIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEFAULTS } from "@/lib/finance/defaults";
import { PROPERTY_TAX_RATES_YEAR } from "@/lib/finance/property-tax-rates";
import {
  AFFORD_DOWN,
  AFFORD_INCOMES,
  AFFORD_PRICES,
  AFFORDABILITY_CITIES,
  type AffordabilityCity,
  affordabilityCityPath,
  affordabilityCopy,
  affordabilityFaqs,
  affordabilityNotes,
  cityIncomeNeeded,
  cityMaxPrice,
  cityTaxRate,
} from "./affordability-cities";
import { money, rate } from "./ltt-places";
import { PlaceLinkGrid, PlacePageShell, WorkedTable, placeMetadata } from "./place-page-shell";
import { checkedOn } from "./tool-page";
import { ESTIMATE, toolBySlug } from "./tools";

const parent = toolBySlug("mortgage-affordability-calculator");

export function affordabilityCityMetadata(c: AffordabilityCity): Metadata {
  const { metaTitle, metaDescription } = affordabilityCopy(c);
  return placeMetadata(affordabilityCityPath(c), metaTitle, metaDescription);
}

export function AffordabilityCityLinks({ current }: { current?: string }) {
  return (
    <PlaceLinkGrid
      id="afford-cities-title"
      title="How much house you can afford in Ontario's cities."
      parent={parent}
      showAll={!!current}
      items={AFFORDABILITY_CITIES.filter((c) => c.slug !== current).map((c) => ({
        href: affordabilityCityPath(c),
        name: c.name,
        detail: `Property tax ${rate(cityTaxRate(c))}`,
      }))}
    />
  );
}

export function AffordabilityCityPage({ city: c }: { city: AffordabilityCity }) {
  const copy = affordabilityCopy(c);
  const toronto = c.municipality === "Toronto";
  const slugFor = toronto ? "toronto" : "ontario";

  return (
    <PlacePageShell
      parent={parent}
      path={affordabilityCityPath(c)}
      placeName={c.name}
      areaType="City"
      h1={copy.h1}
      intro={copy.intro}
      description={copy.metaDescription}
      calculator={{ province: "ON", city: toronto ? "toronto" : undefined, municipality: c.municipality }}
      notesIcon={WalletCardsIcon}
      notesEyebrow="What lenders count"
      notesTitle={`Qualifying for a mortgage in ${c.name}.`}
      notes={affordabilityNotes(c)}
      related={[
        { href: `/tools/closing-costs-calculator/${slugFor}`, label: `Cash needed to close in ${toronto ? "Toronto" : "Ontario"}` },
        { href: `/tools/land-transfer-tax-calculator/${slugFor}`, label: `${toronto ? "Toronto" : "Ontario"} land transfer tax` },
        { href: `/tools/property-tax-calculator/${c.slug}`, label: `Property tax in ${c.name}` },
      ]}
      faqs={affordabilityFaqs(c, ESTIMATE)}
      faqTitle={`Questions about affording a home in ${c.name}.`}
      links={<AffordabilityCityLinks current={c.slug} />}
      tables={
        <>
          <WorkedTable
            title={`Income needed to buy in ${c.name}`}
            note={
              <>
                20% down, {rate(DEFAULTS.rate)} over {DEFAULTS.amortization} years
                stress-tested, {money(DEFAULTS.heating)} a month heating, no other
                debts, housing costs at the 39% limit.
              </>
            }
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Price</TableHead>
                  <TableHead className="text-right">Property tax / yr</TableHead>
                  <TableHead className="text-right">Income needed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {AFFORD_PRICES.map((price) => (
                  <TableRow key={price}>
                    <TableCell className="tabular-nums">{money(price)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(price * cityTaxRate(c))}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {money(cityIncomeNeeded(c, price))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </WorkedTable>

          <WorkedTable
            title="What a household income buys"
            note={
              <>
                {money(AFFORD_DOWN)} down and {money(DEFAULTS.monthlyDebts)} a month of
                other debts. {c.name}&apos;s {PROPERTY_TAX_RATES_YEAR} rate; rules
                checked {checkedOn}.
              </>
            }
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Household income</TableHead>
                  <TableHead className="text-right">Most you can pay</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {AFFORD_INCOMES.map((income) => (
                  <TableRow key={income}>
                    <TableCell className="tabular-nums">{money(income)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {money(cityMaxPrice(c, income).price)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </WorkedTable>
        </>
      }
    />
  );
}
