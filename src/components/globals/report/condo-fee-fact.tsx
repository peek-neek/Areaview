"use client";

import { Building2Icon, CircleCheckIcon, CircleMinusIcon, FileTextIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { condoDocument, condoFeeCheck, FEE_BANDS, formatFeePerSqFt } from "@/lib/condo-fee";
import type { ListingData } from "@/lib/report-sections";

const money = (n: number) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(n);

const USUAL = `${formatFeePerSqFt(FEE_BANDS[0].max)} to ${formatFeePerSqFt(FEE_BANDS[1].max)}`;

/**
 * "$650/mo fee" in the home's details: the condo fee check. Opens what the
 * fee comes to per square foot, how that compares with the usual range,
 * what it covers and what's paid on top, and the document to ask for.
 * Nothing without a fee.
 */
export function CondoFeeFact({
  listing,
  province,
}: {
  listing: ListingData | null;
  province: string | null | undefined;
}) {
  const check = condoFeeCheck({
    fee: listing?.condoFee,
    squareFeet: listing?.squareFeet,
    covers: listing?.condoFeeIncludes,
  });
  if (!check) return null;
  const { band } = check;

  return (
    <li className="flex shrink-0 items-center">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="xs"
              className="-mx-1 h-auto gap-1.5 px-1 py-0 text-sm font-normal text-foreground/60 tabular-nums underline decoration-foreground/25 decoration-dotted underline-offset-4 hover:text-foreground max-sm:text-[13px]"
              aria-label={`Condo fee ${money(check.fee)} a month${band ? `, ${band.label.toLowerCase()} for its size` : ""}. Show the fee check`}
            />
          }
        >
          <Building2Icon aria-hidden data-icon="inline-start" className="size-3.5 text-foreground" />
          {money(check.fee)}/mo fee
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 gap-3 p-3.5">
          <PopoverHeader>
            <PopoverTitle>{money(check.fee)} a month in condo fees</PopoverTitle>
            <PopoverDescription className="tabular-nums">
              {money(check.annual)} a year
              {check.perSqFt != null && ` · ${formatFeePerSqFt(check.perSqFt)}`}
            </PopoverDescription>
          </PopoverHeader>

          {band ? (
            <div className="grid gap-1.5">
              <Badge
                className="border-transparent font-medium text-white"
                style={{ backgroundColor: band.color }}
              >
                {band.label} for its size
              </Badge>
              <p className="text-sm text-foreground/75">{band.note}</p>
            </div>
          ) : (
            <p className="text-sm text-foreground/70">
              Add the home&apos;s size to see the fee per square foot and how it compares.
            </p>
          )}

          {check.included.length > 0 ? (
            <dl className="grid gap-1.5 text-sm">
              <div className="flex items-start gap-2">
                <CircleCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <div>
                  <dt className="sr-only">Covers</dt>
                  <dd>{check.included.join(" · ")}</dd>
                </div>
              </div>
              {check.notIncluded.length > 0 && (
                <div className="flex items-start gap-2">
                  <CircleMinusIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/45" />
                  <div>
                    <dt className="sr-only">Paid on top</dt>
                    <dd className="text-foreground/70">
                      On top: {check.notIncluded.join(", ").toLowerCase()}
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          ) : (
            <p className="text-sm text-foreground/70">
              What the fee covers isn&apos;t listed yet. It changes the picture a lot: heat
              and hydro included can be worth $100 or more a month.
            </p>
          )}
          {check.utilitiesIncluded && band && band.label !== "Low" && band.label !== "Typical" && (
            <p className="text-sm text-foreground/75">
              It includes heat and hydro, which owners elsewhere pay on top, so a higher fee
              can still work out.
            </p>
          )}

          <p className="flex items-start gap-2 bg-muted/60 px-3 py-2 text-xs leading-relaxed text-foreground/70">
            <FileTextIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Before firming up, ask for {condoDocument(province)}: it shows the reserve fund,
              any special assessments and whether fees are about to rise.
            </span>
          </p>
          <p className="text-[11px] leading-snug text-foreground/45">
            The usual range is about {USUAL} a month. A rule of thumb: building age, amenities
            and what&apos;s included all move it.
          </p>
        </PopoverContent>
      </Popover>
    </li>
  );
}
