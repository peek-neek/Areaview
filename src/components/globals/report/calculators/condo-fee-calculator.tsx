"use client";

import { Building2Icon } from "lucide-react";
import { useState } from "react";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CONDO_FEE_COVERS,
  type CondoFeeCover,
  condoDocument,
  condoFeeCheck,
  FEE_BANDS,
  formatFeePerSqFt,
} from "@/lib/condo-fee";
import {
  BigResult,
  CalcLayout,
  MoneyField,
  Notice,
  NumberField,
  Panel,
  StatGrid,
  money,
} from "./calc-ui";
import type { AffordState, PurchaseState, SizeState } from "./calculators-tab";

/**
 * The condo fee check: the monthly fee per square foot against the usual
 * range, what it covers and what's paid on top. The fee is the same one
 * Affordability and Monthly cost use; the size, Price per sq ft's.
 */
export function CondoFeeCalculator({
  purchase,
  afford,
  setAfford,
  size,
  setSize,
  homeCovers,
}: {
  purchase: PurchaseState;
  afford: AffordState;
  setAfford: (patch: Partial<AffordState>) => void;
  size: SizeState;
  setSize: (patch: Partial<SizeState>) => void;
  /** What the fee covers, from the home's details. */
  homeCovers?: readonly CondoFeeCover[] | null;
}) {
  const [covers, setCovers] = useState<CondoFeeCover[]>(() => [...(homeCovers ?? [])]);
  const check = condoFeeCheck({
    fee: afford.condoFees,
    squareFeet: size.squareFeet,
    covers,
  });
  const band = check?.band;

  return (
    <CalcLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-4">
            <MoneyField
              label="Condo fee per month"
              value={afford.condoFees}
              onChange={(v) => setAfford({ condoFees: v })}
              hint="From the listing or the status certificate"
            />
            <NumberField
              label="Size"
              suffix="sq ft"
              max={100_000}
              value={size.squareFeet}
              onChange={(v) => setSize({ squareFeet: v })}
              hint="The unit's living area"
            />
          </div>
          <Field>
            <FieldLabel id="calc-fee-covers">What the fee covers</FieldLabel>
            <ToggleGroup
              multiple
              aria-labelledby="calc-fee-covers"
              value={covers}
              onValueChange={(v) => setCovers(v as CondoFeeCover[])}
              variant="outline"
              size="sm"
              spacing={1.5}
              className="w-full flex-wrap"
            >
              {CONDO_FEE_COVERS.map((c) => (
                <ToggleGroupItem key={c.id} value={c.id} className="bg-card px-2.5 text-xs">
                  {c.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldDescription>Listed on the MLS listing or in the condo&apos;s budget.</FieldDescription>
          </Field>
        </>
      }
      results={
        <>
          <BigResult
            label="Fee per square foot"
            value={check?.perSqFt != null ? formatFeePerSqFt(check.perSqFt) : "—"}
            caption={
              band ? (
                <>
                  <span className="font-medium" style={{ color: band.color }}>
                    {band.label}.
                  </span>{" "}
                  {band.note}
                </>
              ) : (
                "Enter the monthly fee and the size."
              )
            }
          />
          {check && (
            <StatGrid
              items={[
                { label: "Each month", value: money(check.fee) },
                { label: "Each year", value: money(check.annual) },
                {
                  label: "Usual range",
                  value: `${formatFeePerSqFt(FEE_BANDS[0].max)}–${formatFeePerSqFt(FEE_BANDS[1].max)}`,
                  hint: "A month, for a Canadian condo",
                },
              ]}
            />
          )}
          {check && covers.length > 0 && (
            <Panel title="What you'd pay" icon={Building2Icon}>
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-foreground/65">In the fee</dt>
                  <dd className="text-right">{check.included.join(", ")}</dd>
                </div>
                {check.notIncluded.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-foreground/65">On top</dt>
                    <dd className="text-right">{check.notIncluded.join(", ")}</dd>
                  </div>
                )}
              </dl>
            </Panel>
          )}
          {check?.utilitiesIncluded && (
            <Notice>
              Heat and hydro are in the fee, which owners elsewhere pay on top (often $100 or
              more a month), so a higher fee can still work out.
            </Notice>
          )}
          <Notice>
            Before firming up, ask for {condoDocument(purchase.province)}: it shows the reserve
            fund, any special assessments and whether fees are about to rise. The usual range is
            a rule of thumb: building age, amenities and what&apos;s included all move it.
          </Notice>
        </>
      }
    />
  );
}
