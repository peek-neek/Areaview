"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_STATUS, LEAD_STATUSES, type LeadStatus } from "@/lib/lead-status";
import { useTRPC } from "@/trpc/client";
import { notify } from "@/lib/notify";

/** The coloured dot for a status: red new, orange interested, green contacted. */
export function LeadStatusDot({
  status,
  className,
}: {
  status: LeadStatus;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("size-2.5 shrink-0 rounded-full", LEAD_STATUS[status].dot, className)}
    />
  );
}

/**
 * Picks a lead's follow-up status. Saves straight away and updates the
 * report's leads query first, so the Overview card's dots change too; puts
 * the old status back if the save fails.
 */
export function LeadStatusSelect({
  reportId,
  leadId,
  name,
  status,
}: {
  reportId: string;
  leadId: string;
  name: string;
  status: LeadStatus;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const leadsKey = trpc.report.leads.queryKey({ id: reportId });

  const setStatus = (next: LeadStatus) =>
    queryClient.setQueryData(leadsKey, (old) =>
      old && {
        ...old,
        leads: old.leads.map((l) => (l.id === leadId ? { ...l, status: next } : l)),
      },
    );

  const save = useMutation(
    trpc.report.setLeadStatus.mutationOptions({
      onMutate: async ({ status: next }) => {
        await queryClient.cancelQueries({ queryKey: leadsKey });
        const previous = status;
        setStatus(next);
        return { previous };
      },
      onSuccess: (_data, { status: next }) =>
        notify.success(`Marked ${name} as “${LEAD_STATUS[next].label}”`),
      onError: (_err, _vars, context) => {
        if (context) setStatus(context.previous);
        notify.error(`Couldn't update ${name}'s status`, {
          description: "Try again in a moment.",
        });
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: leadsKey }),
    }),
  );

  return (
    <Select
      value={status}
      onValueChange={(next) => {
        if (next && next !== status) save.mutate({ leadId, status: next as LeadStatus });
      }}
      items={LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS[s].label }))}
    >
      <SelectTrigger size="sm" aria-label={`Status for ${name}`} className="min-w-32">
        <SelectValue>
          {(value: LeadStatus) => (
            <span className="flex items-center gap-1.5">
              <LeadStatusDot status={value} />
              {LEAD_STATUS[value].label}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {LEAD_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {/* Own row so the dot centres on the label (the item's text
                wrapper doesn't centre its children). */}
            <span className="flex items-center gap-2">
              <LeadStatusDot status={s} />
              {LEAD_STATUS[s].label}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
