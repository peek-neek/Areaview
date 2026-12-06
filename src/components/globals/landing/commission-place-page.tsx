import type { Metadata } from "next";
import { BadgeDollarSignIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEFAULTS } from "@/lib/finance/defaults";
import { TYPICAL } from "@/lib/finance/ontario-rules";
import {
  COMMISSION_EXAMPLE_PRICES,
  COMMISSION_PLACES,
  commissionCopy,
  commissionFaqs,
  commissionNotes,
  commissionPlacePath,
  commissionTax,
  placeCommission,
} from "./commission-places";
import { type LttPlace, money, rate } from "./ltt-places";
import { PlaceLinkGrid, PlacePageShell, WorkedTable, placeMetadata } from "./place-page-shell";
import { checkedOn } from "./tool-page";
import { ESTIMATE, toolBySlug } from "./tools";

const parent = toolBySlug("real-estate-commission-calculator");

export function commissionPlaceMetadata(p: LttPlace): Metadata {
  const { metaTitle, metaDescription } = commissionCopy(p);
  return placeMetadata(commissionPlacePath(p), metaTitle, metaDescription);
}

export function CommissionPlaceLinks({ current }: { current?: string }) {
  return (
    <PlaceLinkGrid
      id="commission-places-title"
      title="Real estate commission in each province and territory."
      parent={parent}
      showAll={!!current}
      items={COMMISSION_PLACES.filter((p) => p.slug !== current).map((p) => {
        const t = commissionTax(p);
        return {
          href: commissionPlacePath(p),
          name: p.name,
          detail: `${t.label} ${rate(t.rate)} on commission`,
        };
      })}
    />
  );
}

export function CommissionPlacePage({ place: p }: { place: LttPlace }) {
  const copy = commissionCopy(p);
  const tax = commissionTax(p);
  const rows = COMMISSION_EXAMPLE_PRICES.map((price) => ({ price, ...placeCommission(p, price) }));

  return (
    <PlacePageShell
      parent={parent}
      path={commissionPlacePath(p)}
      placeName={p.name}
      h1={copy.h1}
      intro={copy.intro}
      description={copy.metaDescription}
      calculator={{ province: p.province }}
      notesIcon={BadgeDollarSignIcon}
      notesEyebrow="How it works"
      notesTitle={`Commission and ${tax.label} in ${p.name}.`}
      notes={commissionNotes(p)}
      related={[
        { href: `/tools/closing-costs-calculator/${p.slug}`, label: `What buyers pay to close in ${p.name}` },
        { href: `/tools/land-transfer-tax-calculator/${p.slug}`, label: `${p.name} ${p.taxName}` },
      ]}
      faqs={commissionFaqs(p, ESTIMATE)}
      faqTitle={`Questions about real estate commission in ${p.name}.`}
      links={<CommissionPlaceLinks current={p.slug} />}
      tables={
        <WorkedTable
          title={`Commission at ${rate(TYPICAL.commissionPerSide)} a side`}
          note={
            <>
              One side of the sale. Take-home is the agent&apos;s share at a{" "}
              {rate(DEFAULTS.agentSplit)} split with no fees, before income tax.
              Rules checked {checkedOn}.
            </>
          }
        >
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Sale price</TableHead>
                <TableHead className="text-right">Commission</TableHead>
                <TableHead className="text-right">{tax.label}</TableHead>
                <TableHead className="text-right">Client pays</TableHead>
                <TableHead className="text-right">Take-home</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.price}>
                  <TableCell className="tabular-nums">{money(r.price)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{money(r.gross)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.hst)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.grossWithHst)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </WorkedTable>
      }
    />
  );
}
