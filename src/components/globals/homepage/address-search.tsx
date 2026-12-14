"use client";

import { useTravelMode } from "@/components/globals/travel-mode";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { useAuth } from "@clerk/nextjs";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import {
  AlertCircleIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  FileTextIcon,
  MapPinIcon,
  MapPinnedIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { cn } from "cn";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type {
  AddressCandidate,
  AddressResolution,
} from "@/server/google-places";
import { useTRPC } from "@/trpc/client";
import { startNavigationProgress } from "@/components/globals/top-progress";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Label } from "@/components/ui/label";
import {
  MAX_HOMES,
  SIDE,
  SideChip,
  type Side,
  sideAt,
} from "@/components/globals/compare/compare-shared";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LocationBanner } from "./location-banner";
import { PinDropDialog } from "./pin-drop-dialog";
import {
  type ExistingReport,
  ExistingReportDialog,
} from "./existing-report-dialog";
import {
  type Gate,
  ReportGateDialog,
  takePendingAddress,
} from "@/components/globals/dashboard/report-gate-dialog";
import type { LatLng } from "./pin-map";
import {
  type Coords,
  useUserLocation,
} from "@/components/globals/location/location-provider";
import {
  type AddressSuggestion,
  formatDistance,
  MIN_QUERY_LENGTH,
  type SuggestionStatus,
  suggestionLabel,
  useAddressSuggestions,
} from "./use-address-suggestions";

const modes = [
  {
    id: "single",
    label: "Single",
    placeholder: "Enter a property address",
  },
  {
    id: "compare",
    label: "Compare",
    placeholder: "First property address",
  },
  // {
  //   id: "bulk",
  //   label: "Bulk",
  //   placeholder: "Paste addresses, separated by semicolons",
  // },
] as const;

type Mode = (typeof modes)[number]["id"];

/**
 * Keeps the browser's own address autofill (and password managers) out of
 * the address boxes, so only our Google suggestions show. Chrome ignores
 * autocomplete="off" on address-like fields but never autofills a search
 * input.
 */
const NO_AUTOFILL = {
  type: "search",
  autoComplete: "off",
  "data-1p-ignore": true,
  "data-lpignore": "true",
  "data-form-type": "other",
} as const;

/** The address inputs; a search input's own clear button is hidden. */
const ADDRESS_INPUT_CLASS =
  "h-14 text-base placeholder:text-foreground/50 sm:h-16 md:text-base [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none";

type AddressSearchProps = {
  /**
   * Opens in Compare mode with this analysis as property A (the sidebar's
   * "Compare" on an analysis). Remount (key) to apply a new one.
   */
  compareWith?: { reportId: string; address: string } | null;
  className?: string;
  showExamples?: boolean;
  align?: "start" | "center";
};

