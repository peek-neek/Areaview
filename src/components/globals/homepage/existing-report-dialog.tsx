"use client";

import { FileTextIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { startNavigationProgress } from "@/components/globals/top-progress";
import { useRetained } from "@/hooks/use-presence-open";

export type ExistingReport = {
  id: string;
  name: string | null;
  address: string;
  createdAt: Date | string;
};

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/**
 * "You've analysed this home before": opening that analysis is free, a
 * fresh one runs every lookup again and counts as a new analysis.
 */
export function ExistingReportDialog({
  report,
  freeLeft,
  onFresh,
  onClose,
}: {
  report: ExistingReport | null;
  /** Basic's free analyses left; null on a plan (unlimited). */
  freeLeft: number | null | undefined;
  onFresh: () => void;
  onClose: () => void;
}) {
  // Keeps the text while the dialog animates closed.
  const shown = useRetained(report);
  const when = shown ? dateFormat.format(new Date(shown.createdAt)) : "";
  const label = shown?.name?.trim() || shown?.address;

  return (
    <AlertDialog
      open={report !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <FileTextIcon />
          </AlertDialogMedia>
          <AlertDialogTitle>You&apos;ve analysed this home before</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{label}</span>
            {shown?.name?.trim() && shown.name.trim() !== shown.address
              ? ` (${shown.address})`
              : ""}{" "}
            was analysed on {when}. Opening it is free.{" "}
            {freeLeft === null || freeLeft === undefined
              ? "A fresh analysis looks everything up again and adds a second copy to your history."
              : freeLeft > 0
                ? `A fresh analysis looks everything up again and uses one of your ${freeLeft} free ${freeLeft === 1 ? "analysis" : "analyses"} left.`
                : "A fresh analysis needs a plan: you have no free analyses left."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onFresh}>
            <RefreshCwIcon data-icon="inline-start" />
            Run a fresh one
          </Button>
          <Button
            nativeButton={false}
            render={
              <Link
                href={shown ? `/reports/${shown.id}` : "/dashboard"}
                onClick={() => {
                  startNavigationProgress();
                  onClose();
                }}
              />
            }
          >
            <FileTextIcon data-icon="inline-start" />
            Open analysis
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
