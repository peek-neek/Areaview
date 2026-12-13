"use client";

import { DownloadIcon, TableIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ScheduleYear } from "@/lib/finance/mortgage";
import { money } from "./calc-ui";

/** A spreadsheet-ready copy of the schedule, whole dollars. */
function toCsv(schedule: ScheduleYear[]) {
  const rows = schedule.map((y) =>
    [y.year, y.principal + y.interest, y.principal, y.interest, y.balance]
      .map((v) => Math.round(v))
      .join(","),
  );
  return ["Year,Paid,Principal,Interest,Balance at year end", ...rows].join("\n");
}

function download(schedule: ScheduleYear[]) {
  const url = URL.createObjectURL(
    new Blob([toCsv(schedule)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "amortization-schedule.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * The amortization schedule as a table, year by year: what was paid, how
 * it split between principal and interest, and the balance left. Opens
 * from the payment calculator's chart.
 */
export function AmortizationSchedule({
  schedule,
  summary,
}: {
  schedule: ScheduleYear[];
  /** One line under the title, e.g. the loan, rate and payment. */
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const total = schedule.reduce(
    (t, y) => ({ principal: t.principal + y.principal, interest: t.interest + y.interest }),
    { principal: 0, interest: 0 },
  );
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="ml-auto"
        onClick={() => setOpen(true)}
        disabled={schedule.length === 0}
      >
        <TableIcon data-icon="inline-start" />
        Full schedule
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 sm:max-w-2xl sm:p-6">
          <DialogHeader>
            <DialogTitle>Amortization schedule</DialogTitle>
            <DialogDescription>{summary}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[min(60vh,32rem)] overflow-y-auto border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Year</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Interest</TableHead>
                  <TableHead className="text-right">Balance left</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule.map((y) => (
                  <TableRow key={y.year}>
                    <TableCell className="tabular-nums">{y.year}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(y.principal + y.interest)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(y.principal)}</TableCell>
                    <TableCell className="text-right tabular-nums text-foreground/65">
                      {money(y.interest)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {money(y.balance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter className="sticky bottom-0 bg-muted">
                <TableRow className="hover:bg-transparent">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {money(total.principal + total.interest)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(total.principal)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(total.interest)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => download(schedule)}>
              <DownloadIcon data-icon="inline-start" />
              Download CSV
            </Button>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
