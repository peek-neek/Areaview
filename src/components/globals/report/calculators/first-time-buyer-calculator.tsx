"use client";

import { GiftIcon, PiggyBankIcon } from "lucide-react";
import { useState } from "react";
import {
  buyerPrograms,
  FHSA_LIMIT,
  HBP_LIMIT,
  HOME_BUYERS_CREDIT,
  ONTARIO_HST_RELIEF,
} from "@/lib/finance/first-time-buyer";
import { PROVINCE_CODES, PROVINCE_NAMES } from "@/lib/finance/provinces";
import {
  BigResult,
  Breakdown,
  CalcLayout,
  ListPriceHint,
  MoneyField,
  Notice,
  Panel,
  Segmented,
  SelectField,
  StatGrid,
  SwitchField,
  money,
} from "./calc-ui";
import type { PurchaseState } from "./calculators-tab";

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * Everything a buyer gets back, in one sum: first-time buyer land transfer
 * tax relief, the GST/HST back on a new home and the home buyers' tax
 * credit; plus what the FHSA and Home Buyers' Plan put toward the down
 * payment.
 */
export function FirstTimeBuyerCalculator({
  state,
  set,
  listPrice,
  onUseListPrice,
}: {
  state: PurchaseState;
  set: (patch: Partial<PurchaseState>) => void;
  listPrice: number | null;
  onUseListPrice: () => void;
}) {
  // Not saved with the other figures: only this calculator asks it.
  const [buyers, setBuyers] = useState<"1" | "2">("1");
  const province = state.province;
  const ontario = province === "ON";
  const r = buyerPrograms({
    price: state.price,
    province,
    toronto: state.toronto,
    montreal: state.montreal,
    firstTimeBuyer: state.firstTimeBuyer,
    newBuild: state.newBuild,
    buyers: buyers === "2" ? 2 : 1,
  });
  const salesTax = r.federalSalesTax + r.provincialSalesTax;
  const downPayment = r.fhsa + r.hbp;
  const taxName = ontario || r.otherHst ? "HST" : "GST";
  const creditLabel = `Home buyers' tax credit (${HOME_BUYERS_CREDIT.year})`;

  return (
    <CalcLayout
      inputs={
        <>
          <MoneyField
            label="Purchase price"
            value={state.price}
            onChange={(v) => set({ price: v })}
            hint={
              <ListPriceHint
                value={state.price}
                listPrice={listPrice}
                onUse={onUseListPrice}
              />
            }
          />
          <SelectField
            label="Province or territory"
            value={province}
            onChange={(v) => set({ province: v })}
            options={PROVINCE_CODES.map((code) => ({
              value: code,
              label: PROVINCE_NAMES[code],
            }))}
          />
          {ontario && (
            <SwitchField
              label="In the City of Toronto"
              description="Toronto adds its own first-time buyer rebate."
              checked={state.toronto}
              onChange={(v) => set({ toronto: v })}
            />
          )}
          {province === "QC" && (
            <SwitchField
              label="In the City of Montréal"
              description="Montréal charges higher welcome tax rates."
              checked={state.montreal}
              onChange={(v) => set({ montreal: v })}
            />
          )}
          <SwitchField
            label="First-time buyer"
            description="Didn't live in a home you or your partner owned this year or the past four."
            checked={state.firstTimeBuyer}
            onChange={(v) => set({ firstTimeBuyer: v })}
          />
          <SwitchField
            label="Newly built home"
            description="Bought from a builder, to live in. New homes pay GST or HST; resales don't."
            checked={state.newBuild}
            onChange={(v) => set({ newBuild: v })}
          />
          {state.firstTimeBuyer && (
            <Segmented
              label="Buying"
              value={buyers}
              onChange={setBuyers}
              options={[
                { value: "1", label: "On my own" },
                { value: "2", label: "With a partner" },
              ]}
            />
          )}
        </>
      }
      results={
        <>
          <BigResult
            label="You could get back"
            value={money(r.total)}
            tone={r.total > 0 ? "good" : "default"}
            caption={
              r.total > 0 ? (
                <>
                  In tax relief, rebates and credits on a{" "}
                  {money(state.price)} {state.newBuild ? "new" : "resale"} home
                  in {PROVINCE_NAMES[province]}
                  {r.ontarioApproximate ? " (approximate)" : ""}.
                  {downPayment > 0
                    ? ` Plus up to ${money(downPayment)} from an FHSA and your RRSP toward the down payment.`
                    : ""}
                </>
              ) : (
                <>
                  Most programs are for first-time buyers or new homes. Turn
                  on First-time buyer or Newly built home to see them.
                </>
              )
            }
          />
          <StatGrid
            items={[
              {
                label: "Land transfer tax",
                value: money(r.landTransferRelief),
                hint: !state.firstTimeBuyer
                  ? "First-time buyers only"
                  : r.landTransferRelief
                    ? "First-time buyer relief"
                    : "No relief in this province",
              },
              {
                label: `${taxName} on a new home`,
                value: money(salesTax),
                hint: state.newBuild ? "Rebates" : "Resale homes pay none",
              },
              {
                label: "Tax credit",
                value: money(r.taxCredit),
                hint: state.firstTimeBuyer ? "Off your income tax" : "First-time buyers only",
              },
            ]}
          />
          <Panel title="What you get back" icon={GiftIcon}>
            <Breakdown
              rows={[
                {
                  label: "Land transfer tax relief",
                  value: money(r.landTransferRelief),
                  muted: !r.landTransferRelief,
                },
                {
                  label: ontario
                    ? "Federal part of the HST (5%)"
                    : `GST, or the federal part of the HST (5%)`,
                  value: money(r.federalSalesTax),
                  muted: !r.federalSalesTax,
                },
                ...(ontario
                  ? [
                      {
                        // Under the temporary relief Ontario also pays back
                        // whatever of the 5% the federal rebates leave.
                        label:
                          r.ontarioTemporary &&
                          r.federalSalesTax < Math.round(0.05 * state.price)
                            ? "Ontario HST relief (8%, plus the rest of the 5%)"
                            : "Ontario part of the HST (8%)",
                        value: money(r.provincialSalesTax),
                        muted: !r.provincialSalesTax,
                      },
                    ]
                  : []),
                {
                  label: creditLabel,
                  value: money(r.taxCredit),
                  muted: !r.taxCredit,
                },
              ]}
              total={{ label: "Total", value: money(r.total) }}
            />
          </Panel>
          <Panel title="Toward the down payment" icon={PiggyBankIcon}>
            <Breakdown
              rows={[
                {
                  label: `First Home Savings Account (${money(FHSA_LIMIT)} each)`,
                  value: money(r.fhsa),
                  muted: !r.fhsa,
                },
                {
                  label: `RRSP Home Buyers' Plan (${money(HBP_LIMIT)} each)`,
                  value: money(r.hbp),
                  muted: !r.hbp,
                },
              ]}
              total={{ label: "Tax-free toward your down payment", value: money(downPayment) }}
            />
            <p className="mt-3 text-xs text-foreground/55">
              Your own savings, withdrawn tax-free, so not counted above. FHSA
              contributions also cut your income tax the year you make them,
              and the Home Buyers&apos; Plan is repaid over 15 years.
            </p>
          </Panel>
          {r.ontarioTemporary && state.newBuild ? (
            <Notice>
              Ontario&apos;s temporary relief covers any buyer of a new home
              they&apos;ll live in, first-time or not, for agreements signed by{" "}
              {longDate(ONTARIO_HST_RELIEF.until)}: the whole 13% HST up to
              $1 million, $130,000 up to $1.5 million, then less, down to
              $24,000 at $1.85 million.
            </Notice>
          ) : null}
          {r.otherHst ? (
            <Notice>
              {PROVINCE_NAMES[province]}&apos;s own rebates on its part of the
              HST aren&apos;t included. Ask the builder what applies.
            </Notice>
          ) : null}
          {state.firstTimeBuyer ? (
            <Notice>
              Each program has its own conditions. Land transfer tax relief in
              Ontario and BC requires never having owned a home anywhere. The
              GST/HST rebates need a new home bought as your main residence.
              Confirm with your lawyer, notary or builder.
            </Notice>
          ) : null}
        </>
      }
    />
  );
}
