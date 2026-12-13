"use client";

import { CheckIcon, ListChecksIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  downPaymentOptions,
  minimumBreakdown,
  monthsToSave,
} from "@/lib/finance/down-payment";
import { DOWN_PAYMENT } from "@/lib/finance/ontario-rules";
import {
  BigResult,
  CalcLayout,
  ListPriceHint,
  MoneyField,
  Notice,
  Panel,
  PercentField,
  pct,
  SelectField,
  StatGrid,
  SwitchField,
  money,
} from "./calc-ui";
import { RateHint } from "./rate-hint";
import type { DownState, PurchaseState } from "./calculators-tab";

/** Lenders expect closing costs saved on top: about 1.5% of the price. */
const CLOSING_SHARE = 0.015;

/** "Ready now", "8 months", "2 years 3 months"; "—" when never. */
function readyIn(months: number | null) {
  if (months === null) return "—";
  if (months === 0) return "Ready now";
  const y = Math.floor(months / 12);
  const m = months % 12;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (y === 0) return part(m, "month");
  return m === 0 ? part(y, "year") : `${part(y, "year")} ${part(m, "month")}`;
}

/**
 * The minimum down payment for a price, what each common down payment
 * means for insurance and the monthly payment, and how long each takes to
 * save. Shares the purchase price, rate and down payment with the payment
 * calculator: "Use" sets the down payment there too.
 */
