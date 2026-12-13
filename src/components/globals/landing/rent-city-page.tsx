import type { Metadata } from "next";
import { KeyRoundIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CMHC_RENT_YEAR } from "@/lib/finance/cmhc-rents";
import { money } from "./ltt-places";
import { PlaceLinkGrid, PlacePageShell, WorkedTable, placeMetadata } from "./place-page-shell";
import {
  incomeToRent,
  provincePeers,
  RENT_CITIES,
  RENT_ROWS,
  type RentCity,
  rentCityPath,
  rentCopy,
  rentFaqs,
  rentNotes,
  twoBed,
} from "./rent-cities";
import { ESTIMATE, toolBySlug } from "./tools";

const parent = toolBySlug("rental-property-calculator");

export function rentCityMetadata(c: RentCity): Metadata {
  const { metaTitle, metaDescription } = rentCopy(c);
  return placeMetadata(rentCityPath(c), metaTitle, metaDescription);
}

export function RentCityLinks({ current }: { current?: string }) {
  return (
    <PlaceLinkGrid
      id="rent-cities-title"
      title="Average rent in Canada's metro areas."
      parent={parent}
      showAll={!!current}
      items={RENT_CITIES.filter((c) => c.slug !== current).map((c) => ({
        href: rentCityPath(c),
        name: c.name,
        detail: `2 bedrooms · ${money(twoBed(c))}/mo`,
      }))}
    />
  );
}

export function RentCityPage({ city: c }: { city: RentCity }) {
  const copy = rentCopy(c);
  const peers = provincePeers(c);
  const rent = twoBed(c);

  return (
    <PlacePageShell
      parent={parent}
      path={rentCityPath(c)}
      placeName={c.name}
      areaType="City"
      h1={copy.h1}
      intro={copy.intro}
      description={copy.metaDescription}
      calculator={{
        province: c.province,
        city: c.slug === "toronto" ? "toronto" : c.slug === "montreal" ? "montreal" : undefined,
      }}
      preset={{ rental: { rent }, rvb: { rentMonthly: rent } }}
      notesIcon={KeyRoundIcon}
      notesEyebrow="What the figures mean"
      notesTitle={`Renting in ${c.name}.`}
      notes={rentNotes(c)}
      related={[
        { href: "/tools/rent-vs-buy-calculator", label: `Rent or buy in ${c.name}?` },
        { href: "/tools/mortgage-affordability-calculator", label: "How much house you can afford" },
      ]}
      faqs={rentFaqs(c, ESTIMATE)}
      faqTitle={`Questions about rent in ${c.name}.`}
      links={<RentCityLinks current={c.slug} />}
      tables={
        <>
          <WorkedTable
            title={`Average rent in ${c.name} by size`}
            note={
              <>
                CMHC Rental Market Survey, October {CMHC_RENT_YEAR}: purpose-built
                rental buildings. Income is what keeps rent to 30% of gross pay.
              </>
            }
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Size</TableHead>
                  <TableHead className="text-right">Per month</TableHead>
                  <TableHead className="text-right">Per year</TableHead>
                  <TableHead className="text-right">Income needed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {RENT_ROWS.map((row) => {
                  const value = c.rents[row.id];
                  return (
                    <TableRow key={row.id}>
                      <TableCell>{row.label}</TableCell>
                      {value == null ? (
                        <TableCell colSpan={3} className="text-right text-foreground/55">
                          Not published (too few units surveyed)
                        </TableCell>
                      ) : (
                        <>
                          <TableCell className="text-right font-medium tabular-nums">
                            {money(value)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{money(value * 12)}</TableCell>
                          <TableCell className="text-right tabular-nums text-foreground/70">
                            {money(incomeToRent(value))}
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </WorkedTable>

          {peers.length > 1 && (
            <WorkedTable
              title={`${c.name} next to ${c.provinceName}'s other metro areas`}
              note={<>Average 2-bedroom rent, most expensive first.</>}
            >
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Metro area</TableHead>
                    <TableHead className="text-right">1 bedroom</TableHead>
                    <TableHead className="text-right">2 bedrooms</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {peers.map((p) => (
                    <TableRow key={p.slug} className={p.slug === c.slug ? "font-medium" : undefined}>
                      <TableCell>
                        {p.name}
                        {p.slug === c.slug ? " (this area)" : ""}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{money(p.rents.one!)}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(twoBed(p))}</TableCell>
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
