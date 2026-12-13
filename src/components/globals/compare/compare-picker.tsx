"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import {
  AlertCircleIcon,
  FileTextIcon,
  MapPinIcon,
  SearchIcon,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isBillingError } from "@/lib/billing";
import { BILLING_REFUSALS } from "@/components/globals/dashboard/billing-refusals";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTravelMode } from "@/components/globals/travel-mode";
import { toReportOptions } from "@/components/globals/homepage/address-search";
import {
  MIN_QUERY_LENGTH,
  suggestionLabel,
  useAddressSuggestions,
} from "@/components/globals/homepage/use-address-suggestions";
import { useTRPC } from "@/trpc/client";
import { type CompareProperty, SIDE, SideChip, sideAt } from "./compare-shared";

/** What the picker does: add a column, or swap the property in one. */
export type PickerTarget =
  | { kind: "add" }
  | { kind: "replace"; index: number; property: CompareProperty };

type Source = "existing" | "new";

const reportDate = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
});

/**
 * After a comparison's properties change: load any new report first (so
 * the page doesn't fall back to its skeleton), then refresh the comparison
 * and the lists that show it.
 */
export function useComparisonChanged(comparisonId: string) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return async (reportIds: string[]) => {
    await Promise.all(
      reportIds.map((id) =>
        queryClient.prefetchQuery(trpc.report.byId.queryOptions({ id })),
      ),
    );
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.comparison.byId.queryKey({ id: comparisonId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.comparison.chatThread.queryKey({ id: comparisonId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.comparison.list.queryKey(),
      }),
      queryClient.invalidateQueries({ queryKey: trpc.report.list.queryKey() }),
    ]);
  };
}

/**
 * Adds a property to a comparison, or swaps one out: one of the agent's
 * analyses (compared as it is, free) or a new address (a new analysis,
 * counted like any other).
 */
