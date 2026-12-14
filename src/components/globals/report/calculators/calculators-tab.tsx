"use client";

import type { AreaRent } from "@/lib/finance/market-rent";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRightIcon,
  BadgeDollarSignIcon,
  BuildingIcon,
  Building2Icon,
  CalculatorIcon,
  CheckIcon,
  GiftIcon,
  HandCoinsIcon,
  HouseIcon,
  LandmarkIcon,
  PiggyBankIcon,
  RulerIcon,
  type LucideIcon,
  ReceiptTextIcon,
  RefreshCcwIcon,
  RotateCcwIcon,
  ScaleIcon,
  TrendingDownIcon,
  WalletCardsIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CalcAccentContext,
  CalcTitleContext,
  CalcToolbarContext,
} from "./calc-ui";
import { CalcExportButton } from "./calc-export";
import { roundTo } from "@/lib/finance/defaults";
import { SECTION_KEYS } from "@/lib/report-sections";
import { minDownPayment } from "@/lib/finance/mortgage";
import { RULES_CHECKED } from "@/lib/finance/ontario-rules";
import {
  type CalculatorInputs,
  defaultInputs,
  mergeInputs,
  type PurchaseState,
  type SavedCalculators,
} from "@/lib/finance/scenario";
import { useTRPC } from "@/trpc/client";
import { errorText, notify } from "@/lib/notify";
import { AffordabilityCalculator } from "./affordability-calculator";
import { BridgeCalculator } from "./bridge-calculator";
import { ClosingCostsCalculator } from "./closing-costs-calculator";
import { CommissionCalculator } from "./commission-calculator";
import { DownPaymentCalculator } from "./down-payment-calculator";
import { FirstTimeBuyerCalculator } from "./first-time-buyer-calculator";
import { LandTransferCalculator } from "./land-transfer-calculator";
import { MortgageCalculator } from "./mortgage-calculator";
import { OwnershipCalculator } from "./ownership-calculator";
import { PrepaymentCalculator } from "./prepayment-calculator";
import { PropertyTaxCalculator } from "./property-tax-calculator";
import { RefinanceCalculator } from "./refinance-calculator";
import { RentVsBuyCalculator } from "./rent-vs-buy-calculator";
import { RentalCalculator } from "./rental-calculator";
import { SellerNetCalculator } from "./seller-net-calculator";
import { PricePerSqFtCalculator } from "./price-per-sqft-calculator";
import { CondoFeeCalculator } from "./condo-fee-calculator";
import type { CondoFeeCover } from "@/lib/condo-fee";

// The input types live with the shared scenario module (tab, saved
// inputs, PDF and chat all use one shape); re-exported for the screens.
export type {
  AffordState,
  BridgeState,
  ClosingState,
  CommissionState,
  DownState,
  OwnershipState,
  PrepayState,
  PurchaseState,
  RefiState,
  RentalState,
  RentVsBuyState,
  SellerState,
  SizeState,
  TaxState,
} from "@/lib/finance/scenario";

/** Inputs autosave this long after the last change. */
const SAVE_DELAY_MS = 800;

type Calc = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

