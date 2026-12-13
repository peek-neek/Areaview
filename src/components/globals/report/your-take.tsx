"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheckIcon, StarIcon } from "lucide-react";
import { useEffect } from "react";
import { cn } from "cn";
import { DatePicker } from "@/components/globals/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { localToday } from "@/lib/open-house";
import { errorText, notify } from "@/lib/notify";
import { useTRPC } from "@/trpc/client";

export const STAR_WORDS = ["", "Not for us", "Not great", "It's okay", "Really like it", "Love it"] as const;

/** A stored tour day → "2026-12-12" (saved at noon UTC, so read in UTC). */
export const touredDay = (touredAt: Date | string | null | undefined) =>
  touredAt ? new Date(touredAt).toISOString().slice(0, 10) : null;

/** "Dec 12" for the tour day. */
export const formatTouredDay = (touredAt: Date | string) =>
  new Date(touredAt).toLocaleDateString("en-CA", { month: "short", day: "numeric", timeZone: "UTC" });

/** Five stars, filled up to `value`. Read-only unless `onChange`. */
export function Stars({
  value,
  onChange,
  className,
}: {
  value: number | null;
  onChange?: (value: number | null) => void;
  className?: string;
}) {
  if (!onChange) {
    return (
      <span className={cn("inline-flex items-center gap-px", className)} aria-label={`${value ?? 0} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <StarIcon
            key={n}
            aria-hidden
            className={cn(
              "size-3",
              n <= (value ?? 0) ? "fill-amber-400 text-amber-400" : "text-foreground/25",
            )}
          />
        ))}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center", className)} role="group" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <Button
          key={n}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${n} out of 5: ${STAR_WORDS[n]}`}
          aria-pressed={value === n}
          // The same star again clears the rating.
          onClick={() => onChange(value === n ? null : n)}
        >
          <StarIcon
            aria-hidden
            className={cn("size-5", n <= (value ?? 0) ? "fill-amber-400 text-amber-400" : "text-foreground/30")}
          />
        </Button>
      ))}
    </span>
  );
}

type Visit = { touredAt: Date | string | null; rating: number | null };

/**
 * "Your take" beside the address: whether they've toured the home (and
 * when) and their 1–5 stars. Private to the owner; never on shared links.
 */
export function YourTake({
  reportId,
  visit,
}: {
  reportId: string;
  visit: Visit;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { mutate } = useMutation(
    trpc.report.setVisit.mutationOptions({
      onMutate: (input) => {
        // Shown right away; the sidebar and dashboard follow once saved.
        queryClient.setQueryData(trpc.report.byId.queryKey({ id: reportId }), (report) =>
          report && {
            ...report,
            ...(input.touredAt !== undefined && {
              touredAt: input.touredAt ? `${input.touredAt}T12:00:00.000Z` : null,
            }),
            ...(input.rating !== undefined && { rating: input.rating }),
          },
        );
      },
      onSettled: () => {
        void queryClient.invalidateQueries({ queryKey: trpc.report.byId.queryKey({ id: reportId }) });
        void queryClient.invalidateQueries({ queryKey: trpc.report.list.queryKey() });
      },
      onError: (error) =>
        notify.error("Couldn't save your take", { description: errorText(error, "Try again.") }),
    }),
  );
  const day = touredDay(visit.touredAt);
  const toured = day !== null;
  const rated = visit.rating != null;

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  size={rated ? "sm" : "icon"}
                  aria-label="Your take: toured and rating"
                  className={cn(
                    "h-7 shrink-0 text-foreground/45 hover:text-foreground sm:h-8",
                    !rated && "size-7 sm:size-8",
                    (rated || toured) && "text-foreground",
                  )}
                />
              }
            />
          }
        >
          {toured && !rated ? (
            <CircleCheckIcon className="text-emerald-600" />
          ) : (
            <StarIcon className={cn(rated && "fill-amber-400 text-amber-400")} />
          )}
          {rated && <span className="tabular-nums">{visit.rating}</span>}
        </TooltipTrigger>
        <TooltipContent>
          {toured || rated
            ? [toured && `Toured ${formatTouredDay(visit.touredAt!)}`, rated && STAR_WORDS[visit.rating!]]
                .filter(Boolean)
                .join(" · ")
            : "Toured it? Rate it"}
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-80">
        <PopoverHeader>
          <PopoverTitle>Your take</PopoverTitle>
          <PopoverDescription>Only you see this. It never shows on shared links.</PopoverDescription>
        </PopoverHeader>
        <div className="grid gap-4">
          <Field orientation="horizontal">
            <Checkbox
              id={`toured-${reportId}`}
              checked={toured}
              onCheckedChange={(checked) =>
                mutate({ id: reportId, touredAt: checked === true ? localToday() : null })
              }
            />
            <FieldLabel htmlFor={`toured-${reportId}`} className="font-normal">
              I&apos;ve toured this home
            </FieldLabel>
          </Field>
          {toured && (
            <DatePicker
              aria-label="Day you toured it"
              value={day}
              onChange={(touredAt) => mutate({ id: reportId, touredAt })}
              className="-mt-1 w-full"
            />
          )}
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">Your rating</p>
            <div className="flex items-center gap-2">
              <Stars value={visit.rating} onChange={(rating) => mutate({ id: reportId, rating })} className="-ml-1.5" />
              <span className="text-xs text-foreground/55">
                {rated ? STAR_WORDS[visit.rating!] : "Tap a star"}
              </span>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Records that its owner opened this analysis, once per visit to the page,
 * for "Recently opened" on the dashboard. Off on shared links.
 */
export function useMarkOpened(reportId: string, enabled: boolean) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { mutate } = useMutation(
    trpc.report.markOpened.mutationOptions({
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: trpc.report.list.queryKey() }),
    }),
  );
  useEffect(() => {
    if (enabled) mutate({ id: reportId });
  }, [enabled, reportId, mutate]);
}

/** In the date line: "Toured Dec 12" and the stars, when set. */
export function VisitSummary({ visit }: { visit: Visit }) {
  if (!visit.touredAt && visit.rating == null) return null;
  return (
    <>
      {visit.touredAt && (
        <>
          <span aria-hidden>·</span>
          <span className="flex shrink-0 items-center gap-1">
            <CircleCheckIcon aria-hidden className="size-3.5 text-emerald-600" />
            Toured {formatTouredDay(visit.touredAt)}
          </span>
        </>
      )}
      {visit.rating != null && (
        <>
          <span aria-hidden>·</span>
          <Stars value={visit.rating} className="shrink-0" />
        </>
      )}
    </>
  );
}
