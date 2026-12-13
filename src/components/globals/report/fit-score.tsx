"use client";

import { CircleAlertIcon, TargetIcon } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useFitPriorities } from "@/hooks/use-fit-priorities";
import { useTravelMode } from "@/components/globals/travel-mode";
import {
  FIT_FACTORS,
  FIT_WEIGHTS,
  type FitPriorities,
  type FitWeight,
  fitScore,
  weightOf,
} from "@/lib/fit-score";
import { marketFactors } from "@/lib/market-score";
import { errorText, notify } from "@/lib/notify";
import type { ReportData } from "./report-format";
import type { ReportSectionsData } from "./section-data";
import { ScoreBar } from "./score-bar";

const WEIGHT_LABEL: Record<FitWeight, string> = {
  0: "Skip",
  1: "Nice to have",
  2: "Important",
  3: "Must-have",
};

/**
 * "82% fit" at the end of the home's details line: how well the home
 * matches the priorities set in the account menu, from the analysis's own
 * factors. Opens the breakdown. Nothing until priorities are set, and never
 * on a shared link (the caller leaves it out there).
 */
export function FitFact({
  report,
  data,
}: {
  report: ReportData;
  data: ReportSectionsData;
}) {
  const { isLoaded, signedIn, priorities } = useFitPriorities();
  const travel = useTravelMode();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!isLoaded || !signedIn || !priorities) return null;
  const fit = fitScore(
    marketFactors(
      {
        amenities: data.amenities,
        commute: data.commute,
        schools: data.schools,
        safety: data.safety,
        upside: data.upside,
        listPrice: data.listing?.listPrice ?? null,
        city: report.property?.city ?? null,
        province: report.property?.province ?? null,
      },
      travel.mode,
    ),
    priorities,
  );
  // Nothing they care about can be scored yet: fills in as the analysis does.
  if (!fit) return null;

  return (
    <li className="flex shrink-0 items-center">
      {/* Just the percentage on the line; the tooltip says what it is. */}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setOpen(true)}
              className="-mx-1 h-auto gap-1.5 px-1 py-0 text-sm font-normal text-foreground/60 tabular-nums underline decoration-foreground/25 decoration-dotted underline-offset-4 hover:text-foreground max-sm:mx-0 max-sm:h-7 max-sm:border max-sm:border-border max-sm:bg-card max-sm:px-2 max-sm:text-[13px] max-sm:no-underline"
              aria-label={`${fit.percent}% fit for your priorities (${fit.label}). Show the breakdown`}
            />
          }
        >
          <TargetIcon
            aria-hidden
            data-icon="inline-start"
            className="size-3.5 text-foreground"
          />
          <span className="font-medium" style={{ color: fit.color }}>
            {fit.percent}%
          </span>
          {fit.missed.length > 0 && (
            <CircleAlertIcon
              aria-hidden
              className="size-3.5 text-amber-600 dark:text-amber-400"
            />
          )}
        </TooltipTrigger>
        <TooltipContent>
          Your fit: {fit.label} · click for the breakdown
        </TooltipContent>
      </Tooltip>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogMedia>
              <TargetIcon />
            </DialogMedia>
            <DialogTitle>Your fit</DialogTitle>
            <DialogDescription>
              How well this home matches what you said matters, from this
              analysis. Only you see it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[65vh] gap-4 overflow-y-auto pr-1">
            <div className="flex items-baseline gap-3">
              <p
                className="text-5xl font-semibold tracking-tight tabular-nums"
                style={{ color: fit.color }}
              >
                {fit.percent}
                <span className="text-2xl">%</span>
              </p>
              <p className="font-semibold">{fit.label}</p>
            </div>
            {fit.missed.length > 0 && (
              <Alert className="border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
                <CircleAlertIcon aria-hidden />
                <AlertDescription className="text-inherit">
                  Falls short on{" "}
                  {fit.missed.length > 1 ? "must-haves" : "a must-have"}:{" "}
                  {fit.missed.map((r) => r.label.toLowerCase()).join(", ")}.
                </AlertDescription>
              </Alert>
            )}
            <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {fit.rows.map((r) => (
                <li key={r.id} className="grid gap-1">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{r.label}</span>
                    <span className="text-xs text-foreground/50">
                      {WEIGHT_LABEL[r.weight]}
                    </span>
                  </span>
                  <ScoreBar score={1 + r.score * 4} />
                  <span className="text-xs text-foreground/60">{r.detail}</span>
                </li>
              ))}
            </ul>
            {fit.unscored.length > 0 && (
              <p className="text-xs text-foreground/50">
                Not scored yet:{" "}
                {fit.unscored
                  .map((id) =>
                    FIT_FACTORS.find((f) => f.id === id)!.label.toLowerCase(),
                  )
                  .join(", ")}
                {fit.unscored.includes("price") &&
                  " (add a list price for affordability)"}
                .
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setOpen(false);
                setEditing(true);
              }}
            >
              Change priorities
            </Button>
            <DialogClose render={<Button />}>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Mounted only while open, so it starts from the saved priorities. */}
      {editing && <PrioritiesDialog open onOpenChange={setEditing} />}
    </li>
  );
}

/** What matters to them: Skip, Nice to have, Important or Must-have per factor. */
export function PrioritiesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { priorities, save } = useFitPriorities();
  const [draft, setDraft] = useState<FitPriorities>(priorities ?? {});
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    setSaving(true);
    try {
      // Every factor stored, so a later new default never changes theirs.
      await save(
        Object.fromEntries(
          FIT_FACTORS.map((f) => [f.id, weightOf(draft, f.id)]),
        ),
      );
      onOpenChange(false);
      notify.success("Priorities saved", {
        description: "Every analysis now shows your fit.",
      });
    } catch (error) {
      notify.error("Couldn't save your priorities", {
        description: errorText(error, "Try again."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogMedia>
            <TargetIcon />
          </DialogMedia>
          <DialogTitle>What matters to you?</DialogTitle>
          <DialogDescription>
            Your fit score weighs each analysis by these. Only you see them, and
            you can change them any time.
          </DialogDescription>
        </DialogHeader>
        <ul className="my-2 grid max-h-[60vh] gap-3 overflow-y-auto pr-1">
          {FIT_FACTORS.map((f) => (
            <li
              key={f.id}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium">{f.label}</span>
                <span className="block text-xs text-foreground/55">
                  {f.hint}
                </span>
              </span>
              <ToggleGroup
                aria-label={`How much ${f.label.toLowerCase()} matters`}
                value={[String(weightOf(draft, f.id))]}
                onValueChange={(v) =>
                  v[0] &&
                  setDraft((d) => ({ ...d, [f.id]: Number(v[0]) as FitWeight }))
                }
                variant="outline"
                size="sm"
                className="shrink-0"
              >
                {FIT_WEIGHTS.map((w) => (
                  <ToggleGroupItem
                    key={w.value}
                    value={String(w.value)}
                    className="px-2.5 text-xs"
                  >
                    {w.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} disabled={saving}>
            Cancel
          </DialogClose>
          <Button onClick={() => void onSave()} disabled={saving}>
            {saving && <Spinner data-icon="inline-start" />}
            Save priorities
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
