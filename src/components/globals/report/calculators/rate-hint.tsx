"use client";

import { useQuery } from "@tanstack/react-query";
import { LandmarkIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  BOC_RATE_LABELS,
  type BocRateId,
  formatRate,
  formatRateChange,
  formatRateDate,
  postedFor,
} from "@/lib/boc-rates";
import type { RateType } from "@/lib/finance/mortgage";
import { useTRPC } from "@/trpc/client";

const HOUR = 60 * 60 * 1000;

/** Bank of Canada rates today, shared by every calculator (cached for an hour). */
export function useBocRates() {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.rates.current.queryOptions(),
    staleTime: HOUR,
    gcTime: 6 * HOUR,
    retry: 1,
  });
}

const ROWS: BocRateId[] = ["policy", "prime", "fixed1", "fixed3", "fixed5", "bond5"];

/**
 * Under an interest rate field: this week's posted rate for the term (or
 * prime for a variable rate), opening today's Bank of Canada rates. Shows
 * nothing until the rates arrive, or if they can't be reached.
 */
export function RateHint({
  termYears = 5,
  rateType = "fixed",
}: {
  termYears?: number;
  rateType?: RateType;
}) {
  const { data } = useBocRates();
  if (!data) return null;

  const posted = postedFor(data, termYears);
  const variable = rateType === "variable";
  const lead = variable
    ? { label: "Prime", rate: data.rates.prime }
    : { label: `Posted ${posted.term}-yr`, rate: posted.rate };
  const highlight: BocRateId = variable ? "prime" : `fixed${posted.term}`;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="link"
            className="h-auto gap-1 p-0 text-xs font-normal text-foreground/60 tabular-nums underline decoration-foreground/25 decoration-dotted underline-offset-4 hover:text-foreground"
            aria-label={`${lead.label} rate ${formatRate(lead.rate.value)}. Show today's Bank of Canada rates`}
          />
        }
      >
        <LandmarkIcon aria-hidden className="size-3" />
        {lead.label}: {formatRate(lead.rate.value)}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-3 p-3.5">
        <PopoverHeader>
          <PopoverTitle>Rates today</PopoverTitle>
          <PopoverDescription>
            Bank of Canada, as of {formatRateDate(data.asOf)}
          </PopoverDescription>
        </PopoverHeader>
        <dl className="divide-y border-y text-sm">
          {ROWS.map((id) => {
            const r = data.rates[id];
            return (
              <div
                key={id}
                data-highlight={id === highlight || undefined}
                className="flex items-baseline justify-between gap-3 py-1.5 data-highlight:font-medium"
              >
                <dt>{BOC_RATE_LABELS[id].short}</dt>
                <dd className="flex items-baseline gap-2 tabular-nums">
                  {id !== "bond5" && r.previous != null && r.changedOn && (
                    <span className="text-[11px] font-normal text-foreground/50">
                      {formatRateChange(r.value, r.previous)} {formatRateDate(r.changedOn, { year: false })}
                    </span>
                  )}
                  {formatRate(r.value)}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="text-xs leading-relaxed text-foreground/70">
          {variable
            ? "Variable rates are set as prime minus a discount, and move whenever the Bank of Canada changes its rate."
            : "Posted rates are the big banks' list prices. Most borrowers negotiate a lower rate, so treat posted as a ceiling."}{" "}
          The stress test still qualifies you at your rate plus 2%, or 5.25% if that&apos;s higher.
        </p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/mortgage-rates" target="_blank" rel="noopener" />}
          className="w-full"
        >
          Rate history and what it means
        </Button>
      </PopoverContent>
    </Popover>
  );
}
