"use client";

import { PencilLineIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useTRPC } from "@/trpc/client";
import { notify } from "@/lib/notify";
import { useRetained } from "@/hooks/use-presence-open";

export type ReportToRename = {
  id: string;
  /** Current custom name, if any. */
  name: string | null;
  /** The address ("A vs B" for a comparison), shown when the name is cleared. */
  address: string;
  kind?: "report" | "comparison";
};

const MAX_LENGTH = 120;

/** Renames a report in the history; an empty name restores the address. */
export function RenameReportDialog({
  report,
  onClose,
}: {
  report: ReportToRename | null;
  onClose: () => void;
}) {
  const shown = useRetained(report);
  return (
    <Dialog
      open={report !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {/* Keyed so the form state resets for each report. */}
        {shown && (
          <RenameForm key={shown.id} report={shown} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const renameFailed = (code: string | undefined, noun: string) =>
  notify.error(
    code === "NOT_FOUND" ? `This ${noun} no longer exists` : `Couldn't rename the ${noun}`,
    { description: "Try again in a moment." },
  );

function RenameForm({
  report,
  onDone,
}: {
  report: ReportToRename;
  onDone: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [name, setName] = useState(report.name ?? "");

  const reportMutation = useMutation(
    trpc.report.rename.mutationOptions({
      onSuccess: ({ id, name }) => {
        queryClient.setQueryData(trpc.report.list.queryKey(), (old) =>
          old?.map((r) => (r.id === id ? { ...r, name } : r)),
        );
        notify.success(name ? "Analysis renamed" : "Analysis name cleared", {
          description: name || report.address,
        });
        onDone();
      },
      onError: (error) => renameFailed(error.data?.code, "analysis"),
    }),
  );
  const comparisonMutation = useMutation(
    trpc.comparison.rename.mutationOptions({
      onSuccess: ({ id, name }) => {
        queryClient.setQueryData(trpc.comparison.list.queryKey(), (old) =>
          old?.map((c) => (c.id === id ? { ...c, name } : c)),
        );
        void queryClient.invalidateQueries(
          trpc.comparison.byId.queryFilter({ id }),
        );
        notify.success(name ? "Comparison renamed" : "Comparison name cleared", {
          description: name || report.address,
        });
        onDone();
      },
      onError: (error) => renameFailed(error.data?.code, "comparison"),
    }),
  );
  const isComparison = report.kind === "comparison";
  const mutation = isComparison ? comparisonMutation : reportMutation;
  const noun = isComparison ? "comparison" : "analysis";

  const unchanged = name.trim() === (report.name ?? "");
  const tooLong = name.trim().length > MAX_LENGTH;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (unchanged) return onDone();
        mutation.mutate({ id: report.id, name });
      }}
      // minmax(0,1fr): lets the truncated address shrink instead of
      // stretching the form past the dialog.
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4"
    >
      <DialogHeader>
        <DialogMedia tone="neutral">
          <PencilLineIcon />
        </DialogMedia>
        <DialogTitle>Rename {noun}</DialogTitle>
        <DialogDescription>
          The name only appears in your analysis list. Leave it empty to show{" "}
          {isComparison ? "both addresses" : "the address"}.
        </DialogDescription>
      </DialogHeader>

      <Field data-invalid={tooLong || undefined}>
        <FieldLabel htmlFor="report-name">Name</FieldLabel>
        <Input
          id="report-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={report.address}
          maxLength={MAX_LENGTH + 20}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          aria-invalid={tooLong || undefined}
        />
        {tooLong ? (
          <FieldError>Keep it under {MAX_LENGTH} characters.</FieldError>
        ) : (
          <FieldDescription className="truncate">
            {isComparison ? "Comparing" : "Address"}: {report.address}
          </FieldDescription>
        )}
      </Field>

      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" type="button" />}
          disabled={mutation.isPending}
        >
          Cancel
        </DialogClose>
        <Button type="submit" disabled={tooLong || mutation.isPending}>
          {mutation.isPending && <Spinner data-icon="inline-start" />}
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
