"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { type BocHistoryPoint, formatRate, formatRateDate } from "@/lib/boc-rates";

const config = {
  fixed5: { label: "Posted 5-yr fixed", color: "#2563eb" },
  prime: { label: "Prime", color: "#ea580c" },
  policy: { label: "Policy rate", color: "#059669" },
} satisfies ChartConfig;

/** Policy rate, prime and the posted 5-year, week by week. */
export function RateHistoryChart({ data }: { data: BocHistoryPoint[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full sm:h-80">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          fontSize={11}
          minTickGap={48}
          tickFormatter={(d: string) => d.slice(0, 4)}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={40}
          fontSize={11}
          domain={[0, "auto"]}
          tickFormatter={(v: number) => `${v}%`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, p) => {
                const d = p?.[0]?.payload?.date as string | undefined;
                return d ? `Week of ${formatRateDate(d)}` : "";
              }}
              formatter={(value, name) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-foreground/60">
                    {config[name as keyof typeof config]?.label}
                  </span>
                  <span className="font-medium tabular-nums">{formatRate(Number(value))}</span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        {(Object.keys(config) as (keyof typeof config)[]).map((k) => (
          <Line
            key={k}
            dataKey={k}
            type="stepAfter"
            stroke={`var(--color-${k})`}
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}