/** Grouped like the questions clients ask: buying, owning, selling… */
const GROUPS = [
  {
    label: "Buying",
    color: "#2563eb",
    items: [
      {
        id: "payment",
        label: "Payment",
        description: "Mortgage payments, insurance and interest over time",
        icon: CalculatorIcon,
      },
      {
        id: "downPayment",
        label: "Down payment",
        description: "The minimum, your options and how long to save",
        icon: PiggyBankIcon,
      },
      {
        id: "pricePerSqFt",
        label: "Price per sq ft",
        description: "Price per square foot, next to nearby homes",
        icon: RulerIcon,
      },
      {
        id: "condoFee",
        label: "Condo fee",
        description: "The fee per square foot, and what it covers",
        icon: Building2Icon,
      },
      {
        id: "affordability",
        label: "Affordability",
        description: "The most a buyer qualifies for under the stress test",
        icon: HandCoinsIcon,
      },
      {
        id: "closing",
        label: "Closing costs",
        description: "Cash needed on closing day",
        icon: ReceiptTextIcon,
      },
      {
        id: "landTransfer",
        label: "Land transfer tax",
        description:
          "Every province's transfer tax, with first-time buyer relief",
        icon: LandmarkIcon,
      },
      {
        id: "firstTimeBuyer",
        label: "First-time buyer",
        description: "Rebates, tax credits and tax-free savings for buyers",
        icon: GiftIcon,
      },
    ],
  },
  {
    label: "Owning",
    color: "#0f766e",
    items: [
      {
        id: "ownership",
        label: "Monthly cost",
        description: "Everything it costs to own each month",
        icon: WalletCardsIcon,
      },
      {
        id: "propertyTax",
        label: "Property tax",
        description: "Ontario municipal rates; a typical rate elsewhere",
        icon: BuildingIcon,
      },
      {
        id: "prepayment",
        label: "Prepayment",
        description: "Interest and years saved by paying extra",
        icon: TrendingDownIcon,
      },
      {
        id: "refinance",
        label: "Renewal",
        description: "Renewal or refinance: savings, penalty and break-even",
        icon: RefreshCcwIcon,
      },
    ],
  },
  {
    label: "Selling",
    color: "#ea580c",
    items: [
      {
        id: "sellerNet",
        label: "Net sheet",
        description: "What the seller walks away with",
        icon: HouseIcon,
      },
      {
        id: "bridge",
        label: "Bridge",
        description: "The cost of buying before selling",
        icon: ArrowLeftRightIcon,
      },
    ],
  },
  {
    label: "Investing",
    color: "#7c3aed",
    items: [
      {
        id: "rental",
        label: "Rental",
        description: "Cash flow, cap rate and returns on a rental",
        icon: BuildingIcon,
      },
      {
        id: "rentVsBuy",
        label: "Rent vs buy",
        description: "Net worth from buying versus renting over time",
        icon: ScaleIcon,
      },
    ],
  },
  {
    label: "Agent",
    color: "#65a30d",
    items: [
      {
        id: "commission",
        label: "Commission",
        description: "Your take-home after splits and fees",
        icon: BadgeDollarSignIcon,
      },
    ],
  },
] as const satisfies readonly {
  label: string;
  color: string;
  items: readonly Calc[];
}[];
export type CalculatorId = (typeof GROUPS)[number]["items"][number]["id"];
const ALL: readonly (Calc & { color: string; group: string })[] =
  GROUPS.flatMap((g) =>
    g.items.map((i) => ({ ...i, color: g.color, group: g.label })),
  );

/**
 * Property calculators, prefilled from the report: the list price, the
 * city (Toronto's municipal tax, the 2025 property tax rate) and the
 * property type (condo costs, single-family tax bands). Inputs persist
 * while switching calculators.
 */
