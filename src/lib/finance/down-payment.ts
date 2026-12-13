// Down payment planning: the minimum for a price, what each common down
// payment means for insurance and the monthly payment, and how long it
// takes to save for it. Built on the payment calculator's own rules.
import {
  type Frequency,
  minDownPayment,
  mortgageInsurance,
  payment,
  type RateType,
} from "./mortgage";
import { AMORTIZATION, DOWN_PAYMENT } from "./ontario-rules";
import type { Province } from "./provinces";

/** How the minimum is made up, for the caption under it. */
export function minimumBreakdown(price: number) {
  const d = DOWN_PAYMENT;
  const min = minDownPayment(price);
  if (price >= d.insuredMaxPrice) {
    return { min, kind: "uninsured" as const, first: 0, rest: 0 };
  }
  if (price <= d.firstTier) {
    return { min, kind: "flat" as const, first: min, rest: 0 };
  }
  return {
    min,
    kind: "tiered" as const,
    first: d.firstTier * d.firstRate,
    rest: (price - d.firstTier) * d.secondRate,
  };
}

/** Months of saving to reach `target`: 0 if there already, null if never. */
export function monthsToSave(target: number, saved: number, monthly: number) {
  const gap = target - saved;
  if (gap <= 0.5) return 0;
  if (monthly <= 0) return null;
  return Math.ceil(gap / monthly);
}

export type DownPaymentOption = {
  id: "min" | number;
  label: string;
  down: number;
  share: number;
  /** Insurance premium added to the mortgage (0 at 20% or more). */
  premium: number;
  /** Sales tax on the premium, paid at closing. */
  premiumTax: number;
  loan: number;
  /** Amortization used: insured mortgages cap at 25 years for most buyers. */
  amortization: number;
  monthly: number;
  monthsToSave: number | null;
};

/**
 * The minimum, 10%, 15% and 20% down (those at or above the minimum); from
 * $1.5M, where insurance isn't available, 20% to 35%.
 */
export function downPaymentOptions({
  price,
  rate,
  rateType = "fixed",
  amortization,
  firstTimeBuyer,
  newBuild,
  province,
  saved,
  monthlySaving,
}: {
  price: number;
  rate: number;
  rateType?: RateType;
  amortization: number;
  firstTimeBuyer: boolean;
  newBuild: boolean;
  province: Province;
  saved: number;
  monthlySaving: number;
}): DownPaymentOption[] {
  if (price <= 0) return [];
  const min = minDownPayment(price);
  const uninsured = price >= DOWN_PAYMENT.insuredMaxPrice;
  const shares = uninsured ? [0.2, 0.25, 0.3, 0.35] : [0.1, 0.15, 0.2];
  const rows: { id: "min" | number; down: number }[] = [
    ...(uninsured ? [] : [{ id: "min" as const, down: Math.ceil(min) }]),
    ...shares
      .map((s) => ({ id: s, down: Math.ceil(price * s) }))
      // A share at or under the minimum would repeat it.
      .filter((r) => r.down > Math.ceil(min) + 0.5 || uninsured),
  ];
  const frequency: Frequency = "monthly";
  return rows.map(({ id, down }) => {
    const insured = down < price * 0.2 - 0.5;
    // 30 years insured: first-time buyers and new builds only.
    const years =
      insured && !firstTimeBuyer && !newBuild
        ? Math.min(amortization, AMORTIZATION.insuredMax)
        : amortization;
    const ins = mortgageInsurance({ price, downPayment: down, amortizationYears: years, province });
    const premium = ins.available ? ins.premium : 0;
    const loan = Math.max(0, price - down) + premium;
    return {
      id,
      label: id === "min" ? "Minimum" : `${Math.round(id * 100)}%`,
      down,
      share: down / price,
      premium,
      premiumTax: ins.available ? ins.pst : 0,
      loan,
      amortization: years,
      monthly: payment({ principal: loan, annualRate: rate, years, frequency, rateType }),
      monthsToSave: monthsToSave(down, saved, monthlySaving),
    };
  });
}
