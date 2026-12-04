"use client";

import { ArrowDownRightIcon, ArrowUpRightIcon, RadarIcon, type LucideIcon } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { cn } from "cn";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { DashCard } from "./dash-card";
import { tint } from "./section-theme";

export type ProfilePoint = {
  id: string;
  label: string;
  score: number;
  accent: string;
  icon: LucideIcon;
  onSelect?: () => void;
};

const config = {
  score: { label: "Score", color: "var(--primary)" },
} satisfies ChartConfig;

type TickProps = {
  x?: number | string;
  y?: number | string;
  textAnchor?: string;
  payload?: { value?: unknown };
};
type DotProps = { cx?: number; cy?: number; index?: number; payload?: unknown };

/**
 * Every section score as one shape: a glance at where the area is strong
 * and where it isn't, no reading needed. Each corner is in its section's
 * colour, like the tiles beside it.
 */
export function AreaProfileCard({
  points,
  className,
}: {
  points: ProfilePoint[];
  className?: string;
}) {
  const byLabel = new Map(points.map((p) => [p.label, p]));
  const sorted = [...points].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const lowest = sorted.at(-1);

  return (
    <DashCard title="Area profile" icon={RadarIcon} className={className} bodyClassName="flex flex-col pb-3">
      <ChartContainer config={config} className="mx-auto aspect-auto h-[15.5rem] w-full max-w-md">
        <RadarChart data={points} outerRadius="72%" margin={{ top: 12, right: 40, bottom: 12, left: 40 }}>
          <PolarGrid gridType="polygon" stroke="currentColor" strokeOpacity={0.09} />
          <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
          <PolarAngleAxis
            dataKey="label"
            tick={(props: TickProps) => {
              const p = byLabel.get(String(props.payload?.value));
              if (!p) return <g />;
              const anchor = props.textAnchor as "start" | "middle" | "end" | undefined;
              return (
                <text
                  x={props.x}
                  y={props.y}
                  textAnchor={anchor}
                  dominantBaseline="central"
                  className="text-[11px]"
                >
                  <tspan fill={p.accent} fontWeight={600}>
                    {p.label}
                  </tspan>
                  <tspan dx={4} className="fill-foreground font-semibold tabular-nums">
                    {p.score.toFixed(1)}
                  </tspan>
                </text>
              );
            }}
          />
          <Radar
            dataKey="score"
            stroke="var(--color-score)"
            strokeWidth={2}
            fill="var(--color-score)"
            fillOpacity={0.14}
            animationDuration={900}
            animationEasing="ease-out"
            dot={(props: DotProps) => (
              // Square points: the site has no round corners.
              <rect
                key={props.index}
                x={(props.cx ?? 0) - 4}
                y={(props.cy ?? 0) - 4}
                width={8}
                height={8}
                fill={(props.payload as ProfilePoint | undefined)?.accent}
                stroke="var(--color-card)"
                strokeWidth={2}
              />
            )}
          />
        </RadarChart>
      </ChartContainer>

      {best && lowest && best !== lowest && (
        <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
          <Extreme point={best} kind="best" />
          <Extreme point={lowest} kind="lowest" />
        </div>
      )}
    </DashCard>
  );
}

function Extreme({ point, kind }: { point: ProfilePoint; kind: "best" | "lowest" }) {
  const Arrow = kind === "best" ? ArrowUpRightIcon : ArrowDownRightIcon;
  const Comp = point.onSelect ? "button" : "div";
  return (
    <Comp
      type={point.onSelect ? "button" : undefined}
      onClick={point.onSelect}
      className={cn(
        "flex min-w-0 items-center gap-2 px-2.5 py-2 text-left transition-colors",
        point.onSelect && "cursor-pointer hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
      )}
      style={{ backgroundColor: tint(point.accent, 9) }}
    >
      <point.icon aria-hidden className="size-4 shrink-0" style={{ color: point.accent }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-foreground/50 uppercase">
          <Arrow aria-hidden className="size-3" />
          {kind === "best" ? "Strongest" : "Weakest"}
        </span>
        <span className="block truncate text-sm font-semibold">{point.label}</span>
      </span>
      <span className="text-sm font-semibold tabular-nums" style={{ color: point.accent }}>
        {point.score.toFixed(1)}
      </span>
    </Comp>
  );
}
