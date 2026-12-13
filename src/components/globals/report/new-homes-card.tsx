"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, HardHatIcon } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, Line, LineChart, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  formatChange,
  formatMonth,
  priceRead,
  startsRead,
} from "@/lib/housing-market";
import type { RentPlace } from "@/lib/finance/market-rent";
import { useTRPC } from "@/trpc/client";
import { DashCard } from "./dash-card";

const HOUR = 60 * 60 * 1000;
const count = (n: number) => Math.round(n).toLocaleString("en-CA");

const TONE = {
  down: "text-red-700 dark:text-red-400",
  up: "text-emerald-700 dark:text-emerald-400",
  flat: "text-foreground",
};
const toneOf = (pct: number | null) => (pct == null ? TONE.flat : pct > 0.5 ? TONE.up : pct < -0.5 ? TONE.down : TONE.flat);

/**
 * New construction around the home: what new homes cost compared with a
 * year ago (Statistics Canada's New Housing Price Index) and how many homes
 * builders are starting (CMHC). Nothing until the figures arrive, or when
 * the area isn't covered.
 */
export function NewHomesCard({
  place,
  province,
  accent,
  className,
}: {
  place: RentPlace | null | undefined;
  province: string | null | undefined;
  accent: string;
  className?: string;
}) {
  const trpc = useTRPC();
  const { data } = useQuery({
    ...trpc.market.forPlace.queryOptions({
      cmaUid: place?.cmaUid ?? null,
      cmaPuid: place?.cmaPuid ?? null,
      province: province ?? null,
    }),
    staleTime: 6 * HOUR,
  });
  if (!data) return null;
  const { area, prices, canada, starts } = data;
  const name = area?.name ?? prices?.scope ?? "the area";
  const pRead = priceRead(prices?.yearChange ?? null);
  const sRead = startsRead(starts?.change ?? null);

  const priceConfig = { value: { label: "Price index", color: accent } } satisfies ChartConfig;
  const startsConfig = { value: { label: "Homes started", color: accent } } satisfies ChartConfig;

  return (
    <DashCard
      title={`New homes in ${name}`}
      icon={HardHatIcon}
      className={className}
      bodyClassName="grid gap-6 md:grid-cols-2"
      action={
        area && (
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href={`/new-home-prices/${area.slug}`} target="_blank" rel="noopener" />}
            className="text-foreground/60"
          >
            Compare cities
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        )
      }
    >
      {prices && (
        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <p className="text-foreground/60">
            New-home prices
            {prices.scope !== area?.name && ` (${prices.scope})`}
          </p>
          <p className="flex items-baseline gap-2">
            <span className={`text-3xl font-semibold tracking-tight tabular-nums ${toneOf(prices.yearChange)}`}>
              {prices.yearChange != null ? formatChange(prices.yearChange) : "—"}
            </span>
            <span className="text-foreground/60">in a year</span>
          </p>
          <ChartContainer config={priceConfig} className="aspect-auto h-16 w-full">
            <LineChart data={prices.series} margin={{ top: 4, bottom: 4, left: 0, right: 0 }}>
              <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    hideIndicator
                    labelFormatter={(_, p) => formatMonth(String(p?.[0]?.payload?.month ?? ""), { short: true })}
                  />
                }
              />
              <Line dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
          <ul className="space-y-1 text-foreground/70">
            {prices.fromPeak < -0.5 && (
              <li>
                {formatChange(prices.fromPeak)} from the {formatMonth(prices.peak.month, { short: true })} peak
              </li>
            )}
            {canada && prices.scope !== "Canada" && canada.yearChange != null && (
              <li>Canada: {formatChange(canada.yearChange)} in a year</li>
            )}
          </ul>
          {pRead && <p>{pRead.text}</p>}
        </div>
      )}

      {starts ? (
        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <p className="text-foreground/60">Housing starts, last 12 months</p>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{count(starts.last12)}</span>
            {starts.change != null && (
              <span className={`tabular-nums ${toneOf(starts.change)}`}>
                {formatChange(starts.change, 0)} vs the year before
              </span>
            )}
          </p>
          <ChartContainer config={startsConfig} className="aspect-auto h-16 w-full">
            <BarChart data={starts.series} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    hideIndicator
                    labelFormatter={(_, p) => formatMonth(String(p?.[0]?.payload?.month ?? ""), { short: true })}
                  />
                }
              />
              <Bar dataKey="value" fill="var(--color-value)" isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
          <ul className="space-y-1 text-foreground/70 tabular-nums">
            {starts.underConstruction != null && <li>{count(starts.underConstruction)} homes under construction now</li>}
            {starts.completions12 != null && <li>{count(starts.completions12)} finished in the last 12 months</li>}
          </ul>
          {sRead && <p>{sRead.text}</p>}
        </div>
      ) : (
        prices && (
          <p className="self-center text-sm text-foreground/60">
            CMHC doesn&apos;t publish monthly housing starts for this area.
          </p>
        )
      )}

      <p className="text-xs text-foreground/50 md:col-span-2">
        {prices && `Statistics Canada New Housing Price Index (new houses, house and land), ${formatMonth(prices.latest.month)}`}
        {prices && starts && ". "}
        {starts && `CMHC housing starts, ${formatMonth(starts.latestMonth)}`}.
        {area?.nhpiNote && ` Prices are for ${area.nhpiNote}.`}
      </p>
    </DashCard>
  );
}
