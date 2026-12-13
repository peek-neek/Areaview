"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DashCard } from "@/components/globals/report/dash-card";
import { ModeSwap } from "@/components/globals/travel-mode";
import type { JobKind } from "@/lib/report-sections";
import {
  type CompareProperty,
  SIDE,
  SideChip,
  sideState,
  WinCrown,
  type Side,
  type SideState,
} from "./compare-shared";
import { useReveal } from "@/hooks/use-presence-open";

/** One side's value: the figure, plus an optional detail line under it. */
export type CompareCell = { value: React.ReactNode; sub?: React.ReactNode };

export type CompareRow = {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  /** Icon colour (e.g. the amenity category's). */
  iconColor?: string;
  /**
   * One cell per property, in the comparison's order. Null: nothing to show
   * for that property ("—").
   */
  cells: (CompareCell | null)[];
  /** The best property, marked with its colour; null for a tie or no verdict. */
  winner?: Side | null;
};

/** Each property's state for one job, in the comparison's order. */
export const statesOf = (
  props: readonly CompareProperty[],
  kind: JobKind,
  has: (p: CompareProperty) => unknown,
): SideState[] => props.map((p) => sideState(p.report, kind, has(p) != null));

/** Width of the metric column, and of each property's, when there are 3+. */
const LABEL_REM = 11;
const COLUMN_REM = 9.5;

/**
 * The spec sheet behind every comparison tab: one metric per row, a column
 * per property, the best value marked in that property's colour. `states`
 * holds back a property whose section is still being made. With three or
 * more homes the columns keep a readable width and the table scrolls
 * sideways, the metric column staying put.
 */
export function CompareTable({
  title,
  icon,
  props,
  rows,
  states,
  action,
  footer,
  className,
}: {
  title: string;
  icon: LucideIcon;
  props: readonly CompareProperty[];
  rows: CompareRow[];
  states?: readonly SideState[];
  action?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const wide = props.length > 2;
  // Pinned while the columns scroll under it (an opaque cell).
  const stick = wide && "sticky left-0 z-[1] bg-card";
  return (
    <DashCard
      title={title}
      icon={icon}
      action={action}
      className={className}
      bodyClassName="px-0 pb-2"
    >
      <Table
        className="table-fixed"
        style={
          wide
            ? { minWidth: `${LABEL_REM + props.length * COLUMN_REM}rem` }
            : undefined
        }
      >
        <colgroup>
          <col
            className={wide ? undefined : "w-[38%] sm:w-[34%]"}
            style={wide ? { width: `${LABEL_REM}rem` } : undefined}
          />
          {props.map((p) => (
            <col key={p.side} />
          ))}
        </colgroup>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead
              className={cn("pl-4 text-xs font-medium text-foreground/50", stick)}
            >
              <span className="sr-only">Metric</span>
            </TableHead>
            {props.map((p) => (
              <TableHead key={p.side} className="pr-4 last:pr-4">
                <span className="flex min-w-0 items-center gap-2">
                  <SideChip side={p.side} />
                  <span className="truncate text-xs font-semibold" title={p.street}>
                    {p.street}
                  </span>
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} className="hover:bg-muted/40">
              <TableCell
                className={cn("py-3 pl-4 align-top whitespace-normal", stick)}
              >
                <span className="flex items-start gap-2">
                  {row.icon && (
                    <row.icon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-foreground/50"
                      style={
                        row.iconColor ? { color: row.iconColor } : undefined
                      }
                    />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm text-foreground/75">
                      {row.label}
                    </span>
                    {row.hint && (
                      <span className="block text-xs text-foreground/45">
                        {row.hint}
                      </span>
                    )}
                  </span>
                </span>
              </TableCell>
              {props.map((p, i) => (
                <TableCell
                  key={p.side}
                  className={cn(
                    "py-3 pr-4 align-top whitespace-normal",
                    row.winner === p.side && SIDE[p.side].tint,
                  )}
                >
                  <Cell
                    cell={row.cells[i] ?? null}
                    state={states?.[i] ?? "ready"}
                    won={row.winner === p.side}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {footer && (
        <p className="px-4 pt-2 text-xs text-foreground/50">{footer}</p>
      )}
    </DashCard>
  );
}

function Cell({
  cell,
  state,
  won,
}: {
  cell: CompareCell | null;
  state: SideState;
  won: boolean;
}) {
  const reveal = useReveal(state === "pending");
  if (state === "pending") {
    return (
      <span className="block space-y-1.5" aria-label="Loading">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-3 w-24" />
      </span>
    );
  }
  if (state === "failed") {
    return <span className="text-xs text-destructive">Couldn&apos;t load</span>;
  }
  if (!cell) return <span className="text-sm text-foreground/35">—</span>;
  return (
    <span className={cn("block min-w-0", reveal)}>
      <span
        className={cn(
          "flex items-center gap-1 text-sm tabular-nums",
          won ? "font-semibold" : "font-medium",
        )}
      >
        <span className="min-w-0 break-words">
          {typeof cell.value === "string" ? (
            <ModeSwap swapKey={cell.value} className="block">
              {cell.value}
            </ModeSwap>
          ) : (
            cell.value
          )}
        </span>
        {won && <WinCrown className="ml-0.5" />}
      </span>
      {cell.sub && (
        <span className="mt-0.5 block text-xs break-words text-foreground/50">
          {cell.sub}
        </span>
      )}
    </span>
  );
}
