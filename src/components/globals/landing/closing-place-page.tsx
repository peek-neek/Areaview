import type { Metadata } from "next";
import { ReceiptTextIcon } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CLOSING_EXAMPLE,
  CLOSING_EXAMPLE_PRICES,
  CLOSING_PLACES,
  closingCopy,
  closingFaqs,
  closingNotes,
  closingPlacePath,
  placeClosing,
} from "./closing-places";
import { type LttPlace, lttPlacePath, money } from "./ltt-places";
import { PlaceLinkGrid, PlacePageShell, WorkedTable, placeMetadata } from "./place-page-shell";
import { checkedOn } from "./tool-page";
import { ESTIMATE, toolBySlug } from "./tools";

const parent = toolBySlug("closing-costs-calculator");

export function closingPlaceMetadata(p: LttPlace): Metadata {
  const { metaTitle, metaDescription } = closingCopy(p);
  return placeMetadata(closingPlacePath(p), metaTitle, metaDescription);
}

/** Links to every place's closing cost page (and back to the main one). */
export function ClosingPlaceLinks({ current }: { current?: string }) {
  return (
    <PlaceLinkGrid
      id="closing-places-title"
      title="Closing costs in each province and territory."
      parent={parent}
      showAll={!!current}
      items={CLOSING_PLACES.filter((p) => p.slug !== current).map((p) => ({
        href: closingPlacePath(p),
        name: p.name,
        detail: `About ${money(placeClosing(p, CLOSING_EXAMPLE).closingCosts)} on ${money(CLOSING_EXAMPLE)}`,
      }))}
    />
  );
}

export function ClosingPlacePage({ place: p }: { place: LttPlace }) {
  const copy = closingCopy(p);
  const ex = copy.example;
  const rows = CLOSING_EXAMPLE_PRICES.map((price) => {
    const full = placeClosing(p, price);
    const ftb = placeClosing(p, price, { firstTimeBuyer: true });
    return { price, closing: full.closingCosts, cash: full.cashToClose, ftb: ftb.closingCosts };
  });
  const showFtb = rows.some((r) => r.ftb < r.closing);

  return (
    <PlacePageShell
      parent={parent}
      path={closingPlacePath(p)}
      placeName={p.name}
      h1={copy.h1}
      intro={copy.intro}
      description={copy.metaDescription}
      calculator={{ province: p.province, city: p.city }}
      notesIcon={ReceiptTextIcon}
      notesEyebrow="What to budget"
      notesTitle={`Closing costs in ${p.name}.`}
      notes={closingNotes(p)}
      related={[
        { href: lttPlacePath(p), label: `${p.name} ${p.taxName}: rates and calculator` },
        ...(p.city
          ? []
          : [{ href: `/tools/real-estate-commission-calculator/${p.slug}`, label: `Real estate commission in ${p.name}` }]),
      ]}
      faqs={closingFaqs(p, ESTIMATE)}
      faqTitle={`Questions about closing costs in ${p.name}.`}
      links={<ClosingPlaceLinks current={p.slug} />}
      tables={
        <>
          <WorkedTable
            title={`Closing costs on a ${money(CLOSING_EXAMPLE)} home`}
            note={
              <>
                Typical starting figures for legal fees, title insurance,
                inspection and moving; the {p.taxName} is worked out with the
                calculator&apos;s rules{p.estimate ? " (estimate)" : ""}.
              </>
            }
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Cost</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ex.lines
                  .filter((l) => l.amount > 0)
                  .map((l) => (
                    <TableRow key={l.id}>
                      <TableCell>{l.label}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(l.amount)}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-semibold">Closing costs</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {money(ex.closingCosts)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Cash to close, with {money(ex.downPayment)} down</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {money(ex.cashToClose)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </WorkedTable>

          <WorkedTable
            title="Closing costs at common prices"
            note={<>Cash to close assumes 20% down. Rules checked {checkedOn}.</>}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Price</TableHead>
                  <TableHead className="text-right">Closing costs</TableHead>
                  {showFtb && <TableHead className="text-right">First-time buyer</TableHead>}
                  <TableHead className="text-right">Cash to close</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.price}>
                    <TableCell className="tabular-nums">{money(r.price)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{money(r.closing)}</TableCell>
                    {showFtb && <TableCell className="text-right tabular-nums">{money(r.ftb)}</TableCell>}
                    <TableCell className="text-right tabular-nums">{money(r.cash)}</TableCell>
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
