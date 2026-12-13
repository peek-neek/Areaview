"use client";

import { ArrowRightIcon, WalletIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { monthlyEstimate } from "@/lib/finance/estimate";
import { defaultInputs, mergeInputs, type SavedCalculators } from "@/lib/finance/scenario";
import type { ListingData } from "@/lib/report-sections";
import { useTabVisible } from "./report-access";
import type { ReportData } from "./report-format";

const money = (n: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
const pct = (r: number, digits = 2) =>
  `${(r * 100).toLocaleString("en-CA", { maximumFractionDigits: digits })}%`;

function Row({ label, hint, value, strong }: { label: string; hint?: string; value: number; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={strong ? "font-medium" : "text-foreground/70"}>
        {label}
        {hint && <span className="ml-1 text-xs text-foreground/45">{hint}</span>}
      </dt>
      <dd className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{money(value)}</dd>
    </div>
  );
}

/**
 * "≈ $4,512/mo" beside the list price: what the home costs each month, from
 * the calculators' figures (the agent's saved ones, else the defaults: the
 * city's property tax rate, 20% down…). Opens a breakdown with the income a
 * lender would want, and a way into the Calculators tab. Nothing without a
 * list price.
 */
export function PaymentEstimate({
  report,
  listing,
  saved,
  onOpenCalculators,
}: {
  report: ReportData;
  listing: ListingData | null;
  /** The agent's saved calculator figures; null on a shared link. */
  saved: SavedCalculators | null;
  onOpenCalculators?: () => void;
}) {
  const tabVisible = useTabVisible();
  const listPrice = listing?.listPrice ?? null;
  if (listPrice == null) return null;
  const inputs = mergeInputs(
    defaultInputs({
      listPrice,
      city: report.property?.city ?? null,
      province: report.property?.province ?? null,
      propertyType: listing?.propertyType ?? null,
      condoFee: listing?.condoFee,
    }),
    saved,
  );
  const e = monthlyEstimate(inputs);
  if (!e) return null;
  const canOpen = onOpenCalculators && tabVisible("calculators");
  const priceDiffers = Math.abs(e.price - listPrice) >= 1;

  return (
    <li className="flex shrink-0 items-center">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="xs"
              className="-mx-1 h-auto gap-1.5 px-1 py-0 text-sm font-normal text-foreground/60 tabular-nums underline decoration-foreground/25 decoration-dotted underline-offset-4 hover:text-foreground max-sm:text-[13px]"
              aria-label={`About ${money(e.total)} a month. Show the breakdown`}
            />
          }
        >
          <WalletIcon aria-hidden data-icon="inline-start" className="size-3.5 text-foreground" />≈{" "}
          {money(e.total)}/mo
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 gap-3 p-3.5">
          <PopoverHeader>
            <PopoverTitle>About {money(e.total)} a month</PopoverTitle>
            <PopoverDescription>
              {priceDiffers ? `At ${money(e.price)}, with` : "With"} {money(e.down)} down (
              {pct(e.down / e.price, 1)}), {pct(e.rate)} {inputs.purchase.rateType} over{" "}
              {e.amortization} years.
            </PopoverDescription>
          </PopoverHeader>
          <dl className="space-y-1.5 text-sm">
            <Row
              label="Mortgage payment"
              hint={e.insurance > 0 ? "with insurance" : undefined}
              value={e.mortgage}
            />
            <Row label="Property tax" hint={`${pct(inputs.afford.taxRate)} a year`} value={e.propertyTax} />
            {e.condoFees > 0 && <Row label="Condo fees" value={e.condoFees} />}
            <Row label="Heating" value={e.heating} />
            <Separator className="my-2" />
            <Row label="Each month" value={e.total} strong />
          </dl>
          <p className="bg-muted/60 px-3 py-2 text-xs leading-relaxed text-foreground/70">
            A lender would want a household income of about{" "}
            <span className="font-semibold text-foreground tabular-nums">{money(e.incomeNeeded)}</span> a
            year to qualify, under the stress test.
          </p>
          {canOpen ? (
            <Button variant="outline" size="sm" className="group self-start" onClick={onOpenCalculators}>
              Change the figures
              <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5" />
            </Button>
          ) : null}
          <p className="text-[11px] leading-snug text-foreground/45">
            An estimate. Home insurance, utilities and upkeep come on top.
          </p>
        </PopoverContent>
      </Popover>
    </li>
  );
}
