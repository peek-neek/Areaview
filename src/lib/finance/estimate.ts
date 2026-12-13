// The monthly cost of a home at a glance: the payment, property tax, condo
// fees and heating from the calculators' own figures (saved ones when the
// agent has changed them), and the household income a lender would want.
import { qualifyingRate } from "./affordability";
import { minDownPayment, mortgageInsurance, payment } from "./mortgage";
import { AMORTIZATION, QUALIFYING } from "./ontario-rules";
import type { CalculatorInputs } from "./scenario";

export type MonthlyEstimate = {
  price: number;
  down: number;
  /** Mortgage amount, insurance included. */
  loan: number;
  insurance: number;
  rate: number;
  amortization: number;
  mortgage: number;
  propertyTax: number;
  condoFees: number;
  heating: number;
  /** Mortgage + property tax + condo fees + heating. */
  total: number;
  /** Gross household income for these housing costs at the 39% GDS limit. */
  incomeNeeded: number;
};

export function monthlyEstimate({ purchase, afford }: Pick<CalculatorInputs, "purchase" | "afford">): MonthlyEstimate | null {
  const { price, rate, rateType, province, firstTimeBuyer, newBuild } = purchase;
  if (price <= 0) return null;
  // Never below the legal minimum, even if a saved figure is.
  const down = Math.max(purchase.downPayment, Math.ceil(minDownPayment(price)));
  const insured = down < price * 0.2 - 0.5;
  const amortization =
    insured && !firstTimeBuyer && !newBuild
      ? Math.min(purchase.amortization, AMORTIZATION.insuredMax)
      : purchase.amortization;
  const ins = mortgageInsurance({ price, downPayment: down, amortizationYears: amortization, province });
  const insurance = ins.available ? ins.premium : 0;
  const loan = Math.max(0, price - down) + insurance;
  const mortgage = payment({ principal: loan, annualRate: rate, years: amortization, frequency: "monthly", rateType });
  const propertyTax = (price * afford.taxRate) / 12;
  const { condoFees, heating } = afford;
  // Lenders qualify at the stress-test rate, with half the condo fees.
  const stressed = payment({
    principal: loan,
    annualRate: qualifyingRate(rate),
    years: amortization,
    frequency: "monthly",
    rateType,
  });
  const housing = stressed + propertyTax + heating + condoFees * QUALIFYING.condoFeeShare;
  return {
    price,
    down,
    loan,
    insurance,
    rate,
    amortization,
    mortgage,
    propertyTax,
    condoFees,
    heating,
    total: mortgage + propertyTax + condoFees + heating,
    incomeNeeded: (housing / QUALIFYING.maxGds) * 12,
  };
}
