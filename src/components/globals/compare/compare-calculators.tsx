"use client";

import { CalculatorIcon, ArrowRightIcon, WalletIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { incomeToQualify } from "@/lib/finance/affordability";
import { buyerClosingCosts } from "@/lib/finance/closing";
import { ownershipCost } from "@/lib/finance/ownership";
import {
  defaultInputs,
  hasSavedInputs,
  mergeInputs,
  savedCalculatorsSchema,
} from "@/lib/finance/scenario";
import { startingRent } from "@/lib/finance/market-rent";
import { SECTION_KEYS } from "@/lib/report-sections";
import { formatPrice } from "@/components/globals/report/report-format";
import { getSection } from "@/components/globals/report/report-hooks";
import {
  bestOf,
  type CompareProperty,
  SideChip,
  type Side,
} from "./compare-shared";
import { type CompareRow, CompareTable } from "./compare-table";

/**
 * The numbers the Calculators tab starts from for one property: its list
 * price (else an example), town and province, with the agent's saved
 * changes laid over them.
 */
function scenario(p: CompareProperty) {
  const saved = getSection(
    p.report,
    SECTION_KEYS.calculators,
    savedCalculatorsSchema,
  );
  const inp = mergeInputs(
    defaultInputs({
      listPrice: p.data.listing?.listPrice ?? null,
      city: p.report.property?.city ?? null,
      province: p.report.property?.province ?? null,
      propertyType: p.data.listing?.propertyType ?? null,
      condoFee: p.data.listing?.condoFee,
      rent: startingRent({
        place: p.data.demographics?.place,
        city: p.report.property?.city,
        province: p.report.property?.province,
        bedrooms: p.data.listing?.bedrooms,
        propertyType: p.data.listing?.propertyType,
      }),
    }),
    saved,
  );
  const { purchase, afford, closing: cl, own } = inp;
  const owning = ownershipCost({
    price: purchase.price,
    downPayment: purchase.downPayment,
    rate: purchase.rate,
    rateType: purchase.rateType,
    amortizationYears: purchase.amortization,
    propertyTaxRate: afford.taxRate,
    insuranceMonthly: own.insurance,
    utilitiesMonthly: own.utilities,
    condoFeesMonthly: afford.condoFees,
    maintenanceRate: own.maintenanceRate,
    otherMonthly: own.other,
  });
  const closing = buyerClosingCosts({
    price: purchase.price,
    downPayment: purchase.downPayment,
    amortizationYears: purchase.amortization,
    province: purchase.province,
    toronto: purchase.toronto,
    montreal: purchase.montreal,
    firstTimeBuyer: purchase.firstTimeBuyer,
    singleFamily: purchase.singleFamily,
    nonResident: purchase.nonResident,
    condo: cl.condo,
    legalFees: cl.legalFees,
    titleInsurance: cl.titleInsurance,
    homeInspection: cl.homeInspection,
    appraisal: cl.appraisal,
    adjustments: cl.adjustments,
    moving: cl.moving,
    other: cl.other,
  });
  const income = incomeToQualify({
    price: purchase.price,
    annualRate: purchase.rate,
    amortizationYears: purchase.amortization,
    propertyTaxRate: afford.taxRate,
    heatingMonthly: afford.heating,
  });
  return {
    purchase,
    owning,
    closing,
    income,
    source:
      saved?.purchase?.price != null
        ? "Your figure"
        : p.data.listing?.listPrice
          ? "List price"
          : "Example price (no list price yet)",
    saved: hasSavedInputs(saved),
  };
}

const money = (v: number) => formatPrice(Math.round(v));

export function CompareCalculators({
  props,
  onOpen,
}: {
  props: readonly CompareProperty[];
  /** Opens one property's own Calculators tab. */
  onOpen: (side: Side) => void;
}) {
  const s = props.map(scenario);
  const row = (
    id: string,
    label: string,
    get: (x: ReturnType<typeof scenario>) => number | null,
    opts: {
      hint?: string;
      sub?: (x: ReturnType<typeof scenario>) => string;
      lowerWins?: boolean;
    } = {},
  ): CompareRow => {
    const values = s.map(get);
    return {
      id,
      label,
      hint: opts.hint,
      cells: values.map((v, i) =>
        v != null ? { value: money(v), sub: opts.sub?.(s[i]) } : null,
      ),
      winner: opts.lowerWins
        ? bestOf(props.map((p, i) => [p.side, values[i]] as const), {
            higher: false,
            tolerance: 1,
          })
        : null,
    };
  };
  const item = (x: ReturnType<typeof scenario>, id: string) =>
    x.owning.items.find((i) => i.id === id)?.amount ?? null;

  const buying: CompareRow[] = [
    row("price", "Purchase price", (x) => x.purchase.price, {
      sub: (x) => x.source,
      lowerWins: true,
    }),
    row("down", "Down payment", (x) => x.purchase.downPayment, {
      sub: (x) =>
        `${Math.round((x.purchase.downPayment / Math.max(1, x.purchase.price)) * 100)}% down`,
    }),
    row("loan", "Mortgage", (x) => x.owning.loan, {
      sub: (x) =>
        `${(x.purchase.rate * 100).toFixed(2)}% · ${x.purchase.amortization} years`,
      lowerWins: true,
    }),
    row("ltt", "Land transfer tax", (x) => x.closing.ltt.total, {
      sub: (x) => x.closing.ltt.label,
      lowerWins: true,
    }),
    row("closing", "Closing costs", (x) => x.closing.closingCosts, {
      hint: "Tax, legal, inspection, moving…",
      lowerWins: true,
    }),
    row("cash", "Cash to close", (x) => x.closing.cashToClose, {
      hint: "Down payment plus closing costs",
      lowerWins: true,
    }),
    row("income", "Income to qualify", (x) => x.income, {
      hint: "20% down, stress-tested rate",
      lowerWins: true,
    }),
  ];
  const monthly: CompareRow[] = [
    row("mortgage", "Mortgage payment", (x) => item(x, "mortgage"), {
      lowerWins: true,
    }),
    row("tax", "Property tax", (x) => item(x, "tax"), { lowerWins: true }),
    row("insurance", "Home insurance", (x) => item(x, "insurance")),
    row("utilities", "Utilities", (x) => item(x, "utilities")),
    row("condo", "Condo fees", (x) => item(x, "condo")),
    row("maintenance", "Maintenance reserve", (x) => item(x, "maintenance")),
    row("total", "Total per month", (x) => x.owning.monthly, {
      sub: (x) =>
        `${money(x.owning.trueCostMonthly)} without the equity you build`,
      lowerWins: true,
    }),
  ];

  return (
    <div className="space-y-4">
      <div
        className={
          props.length > 2
            ? "grid items-start gap-4"
            : "grid items-start gap-4 lg:grid-cols-2"
        }
      >
        <CompareTable
          title="Buying"
          icon={WalletIcon}
          props={props}
          rows={buying}
        />
        <CompareTable
          title="Owning, per month"
          icon={CalculatorIcon}
          props={props}
          rows={monthly}
          footer="Each property uses its own Calculators inputs: list price, rate and down payment, or the figures you saved there."
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-foreground/60">Change the numbers:</span>
        {props.map((p) => (
          <Button
            key={p.side}
            variant="outline"
            size="sm"
            onClick={() => onOpen(p.side)}
            className="max-w-full bg-card"
          >
            <SideChip side={p.side} className="size-4 text-[10px]" />
            <span className="truncate">{p.street}</span> calculators
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ))}
      </div>
    </div>
  );
}
