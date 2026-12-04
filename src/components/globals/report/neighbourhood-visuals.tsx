"use client";

// Neighbourhood pictures: who owns (a 100-home waffle, here beside the
// city) and the age mix (grouped columns, here against the city).
import { ArmchairIcon, BabyIcon, BriefcaseIcon, KeyRoundIcon, type LucideIcon, UserIcon } from "lucide-react";
import { motion } from "motion/react";
import type { DemographicsData } from "@/lib/report-sections";
import { DashCard } from "./dash-card";
import { tint } from "./section-theme";

const OWN = "#2563eb";
const RENT = "#f59e0b";

type Values = DemographicsData["area"]["values"];

function Waffle({ owners, renters, label }: { owners: number; renters: number; label: string }) {
  const own = Math.round(owners);
  const rent = Math.min(100 - own, Math.round(renters));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-baseline justify-between gap-2">
        <span className="truncate text-xs font-medium text-foreground/70">{label}</span>
        <span className="text-xl leading-none font-semibold tabular-nums" style={{ color: OWN }}>
          {own}%
          <span className="ml-1 text-[11px] font-normal text-foreground/50">own</span>
        </span>
      </figcaption>
      <div
        role="img"
        aria-label={`${label}: ${own} of 100 homes owned, ${rent} rented`}
        className="grid aspect-square w-full grid-cols-10 gap-[3px]"
      >
        {Array.from({ length: 100 }, (_, i) => {
          const color = i < own ? OWN : i < own + rent ? RENT : undefined;
          return (
            <motion.span
              key={i}
              className={color ? undefined : "bg-muted"}
              style={{ backgroundColor: color }}
              initial={{ opacity: 0, scale: 0.4 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.004, duration: 0.25 }}
            />
          );
        })}
      </div>
    </figure>
  );
}

/** Owners and renters as 100 homes each, the area beside the city. */
export function TenureWaffle({
  area,
  city,
  areaLabel,
  cityLabel,
  className,
}: {
  area: Values;
  city: Values | null | undefined;
  areaLabel: string;
  cityLabel: string | null;
  className?: string;
}) {
  const hasCity = city && cityLabel && city.owners != null;
  const gap = hasCity ? Math.round((area.owners ?? 0) - (city.owners ?? 0)) : 0;
  return (
    <DashCard title="Who owns, who rents" icon={KeyRoundIcon} className={className}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className={hasCity ? "grid flex-1 grid-cols-2 gap-5 sm:max-w-md" : "w-full max-w-56"}>
          <Waffle owners={area.owners ?? 0} renters={area.renters ?? 0} label={areaLabel} />
          {hasCity && <Waffle owners={city.owners ?? 0} renters={city.renters ?? 0} label={cityLabel} />}
        </div>
        <div className="min-w-0 flex-1 space-y-3 sm:max-w-56">
          {hasCity && Math.abs(gap) >= 3 && (
            <p className="text-sm leading-snug">
              <span className="font-semibold tabular-nums" style={{ color: gap > 0 ? OWN : RENT }}>
                {Math.abs(gap)} pts {gap > 0 ? "more" : "fewer"}
              </span>{" "}
              owners than {cityLabel}
            </p>
          )}
          <p className="text-xs leading-relaxed text-foreground/55">Every square is one home in 100.</p>
          <div className="space-y-1.5 text-xs">
            {(
              [
                ["Owner-occupied", OWN],
                ["Rented", RENT],
              ] as const
            ).map(([l, c]) => (
              <span key={l} className="flex items-center gap-2">
                <span aria-hidden className="size-3" style={{ backgroundColor: c }} />
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </DashCard>
  );
}

const AGES: { id: "age0to14" | "age15to64" | "age65plus"; label: string; icon: LucideIcon; color: string }[] = [
  { id: "age0to14", label: "Children", icon: BabyIcon, color: "#db2777" },
  { id: "age15to64", label: "Working age", icon: BriefcaseIcon, color: "#7c3aed" },
  { id: "age65plus", label: "Seniors", icon: ArmchairIcon, color: "#0891b2" },
];

/** The age mix as columns: here (coloured) beside the city (grey). */
export function AgeColumns({
  area,
  city,
  cityLabel,
  className,
}: {
  area: Values;
  city: Values | null | undefined;
  cityLabel: string | null;
  className?: string;
}) {
  const max = Math.max(1, ...AGES.flatMap((a) => [area[a.id] ?? 0, city?.[a.id] ?? 0]));
  return (
    <DashCard title="Age mix" icon={UserIcon} className={className}>
      <div className="grid grid-cols-3 gap-3">
        {AGES.map((a, gi) => {
          const here = area[a.id];
          const there = city?.[a.id];
          const diff = here != null && there != null ? Math.round(here - there) : null;
          return (
            <div key={a.id} className="flex min-w-0 flex-col items-center">
              <div className="flex h-36 w-full items-end justify-center gap-1.5 border-b border-foreground/15">
                {[
                  { v: here, color: a.color, strong: true },
                  ...(cityLabel ? [{ v: there, color: undefined, strong: false }] : []),
                ].map((bar, bi) => (
                  <div key={bi} className="flex h-full w-5 flex-col items-center justify-end sm:w-6">
                    <span
                      className={
                        bar.strong
                          ? "mb-1 text-[11px] font-semibold tabular-nums"
                          : "mb-1 text-[10px] text-foreground/50 tabular-nums"
                      }
                    >
                      {bar.v == null ? "—" : Math.round(bar.v)}
                    </span>
                    <motion.span
                      className={bar.color ? "w-full" : "w-full bg-foreground/20"}
                      style={{ backgroundColor: bar.color }}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${((bar.v ?? 0) / max) * 80}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: gi * 0.1 + bi * 0.05, ease: "easeOut" }}
                    />
                  </div>
                ))}
              </div>
              <span
                aria-hidden
                className="mt-2 grid size-7 place-items-center [&_svg]:size-4"
                style={{ backgroundColor: tint(a.color, 13), color: a.color }}
              >
                <a.icon />
              </span>
              <span className="mt-1 text-center text-xs leading-tight font-medium">{a.label}</span>
              {diff != null && diff !== 0 && (
                <span className="text-[10px] text-foreground/55 tabular-nums">
                  {diff > 0 ? "+" : "−"}
                  {Math.abs(diff)} pts
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground/55">
        <span>% of residents ·</span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="flex">
            {AGES.map((a) => (
              <span key={a.id} className="size-2.5" style={{ backgroundColor: a.color }} />
            ))}
          </span>
          This area
        </span>
        {cityLabel && (
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 bg-foreground/20" />
            {cityLabel}
          </span>
        )}
      </p>
    </DashCard>
  );
}
