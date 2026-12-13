"use client";

import {
  BuildingIcon,
  KeyRoundIcon,
  MapPinnedIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { type CensusFieldId, JOB_KINDS } from "@/lib/report-sections";
import { DashCard } from "@/components/globals/report/dash-card";
import {
  field,
  formatValue,
} from "@/components/globals/report/demographics-section";
import { type CompareProperty, SIDE, SideChip } from "./compare-shared";
import { type CompareRow, CompareTable, statesOf } from "./compare-table";
import { useReveal } from "@/hooks/use-presence-open";
import { cn } from "cn";

const HOME_TYPES: { id: CensusFieldId; label: string }[] = [
  { id: "singleDetached", label: "Detached houses" },
  { id: "semiDetached", label: "Semi-detached" },
  { id: "rowHouse", label: "Townhouses" },
  { id: "duplex", label: "Duplexes" },
  { id: "lowRise", label: "Low-rise apartments" },
  { id: "highRise", label: "High-rise apartments" },
];

// Census facts describe each area; neither home "wins" them (no ticks).
const GROUPS: { title: string; icon: LucideIcon; ids: CensusFieldId[] }[] = [
  { title: "The area", icon: MapPinnedIcon, ids: ["population", "density"] },
  { title: "Tenure", icon: KeyRoundIcon, ids: ["owners", "renters"] },
  {
    title: "Households",
    icon: UsersIcon,
    ids: [
      "householdSize",
      "coupleWithChildren",
      "coupleNoChildren",
      "oneParent",
      "onePerson",
    ],
  },
  {
    title: "Age",
    icon: UserIcon,
    ids: ["medianAge", "age0to14", "age15to64", "age65plus"],
  },
  {
    title: "Income and education",
    icon: WalletIcon,
    ids: ["medianIncome", "bachelorPlus"],
  },
];

export function CompareNeighbourhood({
  props,
}: {
  props: readonly CompareProperty[];
}) {
  const wide = props.length > 2;
  const states = statesOf(
    props,
    JOB_KINDS.demographics,
    (p) => p.data.demographics,
  );
  const reveal = useReveal(states.includes("pending"));
  const value = (p: CompareProperty, id: CensusFieldId) =>
    p.data.demographics?.area.values[id] ?? null;
  const cell = (p: CompareProperty, id: CensusFieldId) =>
    value(p, id) != null ? { value: formatValue(id, value(p, id)) } : null;
  const max = Math.max(
    1,
    ...HOME_TYPES.flatMap((t) => props.map((p) => value(p, t.id) ?? 0)),
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-12">
      {/* Housing mix: a bar per property for each kind of home, A first.
          With 3+ homes the tables take the full width, so the chart sits
          above them in two columns. */}
      <DashCard
        title="Housing mix"
        icon={BuildingIcon}
        className={wide ? "lg:col-span-12" : "lg:col-span-5"}
      >
        <ul
          className={
            wide
              ? "grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3"
              : "space-y-3.5"
          }
        >
          {HOME_TYPES.map((t) => (
            <li key={t.id} className="space-y-1.5">
              <p className="text-sm text-foreground/75">{t.label}</p>
              {props.map((p, i) => {
                const side = p.side;
                const v = value(p, t.id);
                return (
                  <span key={side} className="flex items-center gap-2">
                    <SideChip side={side} className="size-4 text-[10px]" />
                    {states[i] === "pending" ? (
                      <Skeleton className="h-2 flex-1" />
                    ) : (
                      <span className={cn("h-2 flex-1 bg-foreground/[0.06]", reveal)}>
                        <span
                          className="block h-full"
                          style={{
                            width: `${((v ?? 0) / max) * 100}%`,
                            backgroundColor: SIDE[side].color,
                          }}
                        />
                      </span>
                    )}
                    <span className="w-10 shrink-0 text-right text-xs tabular-nums text-foreground/60">
                      {formatValue(t.id, v)}
                    </span>
                  </span>
                );
              })}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-foreground/50">
          Share of homes in each census area
          {props[0].data.demographics?.censusYear
            ? `, ${props[0].data.demographics.censusYear} census`
            : ""}
          .
        </p>
      </DashCard>

      <div className={cn("space-y-4", wide ? "lg:col-span-12" : "lg:col-span-7")}>
        {GROUPS.map((g) => (
          <CompareTable
            key={g.title}
            title={g.title}
            icon={g.icon}
            props={props}
            states={states}
            rows={g.ids.map((id): CompareRow => ({
              id,
              label: field(id).label,
              cells: props.map((p) => cell(p, id)),
            }))}
          />
        ))}
        <p className="text-xs text-foreground/50">
          Census figures describe each area as a whole, not who a home suits, so
          no property is marked better here.
        </p>
      </div>
    </div>
  );
}
