"use client";

import { ArrowRightIcon, KeyRoundIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { rentalAnalysis } from "@/lib/finance/investing";
import {
  apartmentLike,
  marketRent,
  RENT_UNITS,
  rentUnitLabel,
} from "@/lib/finance/market-rent";
import {
  defaultInputs,
  mergeInputs,
  type SavedCalculators,
} from "@/lib/finance/scenario";
import type { DemographicsData, ListingData } from "@/lib/report-sections";
import { DashCard } from "./dash-card";
import { useTabVisible } from "./report-access";
import type { ReportData } from "./report-format";
import { tint } from "./section-theme";

const money = (n: number) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(n);

/**
 * What homes rent for in the area (CMHC's survey, by bedroom count), with
 * this home's size picked out and, when there's a list price, what renting
 * it out at that rent would bring in. Nothing when CMHC doesn't survey the
 * area.
 */
export function RentCard({
  report,
  listing,
  demographics,
  saved,
  onOpenRental,
  accent,
  className,
}: {
  report: ReportData;
  listing: ListingData | null;
  demographics: DemographicsData;
  /** The agent's saved calculator figures; null on a shared link. */
  saved: SavedCalculators | null;
  onOpenRental?: () => void;
  accent: string;
  className?: string;
}) {
  const tabVisible = useTabVisible();
  const city = report.property?.city ?? null;
  const province = report.property?.province ?? null;
  const bedrooms = listing?.bedrooms ?? null;
  const propertyType = listing?.propertyType ?? null;
  const match = marketRent({
    place: demographics.place,
    city,
    province,
    bedrooms,
  });
  if (!match) return null;
  const { area } = match;
  const top = Math.max(...RENT_UNITS.map((u) => area.rents[u.id] ?? 0));
  const apartment = apartmentLike(propertyType);
  const listPrice = listing?.listPrice ?? null;

  // Renting this home out at CMHC's rent, with the rest of the agent's
  // rental figures (down payment, rate, costs) or the defaults.
  const rental =
    listPrice != null && apartment
      ? (() => {
          const inputs = mergeInputs(
            defaultInputs({
              listPrice,
              city,
              province,
              propertyType,
              condoFee: listing?.condoFee,
              rent: match.rent,
            }),
            saved,
          );
          const r = rentalAnalysis({
            ...inputs.rental,
            rent: match.rent,
            province: inputs.purchase.province,
          });
          return {
            price: inputs.rental.price,
            grossYield: (match.rent * 12) / inputs.rental.price,
            cashFlow: r.cashFlowMonthly,
          };
        })()
      : null;
  const canOpen = onOpenRental && tabVisible("calculators");

  return (
    <DashCard
      title={`Rents in ${area.name}`}
      icon={KeyRoundIcon}
      className={className}
      bodyClassName="grid gap-6 md:grid-cols-2"
    >
      <div>
        <p className="text-sm text-foreground/60">
          Average monthly rent in purpose-built rental buildings
        </p>
        <ul className="mt-4 space-y-3" aria-label={`Average rents in ${area.name}`}>
          {RENT_UNITS.map((u) => {
            const rent = area.rents[u.id];
            const mine = apartment && u.id === match.unit;
            return (
              <li key={u.id} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
                <span className={mine ? "font-medium" : "text-foreground/70"}>
                  {u.label}
                </span>
                <span className="h-2.5 bg-foreground/[0.06]" aria-hidden>
                  {rent != null && (
                    <span
                      className="block h-full"
                      style={{
                        width: `${(rent / top) * 100}%`,
                        backgroundColor: mine ? accent : tint(accent, 35),
                      }}
                    />
                  )}
                </span>
                <span className="flex items-center gap-2 tabular-nums">
                  {mine && match.bedroomsKnown && (
                    <Badge variant="secondary">This home</Badge>
                  )}
                  <span className={mine ? "font-semibold" : undefined}>
                    {rent != null ? money(rent) : "Not published"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3 text-sm">
        {rental ? (
          <>
            <p>
              Rented out at{" "}
              <strong className="tabular-nums">{money(match.rent)}/mo</strong>
              {match.bedroomsKnown
                ? `, the average for ${rentUnitLabel(match.unit).toLowerCase()}`
                : ", the average 2-bedroom rent (add the bedrooms to the listing for a closer figure)"}
              :
            </p>
            <dl className="grid grid-cols-2 gap-3">
              <div className="border border-foreground/10 p-3">
                <dt className="text-xs text-foreground/60">Gross yield</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {(rental.grossYield * 100).toFixed(1)}%
                </dd>
                <dd className="text-xs text-foreground/50">
                  A year&rsquo;s rent ÷ {money(rental.price)}
                </dd>
              </div>
              <div className="border border-foreground/10 p-3">
                <dt className="text-xs text-foreground/60">Cash flow</dt>
                <dd
                  className={`mt-1 text-lg font-semibold tabular-nums ${rental.cashFlow < 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}
                >
                  {rental.cashFlow < 0 ? "−" : "+"}
                  {money(Math.abs(rental.cashFlow))}/mo
                </dd>
                <dd className="text-xs text-foreground/50">
                  After mortgage, tax and running costs
                </dd>
              </div>
            </dl>
          </>
        ) : !apartment ? (
          <p className="text-foreground/70">
            These are apartment and row-house rents. A{" "}
            {propertyType === "Multiplex"
              ? "multiplex's units can rent differently"
              : `${propertyType?.toLowerCase() ?? "detached"} house usually rents for more`}
            , so check local listings for similar homes before relying on them.
          </p>
        ) : (
          <p className="text-foreground/70">
            Add a list price to see what renting this home out would bring in.
          </p>
        )}
        {canOpen && (
          <Button variant="outline" size="sm" className="self-start" onClick={onOpenRental}>
            Run the rental numbers
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        )}
        <p className="mt-auto text-xs text-foreground/50">
          CMHC Rental Market Survey, October {area.year}. Averages include
          long-time tenants, so rent for a new lease is usually higher.
        </p>
      </div>
    </DashCard>
  );
}