export function ComparePicker({
  comparisonId,
  reportIds,
  target,
  onClose,
  onChanged,
}: {
  comparisonId: string;
  reportIds: readonly string[];
  /** Null: closed. */
  target: PickerTarget | null;
  onClose: () => void;
  /** After the comparison changed (the properties moved). */
  onChanged: () => void;
}) {
  return (
    <Dialog open={target != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-4 sm:max-w-xl">
        {/* Keyed: each opening starts with an empty search. */}
        {target && (
          <PickerBody
            key={target.kind === "add" ? "add" : `replace-${target.index}`}
            comparisonId={comparisonId}
            reportIds={reportIds}
            target={target}
            onDone={() => {
              onClose();
              onChanged();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  comparisonId,
  reportIds,
  target,
  onDone,
}: {
  comparisonId: string;
  reportIds: readonly string[];
  target: PickerTarget;
  onDone: () => void;
}) {
  const trpc = useTRPC();
  const travel = useTravelMode();
  const changed = useComparisonChanged(comparisonId);
  const { data: list, isPending: listLoading } = useQuery(
    trpc.report.list.queryOptions(),
  );
  // Analyses not already in the comparison.
  const existing = toReportOptions(list).filter((r) => !reportIds.includes(r.id));
  const [picked, setSource] = useState<Source | null>(null);
  // Starts on the agent's analyses when there are any to pick.
  const source: Source =
    picked ?? (listLoading || existing.length > 0 ? "existing" : "new");
  const [query, setQuery] = useState("");
  const [sessionToken, setSessionToken] = useState(() => crypto.randomUUID());
  const { suggestions, status } = useAddressSuggestions(query, {
    sessionToken,
    enabled: source === "new",
  });
  const [chosen, setChosen] = useState<string | null>(null);

  const onSuccess = async ({ reportIds: next }: { reportIds: string[] }) => {
    await changed(next);
    onDone();
  };
  const add = useMutation(
    trpc.comparison.addProperty.mutationOptions({ onSuccess }),
  );
  const replace = useMutation(
    trpc.comparison.replaceProperty.mutationOptions({ onSuccess }),
  );
  const mutation = target.kind === "add" ? add : replace;
  const busy = mutation.isPending;
  const message =
    mutation.error instanceof TRPCClientError ? mutation.error.message : null;
  // Plan refusals come back as codes: say it in words, and point to plans.
  const billing = isBillingError(message) ? message : null;
  const error = billing
    ? (BILLING_REFUSALS[billing]?.body ??
      "You have no new analyses left on your plan. Pick one of your existing analyses (that's free), or choose a plan to add a new address.")
    : mutation.error
      ? (message ?? "Something went wrong. Try again.")
      : null;

  const submit = (
    key: string,
    pick: {
      address: string;
      placeId?: string;
      sessionToken?: string;
      reportId?: string;
    },
  ) => {
    if (busy) return;
    setChosen(key);
    const input = { id: comparisonId, travelMode: travel.mode, ...pick };
    if (target.kind === "add") add.mutate(input);
    else replace.mutate({ ...input, index: target.index });
    // A pick closes the Places billing session; the next search starts one.
    if (pick.placeId) setSessionToken(crypto.randomUUID());
  };

  const term = query.trim().toLowerCase();
  const reports = existing.filter(
    (r) =>
      !term ||
      `${r.title} ${r.subtitle} ${r.address}`.toLowerCase().includes(term),
  );
  const side = target.kind === "add" ? sideAt(reportIds.length) : target.property.side;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <SideChip side={side} />
          {target.kind === "add"
            ? `Add property ${SIDE[side].letter}`
            : `Replace ${target.property.street}`}
        </DialogTitle>
        <DialogDescription>
          {target.kind === "add"
            ? "Pick one of your analyses, or search a new address. A comparison holds up to five homes."
            : `Pick the home to compare in its place. It keeps the letter ${SIDE[side].letter} and colour.`}{" "}
          Changing the homes starts the comparison chat afresh.
        </DialogDescription>
      </DialogHeader>

      <ToggleGroup
        aria-label="Property from"
        size="sm"
        spacing={0}
        className="w-fit bg-muted p-0.5 dark:bg-accent"
        value={[source]}
        onValueChange={(next) => {
          const value = next[0] as Source | undefined;
          if (value) setSource(value);
        }}
      >
        {(
          [
            { value: "existing", label: "Existing analysis", icon: FileTextIcon },
            { value: "new", label: "New address", icon: MapPinIcon },
          ] as const
        ).map(({ value, label, icon: Icon }) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="px-3 text-foreground/65 hover:bg-transparent aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            <Icon data-icon="inline-start" />
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Enter takes the first result.
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (source === "existing" && reports[0]) {
              submit(reports[0].id, {
                address: reports[0].address,
                reportId: reports[0].id,
              });
            } else if (source === "new" && suggestions[0]) {
              submit(suggestions[0].id, {
                address: suggestionLabel(suggestions[0]),
                placeId: suggestions[0].id,
                sessionToken,
              });
            }
          }}
          placeholder={
            source === "existing"
              ? "Filter by street, town or name"
              : "Start typing an address"
          }
          aria-label={source === "existing" ? "Filter your analyses" : "Address"}
          autoComplete="off"
          spellCheck={false}
        />
        {(busy || (source === "new" && status === "loading")) && (
          <InputGroupAddon align="inline-end">
            <Spinner />
          </InputGroupAddon>
        )}
      </InputGroup>

      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{error}</AlertDescription>
          {billing && (
            <AlertAction>
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={<Link href={`/dashboard?billing=${billing}`} />}
              >
                See plans
              </Button>
            </AlertAction>
          )}
        </Alert>
      )}

      <div className="-mx-1 max-h-80 min-h-32 overflow-y-auto overscroll-contain">
        {source === "existing" ? (
          reports.length > 0 ? (
            <ItemGroup className="gap-0 p-1">
              {reports.map((r) => (
                <Item
                  key={r.id}
                  size="sm"
                  render={
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        submit(r.id, { address: r.address, reportId: r.id })
                      }
                    />
                  }
                  className="cursor-pointer text-left hover:bg-muted focus-visible:bg-muted disabled:cursor-default disabled:opacity-60"
                >
                  <ItemMedia className="size-8 bg-muted text-foreground/70">
                    {busy && chosen === r.id ? (
                      <Spinner />
                    ) : (
                      <FileTextIcon aria-hidden className="size-4" />
                    )}
                  </ItemMedia>
                  <ItemContent className="min-w-0 gap-0">
                    <ItemTitle className="w-full truncate">{r.title}</ItemTitle>
                    <ItemDescription className="line-clamp-1 text-xs">
                      {r.subtitle}
                    </ItemDescription>
                  </ItemContent>
                  <span className="shrink-0 text-xs text-foreground/55 tabular-nums">
                    {reportDate.format(new Date(r.createdAt))}
                  </span>
                </Item>
              ))}
            </ItemGroup>
          ) : (
            <p className="px-2 py-6 text-center text-sm text-foreground/55">
              {listLoading
                ? "Loading your analyses…"
                : existing.length === 0
                  ? "Every analysis you have is already here. Switch to New address."
                  : "No analyses match. Try a street, town or name."}
            </p>
          )
        ) : suggestions.length > 0 ? (
          <ItemGroup className="gap-0 p-1">
            {suggestions.map((s) => (
              <Item
                key={s.id}
                size="sm"
                render={
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      submit(s.id, {
                        address: suggestionLabel(s),
                        placeId: s.id,
                        sessionToken,
                      })
                    }
                  />
                }
                className="cursor-pointer text-left hover:bg-muted focus-visible:bg-muted disabled:cursor-default disabled:opacity-60"
              >
                <ItemMedia className="size-8 bg-muted text-foreground/70">
                  {busy && chosen === s.id ? (
                    <Spinner />
                  ) : (
                    <MapPinIcon aria-hidden className="size-4" />
                  )}
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle className="w-full truncate">{s.primary}</ItemTitle>
                  <ItemDescription className="line-clamp-1 text-xs">
                    {s.secondary}
                  </ItemDescription>
                </ItemContent>
              </Item>
            ))}
          </ItemGroup>
        ) : (
          <p className="px-2 py-6 text-center text-sm text-foreground/55">
            {status === "limited"
              ? "Too many searches. Wait a moment and try again."
              : status === "error"
                ? "Address search isn't responding. Try again."
                : query.trim().length < MIN_QUERY_LENGTH
                  ? "Type a street address in Canada. A new address makes a new analysis."
                  : status === "loading"
                    ? "Searching…"
                    : "No matching addresses."}
          </p>
        )}
      </div>
    </>
  );
}
