"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useTRPC } from "@/trpc/client";
import { useRetained } from "@/hooks/use-presence-open";
import { notify } from "@/lib/notify";

export type ReportToDelete = {
  id: string;
  label: string;
  /** A comparison: only it is deleted, never its reports. */
  kind?: "report" | "comparison";
  /** A report: how many comparisons it's in (it's taken out of them). */
  comparisons?: number;
};

/** Confirms and deletes a report or comparison, then drops it from the history. */
export function DeleteReportDialog({
  report,
  onClose,
}: {
  report: ReportToDelete | null;
  onClose: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();

  const reportMutation = useMutation(
    trpc.report.delete.mutationOptions({
      onSuccess: ({ id }) => {
        // Leave the deleted report's page first, so it doesn't refetch.
        if (pathname === `/reports/${id}`) router.replace("/dashboard");
        else queryClient.removeQueries(trpc.report.byId.queryFilter({ id }));
        queryClient.setQueryData(trpc.report.list.queryKey(), (old) =>
          old?.filter((r) => r.id !== id),
        );
        // Comparisons lose it (one left with a single home is deleted).
        void queryClient.invalidateQueries(trpc.comparison.pathFilter());
        onClose();
      },
    }),
  );
  const comparisonMutation = useMutation(
    trpc.comparison.delete.mutationOptions({
      onSuccess: ({ id }) => {
        if (pathname === `/compare/${id}`) router.replace("/dashboard");
        else
          queryClient.removeQueries(trpc.comparison.byId.queryFilter({ id }));
        queryClient.setQueryData(trpc.comparison.list.queryKey(), (old) =>
          old?.filter((c) => c.id !== id),
        );
        onClose();
      },
    }),
  );
  const shown = useRetained(report);
  const isComparison = shown?.kind === "comparison";
  const mutation = isComparison ? comparisonMutation : reportMutation;
  const noun = isComparison ? "comparison" : "analysis";

  return (
    <AlertDialog
      open={report !== null}
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) {
          reportMutation.reset();
          comparisonMutation.reset();
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="text-destructive">
            <Trash2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete this {noun}?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{shown?.label}</span>{" "}
            {isComparison
              ? "will be deleted. The property analyses stay in your history."
              : `and everything generated for it will be permanently deleted${
                  shown?.comparisons
                    ? `. It's taken out of the ${shown.comparisons === 1 ? "comparison" : `${shown.comparisons} comparisons`} it's in, and a comparison left with one home is deleted`
                    : ""
                }. This can't be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={!report || mutation.isPending}
            onClick={() => {
              if (!report) return;
              const { label } = report;
              mutation.mutate(
                { id: report.id },
                {
                  onSuccess: () =>
                    notify.success(
                      `${isComparison ? "Comparison" : "Analysis"} deleted`,
                      { description: label },
                    ),
                  onError: (error) =>
                    notify.error(
                      error.data?.code === "NOT_FOUND"
                        ? `This ${noun} no longer exists`
                        : `Couldn't delete the ${noun}`,
                      { description: "Try again in a moment." },
                    ),
                },
              );
            }}
          >
            {mutation.isPending && <Spinner data-icon="inline-start" />}
            Delete {noun}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
