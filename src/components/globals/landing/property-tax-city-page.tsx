import type { Metadata } from "next";
import { Building2Icon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { affordabilityCityPath, cityTax, cityTaxRate, taxReference } from "./affordability-cities";
import { money, rate } from "./ltt-places";
import { PlaceLinkGrid, PlacePageShell, WorkedTable, placeMetadata } from "./place-page-shell";
import {
  PROPERTY_TAX_CITIES,
  type PropertyTaxCity,
  propertyTaxCityPath,
  propertyTaxCopy,
  propertyTaxFaqs,
  propertyTaxNotes,
  regionPeers,
  TAX_EXAMPLE_VALUE,
  TAX_VALUES,
} from "./property-tax-cities";
import { ESTIMATE, toolBySlug } from "./tools";

const parent = toolBySlug("property-tax-calculator");

export function propertyTaxCityMetadata(c: PropertyTaxCity): Metadata {
  const { metaTitle, metaDescription } = propertyTaxCopy(c);
  return placeMetadata(propertyTaxCityPath(c), metaTitle, metaDescription);
}

export function PropertyTaxCityLinks({ current }: { current?: string }) {
  return (
    <PlaceLinkGrid
      id="tax-cities-title"
      title="Property tax in Canada's cities."
      parent={parent}
      showAll={!!current}
      items={PROPERTY_TAX_CITIES.filter((c) => c.slug !== current).map((c) => ({
        href: propertyTaxCityPath(c),
        name: c.name,
        detail: `${rate(cityTaxRate(c))} · ${money(TAX_EXAMPLE_VALUE * cityTaxRate(c))} a year`,
      }))}
    />
  );
}

export function PropertyTaxCityPage({ city: c }: { city: PropertyTaxCity }) {
  const copy = propertyTaxCopy(c);
  const r = cityTaxRate(c);
  const toronto = c.municipality === "Toronto";
  const montreal = c.municipality === "Montréal";
  const peers = regionPeers(c);
  const ref = taxReference(c);

  return (
    <PlacePageShell
      parent={parent}
      path={propertyTaxCityPath(c)}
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
      notesIcon={Building2Icon}
      notesEyebrow="How the bill is worked out"
      notesTitle={`Property tax in ${c.name}.`}
      notes={propertyTaxNotes(c)}
      related={[
        { href: affordabilityCityPath(c), label: `How much house you can afford in ${c.name}` },
        { href: "/tools/cost-of-owning-a-home-calculator", label: "The full monthly cost of owning a home" },
      ]}
      faqs={propertyTaxFaqs(c, ESTIMATE)}
      faqTitle={`Questions about property tax in ${c.name}.`}
      links={<PropertyTaxCityLinks current={c.slug} />}
      tables={
        <>
          <WorkedTable
            title={`Property tax in ${c.name} by assessed value`}
            note={
              <>
                {c.name}&apos;s {cityTax(c).year} total residential rate of{" "}
                {rate(r)}, against {ref.label} ({rate(ref.rate)}).
              </>
            }
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Assessed value</TableHead>
                  <TableHead className="text-right">Per year</TableHead>
                  <TableHead className="text-right">Per month</TableHead>
                  <TableHead className="text-right">At the median rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TAX_VALUES.map((value) => (
                  <TableRow key={value}>
                    <TableCell className="tabular-nums">{money(value)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {money(value * r)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money((value * r) / 12)}</TableCell>
                    <TableCell className="text-right tabular-nums text-foreground/55">
                      {money(value * ref.rate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </WorkedTable>

          {peers.length > 1 && (
            <WorkedTable
              title={`${c.name} next to the larger cities in ${c.region}`}
              note={<>Yearly tax on a home assessed at {money(TAX_EXAMPLE_VALUE)}, lowest rate first.</>}
            >
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>City</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Per year</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {peers.map((p) => (
                    <TableRow key={p.slug} className={p.slug === c.slug ? "font-medium" : undefined}>
                      <TableCell>{p.name}{p.slug === c.slug ? " (this city)" : ""}</TableCell>
                      <TableCell className="text-right tabular-nums">{rate(cityTaxRate(p))}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(TAX_EXAMPLE_VALUE * cityTaxRate(p))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </WorkedTable>
          )}
        </>
      }
    />
  );
}
