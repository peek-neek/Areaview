"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatMonth, type Point } from "@/lib/housing-market";

const monthLabel = (_: unknown, p: readonly { payload?: { month?: string } }[] | undefined) => {
  const m = p?.[0]?.payload?.month;
  return m ? formatMonth(m) : "";
};

/** The area's new-home price index against Canada's, month by month. */
export function PriceIndexChart({
  area,
  areaLabel,
  canada,
}: {
  area: Point[];
  areaLabel: string;
  canada: Point[] | null;
}) {
  const config = {
    area: { label: areaLabel, color: "#2563eb" },
    canada: { label: "Canada", color: "#a3a3a3" },
  } satisfies ChartConfig;
  const byMonth = new Map(canada?.map((p) => [p.month, p.value]));
  const data = area.map((p) => ({ month: p.month, area: p.value, canada: byMonth.get(p.month) ?? null }));
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          fontSize={11}
          ticks={data.filter((d) => d.month.endsWith("-01")).map((d) => d.month)}
          tickFormatter={(m: string) => m.slice(0, 4)}
        />
        <YAxis tickLine={false} axisLine={false} width={36} fontSize={11} domain={["auto", "auto"]} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={monthLabel} />} />
        {canada && <ChartLegend content={<ChartLegendContent />} />}
        <Line dataKey="area" stroke="var(--color-area)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        {canada && (
          <Line dataKey="canada" stroke="var(--color-canada)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
        )}
      </LineChart>
    </ChartContainer>
  );
}

/** Homes started each month. */
export function StartsChart({ data }: { data: Point[] }) {
  const config = { value: { label: "Homes started", color: "#ea580c" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          fontSize={11}
          minTickGap={24}
          tickFormatter={(m: string) => formatMonth(m, { short: true }).replace(" 20", " ’")}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={44}
          fontSize={11}
          tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}K` : String(v))}
        />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={monthLabel} />} />
        <Bar dataKey="value" fill="var(--color-value)" isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