export function AddressSearch({ className, compareWith }: AddressSearchProps) {
  const id = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>(compareWith ? "compare" : "single");
  // Set on submit until the report page loads (the browser navigates away).
  const [submitting, setSubmitting] = useState(false);
  // Back button restores this page from cache: make it usable again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const [address, setAddress] = useState("");
  // Compare mode: properties A to E (two to start, up to five), each with
  // the suggestion or analysis picked (if any).
  const [compare, setCompare] = useState<ComparePick[]>(() => [
    compareWith
      ? {
          address: compareWith.address,
          placeId: "",
          sessionToken: "",
          reportId: compareWith.reportId,
        }
      : EMPTY_PICK,
    EMPTY_PICK,
  ]);
  // A stable key per box, so removing C doesn't hand C's state to D.
  const [keys, setKeys] = useState([0, 1]);
  const [swaps, setSwaps] = useState(0);
  const [first] = compare;
  const setPick = (index: number, pick: ComparePick) =>
    setCompare((all) => all.map((p, i) => (i === index ? pick : p)));
  const samePick = (x: ComparePick, y: ComparePick) =>
    x.address.trim() !== "" &&
    (x.address.trim().toLowerCase() === y.address.trim().toLowerCase() ||
      (x.placeId !== "" && x.placeId === y.placeId) ||
      (x.reportId !== "" && x.reportId === y.reportId));
  const sameProperty = compare.some((x, i) =>
    compare.slice(i + 1).some((y) => samePick(x, y)),
  );
  const [showSame, setShowSame] = useState(false);
  const submitAddress =
    mode === "compare"
      ? compare.every((p) => p.address.trim())
        ? first.address.trim()
        : ""
      : address.trim();
  const [open, setOpen] = useState(false);
  const [placeId, setPlaceId] = useState("");
  const [pickedSessionToken, setPickedSessionToken] = useState("");
  const [sessionToken, setSessionToken] = useState<string>();
  // Typed addresses (no suggestion picked) are checked before a report is
  // made: the result decides between going ahead, "Did you mean…?" and a pin.
  const trpc = useTRPC();
  const resolve = useMutation(trpc.places.resolve.mutationOptions());
  // Plan and allowance, for gating before anything runs (the server checks
  // again). Signed-out visitors on the landing page skip this: submitting
  // takes them to sign in first.
  const { isSignedIn } = useAuth();
  const { data: billing } = useQuery({
    ...trpc.billing.status.queryOptions(),
    enabled: Boolean(isSignedIn),
    staleTime: 0,
    refetchOnMount: "always",
    retry: false,
  });
  // The agent's own reports, to compare as they are (no new report, no
  // charge). Loaded once compare mode opens. useQueries with no queries,
  // not a disabled useQuery: a disabled query still sits in the cache, and
  // when the server render reaches the sidebar's prefetched report list
  // first, HydrationBoundary won't fill an existing entry, so the sidebar's
  // useSuspenseQuery fetched it from the server without the agent's
  // cookies (UNAUTHORIZED, "Switched to client rendering").
  const reportList = useQueries({
    queries: (isSignedIn && mode === "compare" ? [null] : []).map(() =>
      trpc.report.list.queryOptions(),
    ),
  })[0]?.data;
  const existing = isSignedIn ? toReportOptions(reportList) : null;
  const [gate, setGate] = useState<Gate | null>(null);
  // Comparing two existing reports makes no new report, so it never needs
  // an allowance.
  const needsAllowance =
    mode === "single" || compare.some((p) => !p.reportId);
  // Nothing left (plan or free Basic report): the button dims, and
  // submitting explains the options.
  const outOfReports = billing?.blocked === true && needsAllowance;
  // Basic with some free analyses left, but fewer than the comparison's
  // new addresses: explained before submitting, so nothing typed is lost.
  const newAddresses = compare.filter((p) => !p.reportId).length;
  const tooFewForCompare =
    mode === "compare" &&
    billing?.reportsLeft != null &&
    billing.reportsLeft > 0 &&
    newAddresses > billing.reportsLeft;
  // Back from Stripe Checkout: put the address they'd typed back in the box.
  // Read after mount (sessionStorage doesn't exist during server rendering,
  // so a lazy initial state would mismatch on hydration).
  useEffect(() => {
    const pending = takePendingAddress();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from browser storage
    if (pending) setAddress(pending);
  }, []);
  const [resolution, setResolution] = useState<
    AddressResolution | { outcome: "error"; message: string } | null
  >(null);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinKey, setPinKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  // Set for one submit when the agent chose "Create anyway".
  const skipCheck = useRef(false);
  // Single mode: an address they've analysed before opens a choice between
  // that analysis (free) and a fresh one. The address and place last
  // cleared (nothing found, or "Start a new one") skip the lookup.
  const queryClient = useQueryClient();
  const [lookingUp, setLookingUp] = useState(false);
  const [existingReport, setExistingReport] = useState<ExistingReport | null>(
    null,
  );
  const clearedKey = useRef<string | null>(null);
  const { coords } = useUserLocation();
  // The AI copy's travel times follow the app-wide walk / car choice.
  const { mode: travelMode } = useTravelMode();
  const active = modes.find((m) => m.id === mode)!;
  const suggestionsOpen = open && mode === "single";
  const { suggestions, status } = useAddressSuggestions(address, {
    near: coords,
    sessionToken,
    enabled: suggestionsOpen,
  });

  /** Fills the form with the confirmed address and submits it. */
  const submitWith = (next: {
    address?: string;
    placeId?: string;
    pin?: LatLng;
  }) => {
    flushSync(() => {
      if (next.address) setAddress(next.address);
      setPlaceId(next.placeId ?? "");
      setPickedSessionToken("");
      setPin(next.pin ?? null);
      setResolution(null);
      setPinOpen(false);
    });
    formRef.current?.requestSubmit();
  };

  const openPin = () => {
    setPinKey((k) => k + 1);
    setPinOpen(true);
  };
  // Open the map near what was found (a street or town), else near the agent.
  const near =
    resolution && "candidates" in resolution
      ? resolution.candidates.find((c) => c.lat != null && c.lng != null)
      : undefined;
  const pinStart =
    near && resolution?.outcome !== "outside"
      ? { center: { lat: near.lat!, lng: near.lng! }, zoom: 15 }
      : coords
        ? { center: { lat: coords.lat, lng: coords.lng }, zoom: 13 }
        : null;
  const checking = resolve.isPending;
  const busy = submitting || checking || lookingUp;

  const submitControl = (
    <InputGroupButton
      type="submit"
      variant="default"
      size="icon-sm"
      aria-label={
        checking
          ? "Checking address…"
          : submitting
            ? "Creating analysis…"
            : outOfReports
              ? "No analyses left: see your options"
              : "Generate analysis"
      }
      aria-disabled={busy || outOfReports}
      className={cn(
        "size-11 shadow-lg transition-transform sm:size-12",
        busy
          ? "pointer-events-none"
          : outOfReports
            ? "opacity-40 shadow-none"
            : "hover:scale-105 active:scale-95",
      )}
    >
      {busy ? (
        <Spinner className="size-5" />
      ) : (
        <ArrowUpIcon className="size-5" />
      )}
    </InputGroupButton>
  );

  return (
    <div className={cn("w-full", className)}>
      <form
        ref={formRef}
        action={mode === "compare" ? "/compare/new" : "/reports/new"}
        method="get"
        role="search"
        aria-label="Generate a property analysis"
        aria-busy={busy}
        onSubmit={(e) => {
          // One report per submit: ignore repeats while it's being created.
          if (busy || !submitAddress) {
            e.preventDefault();
            return;
          }
          if (mode === "compare" && sameProperty) {
            e.preventDefault();
            setShowSame(true);
            return;
          }
          // Already analysed: offer to open it before anything is charged
          // (so it works with no analyses left, too).
          const key = `${submitAddress}|${placeId}`;
          if (
            mode === "single" &&
            isSignedIn &&
            !pin &&
            clearedKey.current !== key
          ) {
            e.preventDefault();
            setOpen(false);
            setLookingUp(true);
            const goOn = () => {
              clearedKey.current = key;
              formRef.current?.requestSubmit();
            };
            queryClient
              .fetchQuery({
                ...trpc.report.findExisting.queryOptions({
                  address: submitAddress,
                  placeId: placeId || undefined,
                }),
                staleTime: 0,
              })
              // A failed lookup never blocks a new analysis.
              .catch(() => null)
              .then((found) => {
                // Not busy any more before the form submits again.
                flushSync(() => setLookingUp(false));
                if (found) setExistingReport(found);
                else goOn();
              });
            return;
          }
          if (tooFewForCompare) {
            e.preventDefault();
            setGate("compareLimit");
            return;
          }
          // Plan gates come first, before the (paid) address lookup.
          if (outOfReports) {
            e.preventDefault();
            setOpen(false);
            setGate("limit");
            return;
          }
          const unchecked =
            mode === "single" && !placeId && !pin && !skipCheck.current;
          skipCheck.current = false;
          if (unchecked) {
            e.preventDefault();
            setOpen(false);
            setResolution(null);
            resolve.mutate(
              { address: address.trim() },
              {
                onSuccess: (result) => {
                  if (result.outcome === "exact") {
                    const [match] = result.candidates;
                    submitWith({
                      placeId: match.placeId,
                      address: match.formattedAddress,
                    });
                  } else {
                    setResolution(result);
                  }
                },
                onError: (error) =>
                  setResolution({
                    outcome: "error",
                    message:
                      error instanceof TRPCClientError &&
                      error.data?.code === "TOO_MANY_REQUESTS"
                        ? error.message
                        : "We couldn't check this address right now.",
                  }),
              },
            );
            return;
          }
          setSubmitting(true);
          startNavigationProgress();
        }}
      >
        <ToggleGroup
          aria-label="Analysis mode"
          spacing={1}
          value={[mode]}
          onValueChange={(value) => {
            const next = value[0] as Mode | undefined;
            if (!next) return;
            // Carry a typed address over as the first property to compare.
            if (next === "compare" && !first.address.trim()) {
              setCompare(([, ...rest]) => [
                {
                  address,
                  placeId,
                  sessionToken: placeId ? pickedSessionToken : "",
                  reportId: "",
                },
                ...rest,
              ]);
            }
            setResolution(null);
            setMode(next);
          }}
          className="relative z-10 bg-card p-1.5 pb-0"
        >
          {modes.map((m) => (
            <ToggleGroupItem
              key={m.id}
              value={m.id}
              className="relative h-auto px-3.5 py-2 text-xs text-foreground/65 hover:bg-transparent hover:text-foreground aria-pressed:bg-transparent aria-pressed:text-foreground sm:px-4 sm:text-sm"
            >
              {/* Each tab's own underline: the chosen one grows out from
                  its middle to both sides, the other shrinks back into its
                  middle (no sliding between tabs). Already there on load. */}
              <motion.span
                aria-hidden
                initial={false}
                animate={{ scaleX: m.id === mode ? 1 : 0 }}
                transition={
                  m.id === mode
                    ? { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.18, ease: "easeIn" }
                }
                className="absolute inset-x-2 bottom-0 h-0.5 origin-center bg-primary"
              />
              {m.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="travelMode" value={travelMode} />

        <div
          ref={anchorRef}
          className="-mt-px bg-card shadow-[0_24px_60px_-20px_oklch(0.2_0_0/0.35)]"
        >
          <AutoHeight className="p-2 sm:p-2.5">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {mode === "compare" ? (
                // A over B (and C to E) on one surface, like a directions
                // box: each address gets the full width, a dotted rail joins
                // the chips, and swap + submit sit on the right. Every list
                // opens under the card. dark:bg-muted is the same fill the
                // single address box gets.
                <div className="flex items-stretch dark:bg-muted">
                  {/* A in the usual report fields, B in their compare twins,
                      C to E as repeated extra… fields. */}
                  <CompareHiddenFields pick={compare[0]} prefix="" />
                  <CompareHiddenFields pick={compare[1]} prefix="compare" />
                  {compare.slice(2).map((pick, i) => (
                    <CompareHiddenFields key={i} pick={pick} prefix="extra" />
                  ))}
                  <div className="min-w-0 flex-1">
                    {compare.map((pick, i) => {
                      const side = sideAt(i);
                      return (
                        <div key={keys[i]}>
                          {i > 0 && (
                            <div className="ml-10 h-px bg-border sm:ml-11 dark:bg-foreground/10" />
                          )}
                          <div className="relative">
                            {/* The rail up to the chip above. */}
                            {i > 0 && (
                              <span
                                aria-hidden
                                className="pointer-events-none absolute bottom-[calc(50%+12px)] left-[27px] h-[33px] border-l-2 border-dotted border-foreground/25 sm:left-[31px] sm:h-[41px]"
                              />
                            )}
                            <CompareAddressField
                              id={`${id}-compare-${side}`}
                              anchorRef={anchorRef}
                              side={side}
                              label={`Property ${SIDE[side].letter} address`}
                              placeholder={
                                i === 0
                                  ? active.placeholder
                                  : i === 1
                                    ? "Second property address"
                                    : `Property ${SIDE[side].letter} address`
                              }
                              value={pick.address}
                              reportId={pick.reportId}
                              otherReportIds={compare
                                .filter((_, j) => j !== i)
                                .map((p) => p.reportId)
                                .filter(Boolean)}
                              existing={existing}
                              onPick={(next) => {
                                setShowSame(false);
                                setPick(i, next);
                              }}
                              // From the sidebar's "Compare": A is filled,
                              // so B is next.
                              autoFocus={Boolean(compareWith) && i === 1}
                              onRemove={
                                i >= 2
                                  ? () => {
                                      setShowSame(false);
                                      setCompare((all) =>
                                        all.filter((_, j) => j !== i),
                                      );
                                      setKeys((all) =>
                                        all.filter((_, j) => j !== i),
                                      );
                                    }
                                  : undefined
                              }
                              near={coords}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {/* Room for up to five homes. */}
                    {compare.length < MAX_HOMES && (
                      <>
                        <div className="ml-10 h-px bg-border sm:ml-11 dark:bg-foreground/10" />
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setCompare((all) => [...all, EMPTY_PICK]);
                            setKeys((all) => [...all, Math.max(...all) + 1]);
                          }}
                          className="h-11 w-full justify-start gap-3 rounded-none pl-4 text-sm text-foreground/60 hover:bg-transparent hover:text-foreground sm:pl-5"
                        >
                          <span className="grid size-6 place-items-center border border-dashed border-foreground/30">
                            <PlusIcon className="size-3.5" />
                          </span>
                          Add property
                          <span className="text-xs text-foreground/45 tabular-nums">
                            {compare.length}/{MAX_HOMES}
                          </span>
                        </Button>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1 pr-2 pl-2 sm:gap-2">
                    {/* Two homes: swap them. With more, each extra has its own
                        remove button instead. */}
                    {compare.length === 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Swap addresses"
                        onClick={() => {
                          setCompare(([a, b]) => [b, a]);
                          setKeys(([a, b]) => [b, a]);
                          setSwaps((n) => n + 1);
                        }}
                        className="rounded-full text-foreground/60 hover:text-foreground"
                      >
                        <motion.span
                          animate={{ rotate: swaps * 180 }}
                          transition={{
                            type: "spring",
                            bounce: 0.2,
                            visualDuration: 0.35,
                          }}
                          className="grid place-items-center"
                        >
                          <ArrowUpDownIcon />
                        </motion.span>
                      </Button>
                    )}
                    {submitControl}
                  </div>
                </div>
              ) : (
                <Autocomplete.Root<AddressSuggestion>
                  items={suggestions}
                  filter={null}
                  value={address}
                  onValueChange={(value, details) => {
                    setAddress(value);
                    if (details.reason === "item-press") {
                      const picked = suggestions.find(
                        (s) => suggestionLabel(s) === value,
                      );
                      setPlaceId(picked?.id ?? "");
                      // Place Details reuses this token to close the billing session.
                      setPickedSessionToken(sessionToken ?? "");
                      setSessionToken(undefined);
                    } else {
                      setPlaceId("");
                      setPickedSessionToken("");
                    }
                    // Editing the address drops any earlier check or pin.
                    setResolution(null);
                    setPin(null);
                  }}
                  open={suggestionsOpen}
                  onOpenChange={(next) => {
                    setOpen(next);
                    if (next) setSessionToken((t) => t ?? crypto.randomUUID());
                  }}
                  itemToStringValue={suggestionLabel}
                  openOnInputClick
                >
                  <Label htmlFor={`${id}-address`} className="sr-only">
                    Property address
                  </Label>
                  <InputGroup className="h-auto border-0 bg-card has-[[data-slot=input-group-control]:focus-visible]:ring-0">
                    <InputGroupAddon className="pl-4 sm:pl-5">
                      <MapPinIcon aria-hidden className="size-5 text-primary" />
                    </InputGroupAddon>
                    <Autocomplete.Input
                      id={`${id}-address`}
                      name="address"
                      required
                      placeholder={active.placeholder}
                      {...NO_AUTOFILL}
                      render={
                        <InputGroupInput className={ADDRESS_INPUT_CLASS} />
                      }
                    />
                    {placeId && (
                      <input type="hidden" name="placeId" value={placeId} />
                    )}
                    {pin && (
                      <>
                        <input
                          type="hidden"
                          name="lat"
                          value={pin.lat.toFixed(6)}
                        />
                        <input
                          type="hidden"
                          name="lng"
                          value={pin.lng.toFixed(6)}
                        />
                      </>
                    )}
                    {placeId && pickedSessionToken && (
                      <input
                        type="hidden"
                        name="sessionToken"
                        value={pickedSessionToken}
                      />
                    )}
                    <InputGroupAddon align="inline-end" className="pr-2">
                      {submitControl}
                    </InputGroupAddon>
                  </InputGroup>

                  <SuggestionsPopup
                    anchorRef={anchorRef}
                    suggestions={suggestions}
                    status={status}
                    nearby={Boolean(coords)}
                  />
                </Autocomplete.Root>
              )}
            </motion.div>
          </AutoHeight>
        </div>
      </form>

      {mode === "compare" && showSame && sameProperty && (
        <p
          role="alert"
          className="mt-2 bg-card px-4 py-3 text-sm text-destructive"
        >
          {compare.length === 2
            ? "These are the same property. Pick two different addresses to compare."
            : "Two of these are the same property. Pick a different address for each."}
        </p>
      )}

      <ReportGateDialog
        gate={gate}
        status={billing}
        address={mode === "compare" ? "" : address.trim()}
        newAddresses={newAddresses}
        onClose={() => setGate(null)}
      />

      {resolution && (
        <AddressCheckPanel
          resolution={resolution}
          onPick={(c) =>
            submitWith({ placeId: c.placeId, address: c.formattedAddress })
          }
          onPin={openPin}
          onCreateAnyway={() => {
            skipCheck.current = true;
            submitWith({});
          }}
          onDismiss={() => setResolution(null)}
        />
      )}

      <ExistingReportDialog
        report={existingReport}
        freeLeft={billing?.reportsLeft}
        onClose={() => setExistingReport(null)}
        onFresh={() => {
          clearedKey.current = `${submitAddress}|${placeId}`;
          flushSync(() => setExistingReport(null));
          formRef.current?.requestSubmit();
        }}
      />

      <PinDropDialog
        key={pinKey}
        open={pinOpen}
        onOpenChange={setPinOpen}
        address={address.trim()}
        start={pinStart}
        onConfirm={(p, label) => submitWith({ address: label, pin: p })}
      />

      {/* {showExamples && (
        <div
          aria-label="Example addresses"
          className={cn(
            "mt-4 flex flex-wrap gap-2",
            align === "center" && "justify-center",
          )}
        >
          {exampleAddresses.map((example) => (
            <Button
              key={example}
              variant="outline"
              size="sm"
              onClick={() => setAddress(example)}
              className="bg-card/85 px-3.5 font-normal backdrop-blur-md hover:bg-card"
            >
              {example}
            </Button>
          ))}
        </div>
      )} */}
    </div>
  );
}

/**
 * Eases its height to fit its content (single ↔ compare), instead of
 * jumping. Clips only while it moves, so shadows and focus rings show.
 */
function AutoHeight({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.borderBoxSize[0]?.blockSize ?? inner.offsetHeight),
    );
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      onAnimationStart={() => setMoving(true)}
      onAnimationComplete={() => setMoving(false)}
      className={moving ? "overflow-hidden" : undefined}
    >
      <div ref={innerRef} className={className}>
        {children}
      </div>
    </motion.div>
  );
}

/** The address suggestions dropdown, shown under `anchorRef`. */
function SuggestionsPopup({
  anchorRef,
  suggestions,
  status,
  nearby,
  toolbar,
}: {
  anchorRef: RefObject<HTMLDivElement | null>;
  suggestions: AddressSuggestion[];
  status: SuggestionStatus;
  nearby: boolean;
  /** Above the list (compare mode: the New / Existing switch). */
  toolbar?: ReactNode;
}) {
  const heading = {
    idle: `Type at least ${MIN_QUERY_LENGTH} characters to see suggestions`,
    loading: "Searching addresses…",
    limited: "Suggestions paused",
    error: "Suggestions unavailable",
    ready: nearby ? "Suggested addresses near you" : "Suggested addresses",
  }[status];

  const emptyMessage =
    status === "limited"
      ? "You've searched a lot in a short time. Suggestions will be back shortly; press Enter to search anyway."
      : status === "error"
        ? "We couldn't load suggestions. Press Enter to search for this address anyway."
        : status === "ready"
          ? "No suggestions. Press Enter and we'll look it up."
          : null;

  return (
    <Autocomplete.Portal>
      <Autocomplete.Positioner
        anchor={anchorRef}
        side="bottom"
        sideOffset={0}
        collisionAvoidance={{ side: "none" }}
        className="isolate z-50"
      >
        <Autocomplete.Popup className="flex max-h-[calc(var(--available-height)-0.75rem)] w-(--anchor-width) max-w-(--available-width) flex-col overflow-hidden bg-card text-card-foreground transition-opacity dark:bg-muted duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
          {toolbar}
          <LocationBanner className="mx-2 mt-2 w-auto shrink-0" />
          <p
            aria-live="polite"
            className={cn(
              "flex shrink-0 items-center gap-2 px-5 pt-3.5 text-xs font-medium text-foreground/65",
              status === "idle" ? "pb-4" : "pb-1",
            )}
          >
            {status === "loading" && <Spinner className="size-3.5" />}
            {heading}
          </p>
          <Autocomplete.Empty className="px-5 pt-1 pb-5 text-sm text-foreground/65 empty:hidden">
            {emptyMessage}
          </Autocomplete.Empty>
          <Autocomplete.List className="min-h-0 flex-1 scroll-py-2 overflow-y-auto overscroll-contain p-2 pt-1 data-empty:hidden">
            {(item: AddressSuggestion) => (
              <Autocomplete.Item
                key={item.id}
                value={item}
                className="flex cursor-default items-center gap-3 px-3 py-2 outline-none select-none data-highlighted:bg-muted dark:data-highlighted:bg-accent"
              >
                <span className="grid size-8 shrink-0 place-items-center bg-muted text-foreground/70 dark:bg-accent">
                  <MapPinIcon aria-hidden className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium sm:text-base">
                    {item.primary}
                  </span>
                  <span className="block truncate text-xs text-foreground/65 sm:text-sm">
                    {item.secondary}
                  </span>
                </span>
                {item.distanceMeters ? (
                  <span className="shrink-0 text-xs text-foreground/65 tabular-nums">
                    {formatDistance(item.distanceMeters)}
                  </span>
                ) : null}
              </Autocomplete.Item>
            )}
          </Autocomplete.List>
          {suggestions.length > 0 && (
            <p
              translate="no"
              className="shrink-0 px-5 pt-1 pb-3 text-right text-[11px] text-foreground/50"
            >
              Google Maps
            </p>
          )}
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  );
}

type ComparePick = {
  address: string;
  placeId: string;
  sessionToken: string;
  /** Set when the property is one of the agent's existing reports. */
  reportId: string;
};
const EMPTY_PICK: ComparePick = {
  address: "",
  placeId: "",
  sessionToken: "",
  reportId: "",
};

/** One of the agent's reports, as a choice in a compare field. */
export type ReportOption = {
  id: string;
  /** The custom name, else the street. */
  title: string;
  /** The street and town under a custom name, else the town. */
  subtitle: string;
  /** The full address: what the field shows and the form sends. */
  address: string;
  createdAt: string;
};

type ReportListItem = {
  id: string;
  name: string | null;
  inputAddress: string;
  createdAt: Date | string;
  property: { formattedAddress: string | null; city: string | null } | null;
};

/** The agent's reports as compare choices, newest first (pins don't matter here). */
export function toReportOptions(
  list: ReportListItem[] | undefined,
): ReportOption[] {
  return (
    (list ?? [])
      .map((r) => {
        const address = r.property?.formattedAddress ?? r.inputAddress;
        const [street, ...rest] = address.split(",").map((s) => s.trim());
        const place =
          r.property?.city ??
          rest
            .filter((s) => s !== "Canada")
            .slice(0, 1)
            .join(", ");
        return {
          id: r.id,
          title: r.name ?? street,
          subtitle: r.name
            ? [street, place].filter(Boolean).join(" · ")
            : place,
          address,
          createdAt: new Date(r.createdAt).toISOString(),
        };
      })
      .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
      // One per address (the newest): a pick is matched by its address.
      .filter(
        (r, i, all) =>
          all.findIndex(
            (o) => o.address.toLowerCase() === r.address.toLowerCase(),
          ) === i,
      )
  );
}

const reportDate = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
});

type CompareSource = "new" | "existing";
type CompareOption = AddressSuggestion | ({ kind: "report" } & ReportOption);
const isReport = (o: CompareOption): o is { kind: "report" } & ReportOption =>
  "kind" in o;
const optionLabel = (o: CompareOption) =>
  isReport(o) ? o.address : suggestionLabel(o);

/**
 * One property's hidden form fields in compare mode: `address`, `placeId`
 * and `sessionToken`, or with `prefix="compare"` their compare twins. With
 * `prefix="extra"` (properties C to E) every field is always sent, empty
 * when unused, so the repeated fields line up by position.
 */
function CompareHiddenFields({
  pick,
  prefix,
}: {
  pick: ComparePick;
  prefix: "" | "compare" | "extra";
}) {
  const name = (field: "address" | "placeId" | "sessionToken" | "reportId") =>
    prefix ? `${prefix}${field[0].toUpperCase()}${field.slice(1)}` : field;
  if (prefix === "extra") {
    return (
      <>
        <input type="hidden" name={name("address")} value={pick.address.trim()} />
        <input type="hidden" name={name("placeId")} value={pick.placeId} />
        <input
          type="hidden"
          name={name("sessionToken")}
          value={pick.placeId ? pick.sessionToken : ""}
        />
        <input type="hidden" name={name("reportId")} value={pick.reportId} />
      </>
    );
  }
  return (
    <>
      <input type="hidden" name={name("address")} value={pick.address.trim()} />
      {pick.placeId && (
        <input type="hidden" name={name("placeId")} value={pick.placeId} />
      )}
      {pick.placeId && pick.sessionToken && (
        <input
          type="hidden"
          name={name("sessionToken")}
          value={pick.sessionToken}
        />
      )}
      {pick.reportId && (
        <input type="hidden" name={name("reportId")} value={pick.reportId} />
      )}
    </>
  );
}

/**
 * One of the address boxes in compare mode (A to E). When signed in, its list
 * has two sources, switched at the top: a new address (suggestions; makes a
 * report) or one of the agent's existing reports (compared as it is, free).
 */
function CompareAddressField({
  id,
  anchorRef,
  side,
  label,
  placeholder,
  value,
  reportId,
  otherReportIds,
  existing,
  onPick,
  onRemove,
  autoFocus,
  near,
}: {
  id: string;
  /** The whole compare card: both lists open under it, full width. */
  anchorRef: RefObject<HTMLDivElement | null>;
  side: Side;
  label: string;
  placeholder: string;
  value: string;
  /** The existing report in this box, if one was picked. */
  reportId: string;
  /** The other boxes' reports, left out of this list. */
  otherReportIds: string[];
  /** The agent's reports; null when signed out (no Existing source). */
  existing: ReportOption[] | null;
  /** The typed address, plus the suggestion's place or report when picked. */
  onPick: (pick: ComparePick) => void;
  /** Takes this box out (properties C to E). */
  onRemove?: () => void;
  autoFocus?: boolean;
  near: Coords | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<CompareSource>("new");
  const [sessionToken, setSessionToken] = useState<string>();
  const fromExisting = source === "existing" && existing !== null;
  const { suggestions, status } = useAddressSuggestions(value, {
    near,
    sessionToken,
    enabled: open && !fromExisting,
  });
  // Typing filters the reports; a report already in the box lists them all.
  const term = reportId ? "" : value.trim().toLowerCase();
  const reports: CompareOption[] = fromExisting
    ? existing
        .filter(
          (r) =>
            !otherReportIds.includes(r.id) &&
            (!term ||
              `${r.title} ${r.subtitle} ${r.address}`
                .toLowerCase()
                .includes(term)),
        )
        .map((r) => ({ kind: "report" as const, ...r }))
    : [];
  const items: CompareOption[] = fromExisting ? reports : suggestions;

  const toolbar = existing && (
    <div className="flex shrink-0 items-center justify-between gap-3 px-3 pt-3">
      <ToggleGroup
        aria-label={`Property ${side.toUpperCase()} from`}
        size="sm"
        spacing={0}
        className="bg-muted p-0.5 dark:bg-accent"
        value={[source]}
        onValueChange={(next) => {
          const picked = next[0] as CompareSource | undefined;
          if (picked) setSource(picked);
        }}
      >
        {(
          [
            { value: "new", label: "New address", icon: MapPinIcon },
            { value: "existing", label: "Existing analysis", icon: FileTextIcon },
          ] as const
        ).map(({ value: v, label: text, icon: Icon }) => (
          <ToggleGroupItem
            key={v}
            value={v}
            // Keep focus (and the list) in the address box.
            onMouseDown={(e) => e.preventDefault()}
            className="px-3 text-foreground/65 hover:bg-transparent aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
          >
            <Icon data-icon="inline-start" />
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );

  return (
    <div className="min-w-0">
      <Autocomplete.Root<CompareOption>
        items={items}
        filter={null}
        value={value}
        onValueChange={(next, details) => {
          const picked =
            details.reason === "item-press"
              ? items.find((o) => optionLabel(o) === next)
              : undefined;
          if (picked && isReport(picked)) {
            onPick({
              address: picked.address,
              placeId: "",
              sessionToken: "",
              reportId: picked.id,
            });
          } else if (picked) {
            // Place Details reuses the token to close the billing session;
            // a pick ends it, and typing again starts a new one.
            onPick({
              address: next,
              placeId: picked.id,
              sessionToken: sessionToken ?? "",
              reportId: "",
            });
            setSessionToken(undefined);
          } else {
            onPick({
              address: next,
              placeId: "",
              sessionToken: "",
              reportId: "",
            });
          }
        }}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setSessionToken((t) => t ?? crypto.randomUUID());
        }}
        itemToStringValue={optionLabel}
        openOnInputClick
      >
        <Label htmlFor={id} className="sr-only">
          {label}
        </Label>
        <InputGroup className="h-auto border-0 bg-transparent shadow-none has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-transparent">
          <InputGroupAddon className="pl-4 sm:pl-5">
            <SideChip side={side} className="relative size-6 text-xs" />
          </InputGroupAddon>
          <Autocomplete.Input
            ref={inputRef}
            id={id}
            required
            autoFocus={autoFocus}
            placeholder={placeholder}
            {...NO_AUTOFILL}
            render={<InputGroupInput className={ADDRESS_INPUT_CLASS} />}
          />
          {reportId && (
            <InputGroupAddon align="inline-end" className="pr-3">
              {/* Hover (or focus) turns the badge into its clear button. */}
              <Badge
                variant="outline"
                render={
                  <button
                    type="button"
                    aria-label="Clear the existing analysis"
                    onClick={() => {
                      onPick(EMPTY_PICK);
                      inputRef.current?.focus();
                    }}
                  />
                }
                className="group/clear grid cursor-pointer text-foreground/70 hover:border-foreground/30 hover:text-foreground focus-visible:text-foreground"
              >
                <span className="col-start-1 row-start-1 inline-flex items-center gap-1 transition-opacity group-hover/clear:opacity-0 group-focus-visible/clear:opacity-0">
                  <FileTextIcon aria-hidden className="size-3" />
                  Existing
                </span>
                <span
                  aria-hidden
                  className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1 opacity-0 transition-opacity group-hover/clear:opacity-100 group-focus-visible/clear:opacity-100"
                >
                  <XIcon className="size-3" />
                  Clear
                </span>
              </Badge>
            </InputGroupAddon>
          )}
          {onRemove && (
            <InputGroupAddon align="inline-end" className="pr-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove property ${SIDE[side].letter}`}
                onClick={onRemove}
                className="text-foreground/50 hover:text-foreground"
              >
                <XIcon />
              </Button>
            </InputGroupAddon>
          )}
        </InputGroup>
        {fromExisting ? (
          <ReportsPopup
            anchorRef={anchorRef}
            toolbar={toolbar}
            empty={
              existing.length === 0
                ? "No analyses yet. Switch to New address to create one."
                : "No analyses match. Try a street, town or analysis name."
            }
          />
        ) : (
          <SuggestionsPopup
            anchorRef={anchorRef}
            suggestions={suggestions}
            status={status}
            nearby={Boolean(near)}
            toolbar={toolbar}
          />
        )}
      </Autocomplete.Root>
    </div>
  );
}

/**
 * A compare field's list of the agent's own reports (the Existing source),
 * shown under `anchorRef` like the address suggestions.
 */
function ReportsPopup({
  anchorRef,
  toolbar,
  empty,
}: {
  anchorRef: RefObject<HTMLDivElement | null>;
  toolbar: ReactNode;
  empty: string;
}) {
  return (
    <Autocomplete.Portal>
      <Autocomplete.Positioner
        anchor={anchorRef}
        side="bottom"
        sideOffset={0}
        collisionAvoidance={{ side: "none" }}
        className="isolate z-50"
      >
        <Autocomplete.Popup className="flex max-h-[min(28rem,calc(var(--available-height)-0.75rem))] w-(--anchor-width) max-w-(--available-width) flex-col overflow-hidden bg-card text-card-foreground transition-opacity dark:bg-muted duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
          {toolbar}
          <p className="shrink-0 px-5 pt-3.5 pb-1 text-xs font-medium text-foreground/65">
            Your analyses
          </p>
          <Autocomplete.Empty className="px-5 pt-1 pb-5 text-sm text-foreground/65 empty:hidden">
            {empty}
          </Autocomplete.Empty>
          <Autocomplete.List className="min-h-0 flex-1 scroll-py-2 overflow-y-auto overscroll-contain p-2 pt-1 data-empty:hidden">
            {(item: CompareOption) =>
              isReport(item) && (
                <Autocomplete.Item
                  key={item.id}
                  value={item}
                  className="flex cursor-default items-center gap-3 px-3 py-2 outline-none select-none data-highlighted:bg-muted dark:data-highlighted:bg-accent"
                >
                  <span className="grid size-8 shrink-0 place-items-center bg-muted text-foreground/70 dark:bg-accent">
                    <FileTextIcon aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium sm:text-base">
                      {item.title}
                    </span>
                    <span className="block truncate text-xs text-foreground/65 sm:text-sm">
                      {item.subtitle}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-foreground/65 tabular-nums">
                    {reportDate.format(new Date(item.createdAt))}
                  </span>
                </Autocomplete.Item>
              )
            }
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  );
}

const CHECK_COPY = {
  choose: {
    title: "Did you mean one of these?",
    body: "Pick the property to create its analysis.",
  },
  imprecise: {
    title: "Add a street number",
    body: "We found the area but not a specific property. Add the street number, or drop a pin for a lot without one.",
  },
  outside: {
    title: "This address is outside Canada",
    body: "Analyses cover Canadian properties only.",
  },
  none: {
    title: "We couldn't find this address",
    body: "Check the spelling and the town. For a new build or rural lot, drop a pin on the map instead.",
  },
} as const;

/**
 * Shown under the search box when a typed address isn't one clear match:
 * a "Did you mean…?" list, or a short reason with a way forward (a pin).
 */
function AddressCheckPanel({
  resolution,
  onPick,
  onPin,
  onCreateAnyway,
  onDismiss,
}: {
  resolution: AddressResolution | { outcome: "error"; message: string };
  onPick: (candidate: AddressCandidate) => void;
  onPin: () => void;
  onCreateAnyway: () => void;
  onDismiss: () => void;
}) {
  const { outcome } = resolution;
  const copy =
    outcome === "error"
      ? {
          title: resolution.message,
          body: "You can create the analysis anyway; we'll look the address up as it's built.",
        }
      : outcome === "exact"
        ? CHECK_COPY.choose
        : CHECK_COPY[outcome];
  const list =
    outcome === "choose" || outcome === "exact" ? resolution.candidates : [];
  const area =
    outcome === "imprecise" || outcome === "outside"
      ? resolution.candidates[0]
      : undefined;

  return (
    <section
      aria-live="polite"
      aria-label="Address check"
      className="mt-2 animate-in bg-card p-2 text-card-foreground shadow-[0_24px_60px_-20px_oklch(0.2_0_0/0.35)] duration-200 fade-in-0 sm:p-2.5"
    >
      <div className="flex items-start gap-3 px-3 pt-2 pb-1">
        {list.length === 0 && (
          <AlertCircleIcon
            aria-hidden
            className={cn(
              "mt-0.5 size-4 shrink-0",
              outcome === "outside" ? "text-destructive" : "text-primary",
            )}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{copy.title}</p>
          <p className="mt-0.5 text-sm text-foreground/65">
            {copy.body}
            {area && (
              <>
                {" "}
                Closest match:{" "}
                <span className="font-medium text-foreground">
                  {area.formattedAddress}
                </span>
                .
              </>
            )}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="-mt-1 -mr-2 shrink-0 text-foreground/60"
        >
          <XIcon />
        </Button>
      </div>

      {list.length > 0 && (
        <ItemGroup className="gap-0 p-1">
          {list.map((c) => (
            <Item
              key={c.placeId}
              size="sm"
              render={<button type="button" onClick={() => onPick(c)} />}
              className="cursor-pointer text-left hover:bg-muted focus-visible:bg-muted"
            >
              <ItemMedia className="size-8 bg-muted text-foreground/70">
                <MapPinIcon aria-hidden className="size-4" />
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0">
                <ItemTitle className="text-sm sm:text-base">
                  {c.primary}
                </ItemTitle>
                <ItemDescription className="line-clamp-1 text-xs sm:text-sm">
                  {c.secondary}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      )}

      {outcome !== "outside" && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-3 pt-2 pb-1.5">
          {outcome === "error" && (
            <Button variant="outline" size="sm" onClick={onCreateAnyway}>
              Create anyway
            </Button>
          )}
          <Button
            variant={outcome === "choose" ? "ghost" : "outline"}
            size="sm"
            onClick={onPin}
          >
            <MapPinnedIcon data-icon="inline-start" />
            {outcome === "choose"
              ? "Not listed? Drop a pin"
              : "Drop a pin on the map"}
          </Button>
        </div>
      )}
    </section>
  );
}
