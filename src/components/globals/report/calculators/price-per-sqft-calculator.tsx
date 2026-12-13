"use client";

import { PlusIcon, RulerIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { compareBySize, SQFT_PER_M2 } from "@/lib/finance/size";
import {
  BigResult,
  CalcLayout,
  ListPriceHint,
  MoneyField,
  Notice,
  NumberField,
  Panel,
  StatGrid,
  money,
  pct,
} from "./calc-ui";
import type { PurchaseState, SizeState } from "./calculators-tab";

const MAX_COMPS = 5;
const perFt = (v: number) => `${money(v)}/sq ft`;

/**
 * Price per square foot (and square metre) for the home, and next to
 * comparable homes the agent enters: their average rate, where this home
 * sits against it, and what this home's size is worth at that rate.
 * Shares the purchase price with the other calculators.
 */
export function PricePerSqFtCalculator({
  purchase,
  setPurchase,
  state,
  set,
  listPrice,
  onUseListPrice,
  homeSquareFeet,
}: {
  purchase: PurchaseState;
  setPurchase: (patch: Partial<PurchaseState>) => void;
  state: SizeState;
  set: (patch: Partial<SizeState>) => void;
  listPrice: number | null;
  onUseListPrice: () => void;
  /** The size in the home's details, when given. */
  homeSquareFeet?: number | null;
}) {
  const r = compareBySize({
    price: purchase.price,
    squareFeet: state.squareFeet,
    comps: state.comps,
  });
  const setComp = (i: number, patch: Partial<SizeState["comps"][number]>) =>
    set({ comps: state.comps.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <CalcLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-4">
            <MoneyField
              label="Price"
              value={purchase.price}
              onChange={(v) => setPurchase({ price: v })}
              hint={
                <ListPriceHint value={purchase.price} listPrice={listPrice} onUse={onUseListPrice} />
              }
            />
            <NumberField
              label="Size"
              suffix="sq ft"
              max={100_000}
              value={state.squareFeet}
              onChange={(v) => set({ squareFeet: v })}
              hint={
                homeSquareFeet != null && homeSquareFeet !== state.squareFeet ? (
                  <>
                    Home details say {homeSquareFeet.toLocaleString("en-CA")} sq ft.{" "}
                    <Button
                      variant="link"
                      onClick={() => set({ squareFeet: homeSquareFeet })}
                      className="h-auto p-0 text-xs font-medium"
                    >
                      Use it
                    </Button>
                  </>
                ) : (
                  "Finished living area"
                )
              }
            />
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium">Homes to compare</p>
              <p className="text-xs text-foreground/55">
                Recent sales or listings nearby, ideally the same type and age.
              </p>
            </div>
            {state.comps.map((c, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] items-end gap-2">
                <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr]">
                  <Field>
                    <FieldLabel htmlFor={`comp-${i}`}>Home {i + 1}</FieldLabel>
                    <Input
                      id={`comp-${i}`}
                      value={c.label}
                      maxLength={60}
                      onChange={(e) => setComp(i, { label: e.target.value })}
                      placeholder="e.g. 12 Oak St"
                      className="h-10 bg-card"
                    />
                  </Field>
                  <MoneyField
                    label="Price"
                    value={c.price}
                    onChange={(v) => setComp(i, { price: v })}
                  />
                  <NumberField
                    label="Size"
                    suffix="sq ft"
                    max={100_000}
                    value={c.squareFeet}
                    onChange={(v) => setComp(i, { squareFeet: v })}
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove home ${i + 1}`}
                  onClick={() => set({ comps: state.comps.filter((_, j) => j !== i) })}
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            {state.comps.length < MAX_COMPS && (
              <Button
                variant="outline"
                size="sm"
                className="bg-card"
                onClick={() =>
                  set({
                    comps: [...state.comps, { label: "", price: 0, squareFeet: 0 }],
                  })
                }
              >
                <PlusIcon data-icon="inline-start" />
                Add a home to compare
              </Button>
            )}
          </div>
        </>
      }
      results={
        <>
          <BigResult
            label="Price per square foot"
            value={r.perSqFt != null ? perFt(r.perSqFt) : "—"}
            caption={
              r.perSqFt != null
                ? `${money(r.perSqFt * SQFT_PER_M2)} per square metre, for ${state.squareFeet.toLocaleString("en-CA")} sq ft (${Math.round(state.squareFeet / SQFT_PER_M2).toLocaleString("en-CA")} m²).`
                : "Enter the price and the size."
            }
          />
          {r.average != null && r.perSqFt != null ? (
            <>
              <StatGrid
                items={[
                  {
                    label: "Comparables' average",
                    value: perFt(r.average),
                    hint: `${r.counted} home${r.counted === 1 ? "" : "s"}, from ${perFt(r.low!)} to ${perFt(r.high!)}`,
                  },
                  {
                    label: "This home",
                    value:
                      Math.abs(r.vsAverage!) < 0.005
                        ? "At the average"
                        : `${pct(Math.abs(r.vsAverage!), 1)} ${r.vsAverage! > 0 ? "above" : "below"}`,
                    hint: "Per square foot, against the average",
                  },
                  {
                    label: "At the average rate",
                    value: money(r.valueAtAverage!),
                    hint: `${state.squareFeet.toLocaleString("en-CA")} sq ft × ${perFt(r.average)}`,
                  },
                ]}
              />
              <Panel title="Side by side" icon={RulerIcon}>
                <div className="-mx-1 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Home</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Size</TableHead>
                        <TableHead className="text-right">Per sq ft</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="bg-muted/60 font-medium">
                        <TableCell>This home</TableCell>
                        <TableCell className="text-right tabular-nums">{money(purchase.price)}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {state.squareFeet.toLocaleString("en-CA")}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{perFt(r.perSqFt)}</TableCell>
                      </TableRow>
                      {r.rows.map((row, i) => (
                        <TableRow key={i}>
                          <TableCell>{row.label || `Home ${i + 1}`}</TableCell>
                          <TableCell className="text-right tabular-nums">{money(row.price)}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.squareFeet.toLocaleString("en-CA")}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {row.perSqFt != null ? perFt(row.perSqFt) : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Panel>
              <Notice>
                Price per square foot compares like with like. Lot size,
                parking, condition, floor and finishes move value too, so treat
                the average as a starting point, not an appraisal.
              </Notice>
            </>
          ) : (
            <Notice>
              Add two or three nearby homes with their price and size to see
              this home&apos;s price per square foot against theirs, and what
              its size is worth at their average.
            </Notice>
          )}
        </>
      }
    />
  );
}