export function CalculatorsTab({
  reportId,
  storageKey,
  listPrice,
  city,
  province,
  propertyType,
  rent = null,
  areaRent = null,
  squareFeet = null,
  condoFee = null,
  condoFeeIncludes = null,
  sellerTools = true,
  saved,
  initialCalculator = "payment",
  address,
  focus = null,
}: {
  /** The report to autosave to; omitted on the standalone page. */
  reportId?: string;
  /** Standalone page: autosave to this localStorage key instead. */
  storageKey?: string;
  listPrice: number | null;
  city: string | null;
  province: string | null;
  propertyType: string | null;
  /** CMHC's typical rent for the home's area and size (rental calculators start from it). */
  rent?: number | null;
  /** The same CMHC figure with where it's from, shown under the rent fields (houses too). */
  areaRent?: AreaRent | null;
  /** The home's living area from its details. */
  squareFeet?: number | null;
  /** The home's monthly condo fee from its details. */
  condoFee?: number | null;
  /** What that fee covers, from its details. */
  condoFeeIncludes?: readonly CondoFeeCover[] | null;
  /**
   * The seller's calculators (Net sheet, Bridge, Commission): Pro in a
   * report; always on the public tool pages.
   */
  sellerTools?: boolean;
  /** Inputs saved on this report earlier (merged over the defaults). */
  saved: SavedCalculators | null;
  /** The calculator shown first (the public tool pages each open on theirs). */
  initialCalculator?: CalculatorId;
  /** Another part of the report asked for this calculator (a new object each time). */
  focus?: { id: CalculatorId } | null;
  /** The home's address, for the downloaded image's header. */
  address?: string | null;
}) {
  const context = { listPrice, city, province, propertyType, rent, squareFeet, condoFee };
  const [active, setActive] = useState<CalculatorId>(focus?.id ?? initialCalculator);
  // Without Pro, no Selling or Agent group (selling is Pro).
  const groups = sellerTools
    ? GROUPS
    : GROUPS.filter((g) => g.label !== "Selling" && g.label !== "Agent");
  if (!groups.some((g) => g.items.some((i) => i.id === active))) setActive("payment");
  // A request while the tab is already open: switch to it.
  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focus) setActive(focus.id);
  }
  // Start from the defaults with any saved changes laid over them.
  const [start] = useState(() => mergeInputs(defaultInputs(context), saved));
  const [purchase, setPurchaseState] = useState(start.purchase);
  const [afford, setAffordState] = useState(start.afford);
  const [refi, setRefiState] = useState(start.refi);
  const [closing, setClosingState] = useState(start.closing);
  const [seller, setSellerState] = useState(start.seller);
  const [comm, setCommState] = useState(start.comm);
  const [own, setOwnState] = useState(start.own);
  const [rental, setRentalState] = useState(start.rental);
  const [rvb, setRvbState] = useState(start.rvb);
  const [prepay, setPrepayState] = useState(start.prepay);
  const [bridge, setBridgeState] = useState(start.bridge);
  const [tax, setTaxState] = useState(start.tax);
  const [down, setDownState] = useState(start.down);
  const [size, setSizeState] = useState(start.size);

  // Autosave: the agent's figures persist on the report and feed the PDF
  // and the chat. Only edits mark the inputs dirty (not the first render).
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { mutate: saveInputs, isPending: saving } = useMutation(
    trpc.report.saveCalculators.mutationOptions({
      // Into the cached report too, so what reads the figures (the monthly
      // estimate beside the price) updates without a refetch.
      onSuccess: (r, vars) => {
        const key = trpc.report.byId.queryKey({ id: vars.id });
        const data = { ...vars.inputs, savedAt: r.savedAt };
        let found = false;
        queryClient.setQueryData(key, (old) => {
          if (!old) return old;
          found = old.sections.some((s) => s.key === SECTION_KEYS.calculators);
          return found
            ? {
                ...old,
                sections: old.sections.map((s) =>
                  s.key === SECTION_KEYS.calculators ? { ...s, data } : s,
                ),
              }
            : old;
        });
        // First save on this report: no row to update, so fetch it.
        if (!found) void queryClient.invalidateQueries({ queryKey: key });
      },
      onError: (error) =>
        notify.error("Couldn't save your figures", {
          id: `calculators:${reportId}`,
          description: errorText(error),
        }),
    }),
  );
  const dirty = useRef(false);
  const captureRef = useRef<HTMLDivElement>(null);
  const [savedAt, setSavedAt] = useState<string | null>(saved?.savedAt ?? null);
  useEffect(() => {
    if (!dirty.current || (!reportId && !storageKey)) return;
    const timer = setTimeout(() => {
      dirty.current = false;
      const inputs = {
        purchase,
        afford,
        refi,
        closing,
        seller,
        comm,
        own,
        rental,
        rvb,
        prepay,
        bridge,
        tax,
        down,
        size,
      };
      if (reportId) {
        saveInputs(
          { id: reportId, inputs },
          { onSuccess: (r) => setSavedAt(r.savedAt) },
        );
      } else if (storageKey) {
        const at = new Date().toISOString();
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({ ...inputs, savedAt: at }),
          );
          setSavedAt(at);
        } catch {
          // Storage blocked or full: the figures still work, just unsaved.
        }
      }
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [
    reportId,
    storageKey,
    saveInputs,
    purchase,
    afford,
    refi,
    closing,
    seller,
    comm,
    own,
    rental,
    rvb,
    prepay,
    bridge,
    tax,
    down,
    size,
  ]);

  const setAll = (inputs: CalculatorInputs) => {
    setPurchaseState(inputs.purchase);
    setAffordState(inputs.afford);
    setRefiState(inputs.refi);
    setClosingState(inputs.closing);
    setSellerState(inputs.seller);
    setCommState(inputs.comm);
    setOwnState(inputs.own);
    setRentalState(inputs.rental);
    setRvbState(inputs.rvb);
    setPrepayState(inputs.prepay);
    setBridgeState(inputs.bridge);
    setTaxState(inputs.tax);
    setDownState(inputs.down);
    setSizeState(inputs.size);
  };
  /** Back to the defaults for this report, and clear what's saved. */
  const resetAll = () => {
    dirty.current = false;
    setAll(defaultInputs(context));
    if (!reportId) {
      if (storageKey) {
        try {
          localStorage.removeItem(storageKey);
        } catch {}
      }
      setSavedAt(null);
      return;
    }
    saveInputs(
      { id: reportId, inputs: {} },
      { onSuccess: () => setSavedAt(null) },
    );
  };

  // Follow the list price: when it's added or changed in the home details,
  // every price moves with it (the down payment keeps its share, or the
  // minimum; balances keep their share of the value). Without one, the
  // example stays.
  const withPrice = (p: number) => (s: PurchaseState) => {
    const atMinimum = Math.abs(s.downPayment - minDownPayment(s.price)) < 1;
    const share = s.price > 0 ? s.downPayment / s.price : 0.2;
    return {
      ...s,
      price: p,
      downPayment: atMinimum
        ? Math.ceil(minDownPayment(p))
        : roundTo(p * share, 100),
    };
  };
  const scale = (value: number, from: number, to: number, fallback: number) =>
    roundTo(to * (from > 0 ? value / from : fallback), 1_000);
  const applyListPrice = () => {
    if (listPrice == null) return;
    const p = listPrice;
    setPurchaseState(withPrice(p));
    setRefiState((s) => ({
      ...s,
      homeValue: p,
      balance: scale(s.balance, s.homeValue, p, 0.6),
    }));
    setSellerState((s) => ({
      ...s,
      salePrice: p,
      mortgageBalance: scale(s.mortgageBalance, s.salePrice, p, 0.4),
    }));
    setCommState((s) => ({ ...s, salePrice: p }));
    setRentalState((s) => ({
      ...s,
      price: p,
      downPayment: scale(s.downPayment, s.price, p, 0.2),
    }));
  };
  // Adjusting state during render (not in an effect): React's pattern for
  // reacting to a changed prop without a flash of the old numbers.
  const [syncedListPrice, setSyncedListPrice] = useState(listPrice);
  if (listPrice !== syncedListPrice) {
    setSyncedListPrice(listPrice);
    applyListPrice();
  }

  const patch =
    <T,>(setter: React.Dispatch<React.SetStateAction<T>>) =>
    (p: Partial<T>) => {
      dirty.current = true;
      setter((s) => ({ ...s, ...p }));
    };
  const priceProps = {
    listPrice,
    // A click: the agent's choice, so it's saved too.
    onUseListPrice: () => {
      dirty.current = true;
      applyListPrice();
    },
  };
  const current = ALL.find((c) => c.id === active)!;
  // Icon buttons in the inputs card's header: saved state, download, reset.
  const savedLabel = saving
    ? "Saving…"
    : reportId
      ? "Saved to this analysis, used in the PDF and chat"
      : "Saved in this browser";
  const toolbar = (
    <>
      {(saving || savedAt) && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                role="status"
                aria-label={savedLabel}
                className="grid size-7 place-items-center text-foreground/50"
              />
            }
          >
            {saving ? (
              <Spinner className="size-3.5" />
            ) : (
              <CheckIcon aria-hidden className="size-3.5 text-emerald-600" />
            )}
          </TooltipTrigger>
          <TooltipContent>{savedLabel}</TooltipContent>
        </Tooltip>
      )}
      <CalcExportButton
        target={captureRef}
        title={current.label}
        group={current.group}
        color={current.color}
        icon={current.icon}
        address={address}
      />
      {/* Standalone: nothing is saved, so reset is always on offer. */}
      {(savedAt || !reportId) && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={resetAll}
                disabled={saving}
                aria-label="Reset to defaults"
              />
            }
          >
            <RotateCcwIcon />
          </TooltipTrigger>
          <TooltipContent>Reset to defaults</TooltipContent>
        </Tooltip>
      )}
    </>
  );

  return (
    <div className="space-y-4">
      {/* Same control as the header's Report | Chat and travel modes:
          one segmented switch per group, the active one filled. A switch
          wider than the screen (phones) scrolls sideways within its own
          width, like the tab bar, instead of widening the page. */}
      <nav aria-label="Calculators" className="flex flex-wrap gap-x-5 gap-y-3">
        {groups.map((g) => {
          const ids: readonly string[] = g.items.map((i) => i.id);
          return (
            <div key={g.label} className="max-w-full min-w-0 space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-foreground/50 uppercase">
                <span
                  aria-hidden
                  className="size-2"
                  style={{ backgroundColor: g.color }}
                />
                {g.label}
              </p>
              <ToggleGroup
                aria-label={`${g.label} calculators`}
                value={ids.includes(active) ? [active] : []}
                onValueChange={(value) => {
                  const next = value[0] as CalculatorId | undefined;
                  if (next) setActive(next);
                }}
                variant="outline"
                size="sm"
                spacing={0}
                // py-1/-my-1: room for the focus ring inside the scroller.
                className="-my-1 max-w-full scroll-fade-x no-scrollbar overflow-x-auto overscroll-x-contain py-1"
              >
                {g.items.map((c) => {
                  const on = active === c.id;
                  return (
                    <ToggleGroupItem
                      key={c.id}
                      value={c.id}
                      aria-label={c.label}
                      className="h-9 gap-2 bg-card pr-3 pl-1.5 data-pressed:text-white"
                      style={
                        on
                          ? { backgroundColor: g.color, borderColor: g.color }
                          : undefined
                      }
                    >
                      <span
                        aria-hidden
                        className="grid size-6 place-items-center"
                        style={
                          on
                            ? {
                                backgroundColor: "rgb(255 255 255 / 0.18)",
                                color: "#fff",
                              }
                            : {
                                backgroundColor: `color-mix(in oklch, ${g.color} 12%, transparent)`,
                                color: g.color,
                              }
                        }
                      >
                        <c.icon className="size-3.5" />
                      </span>
                      {c.label}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>
            </div>
          );
        })}
      </nav>

      <div ref={captureRef}>
        <CalcToolbarContext.Provider value={toolbar}>
          <CalcAccentContext.Provider value={current.color}>
          <CalcTitleContext.Provider value={current}>
            {active === "payment" && (
              <MortgageCalculator
                state={purchase}
                set={patch(setPurchaseState)}
                {...priceProps}
              />
            )}
            {active === "downPayment" && (
              <DownPaymentCalculator
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                state={down}
                set={patch(setDownState)}
                {...priceProps}
              />
            )}
            {active === "pricePerSqFt" && (
              <PricePerSqFtCalculator
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                state={size}
                set={patch(setSizeState)}
                homeSquareFeet={squareFeet}
                {...priceProps}
              />
            )}
            {active === "condoFee" && (
              <CondoFeeCalculator
                purchase={purchase}
                afford={afford}
                setAfford={patch(setAffordState)}
                size={size}
                setSize={patch(setSizeState)}
                homeCovers={condoFeeIncludes}
              />
            )}
            {active === "affordability" && (
              <AffordabilityCalculator
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                state={afford}
                set={patch(setAffordState)}
                listPrice={listPrice}
              />
            )}
            {active === "closing" && (
              <ClosingCostsCalculator
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                state={closing}
                set={patch(setClosingState)}
                {...priceProps}
              />
            )}
            {active === "landTransfer" && (
              <LandTransferCalculator
                state={purchase}
                set={patch(setPurchaseState)}
                city={city}
                {...priceProps}
              />
            )}
            {active === "firstTimeBuyer" && (
              <FirstTimeBuyerCalculator
                state={purchase}
                set={patch(setPurchaseState)}
                {...priceProps}
              />
            )}
            {active === "ownership" && (
              <OwnershipCalculator
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                afford={afford}
                setAfford={patch(setAffordState)}
                state={own}
                set={patch(setOwnState)}
                {...priceProps}
              />
            )}
            {active === "propertyTax" && (
              <PropertyTaxCalculator
                state={tax}
                set={patch(setTaxState)}
                price={purchase.price}
                province={purchase.province}
              />
            )}
            {active === "prepayment" && (
              <PrepaymentCalculator
                state={prepay}
                set={patch(setPrepayState)}
              />
            )}
            {active === "refinance" && (
              <RefinanceCalculator
                state={refi}
                set={patch(setRefiState)}
                {...priceProps}
              />
            )}
            {active === "sellerNet" && (
              <SellerNetCalculator
                state={seller}
                set={patch(setSellerState)}
                province={purchase.province}
                {...priceProps}
              />
            )}
            {active === "bridge" && (
              <BridgeCalculator
                state={bridge}
                set={patch(setBridgeState)}
                province={purchase.province}
              />
            )}
            {active === "rental" && (
              <RentalCalculator
                areaRent={areaRent}
                state={rental}
                set={patch(setRentalState)}
                province={purchase.province}
                {...priceProps}
              />
            )}
            {active === "rentVsBuy" && (
              <RentVsBuyCalculator
                areaRent={areaRent}
                purchase={purchase}
                setPurchase={patch(setPurchaseState)}
                state={rvb}
                set={patch(setRvbState)}
                taxRate={afford.taxRate}
                {...priceProps}
              />
            )}
            {active === "commission" && (
              <CommissionCalculator
                province={purchase.province}
                state={comm}
                set={patch(setCommState)}
                {...priceProps}
              />
            )}
          </CalcTitleContext.Provider>
          </CalcAccentContext.Provider>
        </CalcToolbarContext.Provider>
      </div>

      <p className="text-xs text-foreground/50">
        Estimates for discussion, not financial or legal advice. Provincial and
        federal rules last checked {RULES_CHECKED}; Ontario property tax rates
        from the BMA 2025 Municipal Study (elsewhere a typical provincial rate);
        posted and prime rates from the Bank of Canada; typical costs are
        starting points to adjust. Lenders, insurers and
        lawyers confirm the final figures.
      </p>
    </div>
  );
}
