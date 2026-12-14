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
  cityTax,
  cityTaxRate,
} from "./affordability-cities";
import { LTT_PLACES, money, rate } from "./ltt-places";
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
      title="How much house you can afford in Canada's cities."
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
  const montreal = c.municipality === "Montréal";
  // The city's own transfer tax page (Toronto, Montréal), else its province's.
  const place =
    LTT_PLACES.find((p) => p.province === c.province && p.city === (toronto ? "toronto" : montreal ? "montreal" : undefined)) ??
    LTT_PLACES.find((p) => p.province === c.province && !p.city)!;

  return (
    <PlacePageShell
      parent={parent}
      path={affordabilityCityPath(c)}
      placeName={c.name}
      areaType="City"
      h1={copy.h1}
      intro={copy.intro}
      description={copy.metaDescription}
      calculator={{
        province: c.province,
        city: toronto ? "toronto" : montreal ? "montreal" : undefined,
        municipality: c.municipality,
      }}
      notesIcon={WalletCardsIcon}
      notesEyebrow="What lenders count"
      notesTitle={`Qualifying for a mortgage in ${c.name}.`}
      notes={affordabilityNotes(c)}
      related={[
        { href: `/tools/closing-costs-calculator/${place.slug}`, label: `Cash needed to close in ${place.name}` },
        { href: `/tools/land-transfer-tax-calculator/${place.slug}`, label: `${place.name} ${place.taxName}` },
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
                other debts. {c.name}&apos;s {cityTax(c).year} rate; rules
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