export function DownPaymentCalculator({
  purchase,
  setPurchase,
  state,
  set,
  listPrice,
  onUseListPrice,
}: {
  purchase: PurchaseState;
  setPurchase: (patch: Partial<PurchaseState>) => void;
  state: DownState;
  set: (patch: Partial<DownState>) => void;
  listPrice: number | null;
  onUseListPrice: () => void;
}) {
  const { price } = purchase;
  const min = minimumBreakdown(price);
  const options = downPaymentOptions({
    price,
    rate: purchase.rate,
    rateType: purchase.rateType,
    amortization: purchase.amortization,
    firstTimeBuyer: purchase.firstTimeBuyer,
    newBuild: purchase.newBuild,
    province: purchase.province,
    saved: state.saved,
    monthlySaving: state.monthlySaving,
  });
  const toMinimum = monthsToSave(min.min, state.saved, state.monthlySaving);
  const twenty = Math.ceil(price * 0.2);
  const closing = price * CLOSING_SHARE;

  return (
    <CalcLayout
      inputs={
        <>
          <MoneyField
            label="Purchase price"
            value={price}
            onChange={(v) => setPurchase({ price: v })}
            hint={<ListPriceHint value={price} listPrice={listPrice} onUse={onUseListPrice} />}
          />
          <div className="grid grid-cols-2 gap-4">
            <MoneyField
              label="Saved so far"
              value={state.saved}
              onChange={(v) => set({ saved: v })}
            />
            <MoneyField
              label="Saving each month"
              value={state.monthlySaving}
              onChange={(v) => set({ monthlySaving: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <PercentField
              label="Interest rate"
              value={purchase.rate}
              onChange={(v) => setPurchase({ rate: v })}
              hint={<RateHint termYears={purchase.termYears} rateType={purchase.rateType} />}
            />
            <SelectField
              label="Amortization"
              value={purchase.amortization}
              onChange={(v) => setPurchase({ amortization: v })}
              options={[10, 15, 20, 25, 30].map((a) => ({ value: a, label: `${a} years` }))}
            />
          </div>
          <SwitchField
            label="First-time buyer"
            description="30 years on an insured mortgage, and the FHSA and Home Buyers' Plan."
            checked={purchase.firstTimeBuyer}
            onChange={(v) => setPurchase({ firstTimeBuyer: v })}
          />
        </>
      }
      results={
        <>
          <BigResult
            label="Minimum down payment"
            value={money(min.min)}
            caption={
              min.kind === "uninsured"
                ? `20% of the price: homes of ${money(DOWN_PAYMENT.insuredMaxPrice)} or more can't have an insured mortgage.`
                : min.kind === "flat"
                  ? "5% of the price. With less than 20% down, the mortgage needs default insurance."
                  : `5% of the first ${money(DOWN_PAYMENT.firstTier)} (${money(min.first)}) plus 10% of the remaining ${money(price - DOWN_PAYMENT.firstTier)} (${money(min.rest)}).`
            }
          />
          {toMinimum === 0 ? (
            <Notice>
              Your savings cover the minimum. Keep about {money(closing)} (1.5% of
              the price) for closing costs too: lenders check for it.
            </Notice>
          ) : (
            <Notice tone="warn">
              You need {money(min.min - state.saved)} more for the minimum
              {toMinimum === null
                ? ". Add a monthly saving to see when you'll get there."
                : `: about ${readyIn(toMinimum).toLowerCase()} at ${money(state.monthlySaving)} a month.`}
            </Notice>
          )}
          <StatGrid
            items={[
              { label: "Saved so far", value: money(state.saved), hint: price > 0 ? `${pct(state.saved / price, 1)} of the price` : undefined },
              { label: "Minimum ready in", value: readyIn(toMinimum) },
              {
                label: "20% ready in",
                value: readyIn(monthsToSave(twenty, state.saved, state.monthlySaving)),
                hint: `${money(twenty)}: no insurance`,
              },
            ]}
          />
          <Panel title="Your down payment options" icon={ListChecksIcon}>
            <div className="-mx-1 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Down payment</TableHead>
                    <TableHead className="text-right max-sm:hidden">Insurance</TableHead>
                    <TableHead className="text-right">
                      Monthly<span className="max-sm:hidden"> payment</span>
                    </TableHead>
                    <TableHead className="text-right max-sm:hidden">Ready in</TableHead>
                    <TableHead className="w-0">
                      <span className="sr-only">Use</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {options.map((o) => {
                    const current = Math.abs(purchase.downPayment - o.down) < 1;
                    return (
                      <TableRow key={o.label} className={cn(current && "bg-muted/60")}>
                        <TableCell className="max-sm:whitespace-normal">
                          <span className="font-medium tabular-nums">{money(o.down)}</span>
                          <span className="ml-1.5 text-xs text-foreground/55 tabular-nums">
                            {o.id === "min" ? `minimum, ${pct(o.share, 1)}` : o.label}
                          </span>
                          {/* Phones: insurance and time to save under the amount. */}
                          <span className="mt-0.5 block text-xs text-foreground/55 tabular-nums sm:hidden">
                            {o.premium > 0 ? `${money(o.premium)} insurance` : "No insurance"}
                            {o.monthsToSave === 0
                              ? " · ready now"
                              : o.monthsToSave != null
                                ? ` · in ${readyIn(o.monthsToSave)}`
                                : ""}
                          </span>
                        </TableCell>
                        <TableCell className="text-right tabular-nums max-sm:hidden">
                          {o.premium > 0 ? money(o.premium) : <span className="text-foreground/55">None</span>}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {money(o.monthly)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums max-sm:hidden">
                          {readyIn(o.monthsToSave)}
                        </TableCell>
                        <TableCell className="text-right">
                          {current ? (
                            <span className="inline-flex h-7 items-center gap-1 px-2 text-xs text-foreground/60">
                              <CheckIcon aria-hidden className="size-3.5" />
                              Using
                            </span>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 bg-card px-2.5 text-xs"
                              onClick={() => setPurchase({ downPayment: o.down })}
                              aria-label={`Use ${money(o.down)} down in the other calculators`}
                            >
                              Use
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <p className="mt-3 text-xs text-foreground/55">
              Monthly payments over {purchase.amortization} years
              {options.some((o) => o.premium > 0 && o.amortization < purchase.amortization)
                ? " (25 for insured mortgages, unless you're a first-time buyer or buying a new build)"
                : ""}
              , with any insurance added to the mortgage. &ldquo;Use&rdquo; sets
              the down payment in the payment, closing costs and other
              calculators.
            </p>
          </Panel>
          {purchase.firstTimeBuyer ? (
            <Notice>
              First-time buyers can each put up to $40,000 saved in a First Home
              Savings Account (FHSA), and withdraw up to $60,000 from their RRSPs
              under the Home Buyers&apos; Plan, towards the down payment.
            </Notice>
          ) : null}
        </>
      }
    />
  );
}
