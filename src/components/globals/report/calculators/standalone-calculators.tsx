"use client";

import { useState, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type SavedCalculators,
  savedCalculatorsSchema,
} from "@/lib/finance/scenario";
import { propertyTaxRateFor } from "@/lib/finance/property-tax-rates";
import type { Province } from "@/lib/finance/provinces";
import { CalcFitContext } from "./calc-ui";
import { type CalculatorId, CalculatorsTab } from "./calculators-tab";
import { FadeIn } from "@/components/globals/fade-in";

/** Bump the suffix if the stored shape ever changes incompatibly. */
const STORAGE_KEY = "calculators:standalone:v1";

/** This browser's figures, if any and still valid; null otherwise. */
function readStored(): SavedCalculators | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = savedCalculatorsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const subscribe = () => () => {};

/**
 * The calculators with no report behind them: figures autosave to this
 * browser. Server render and hydration show a skeleton, so the stored
 * figures appear without a flash of the example ones.
 */
export function StandaloneCalculators({
  initialCalculator,
  place,
  fit = false,
}: {
  /** The calculator shown first; the full set stays one click away. */
  initialCalculator?: CalculatorId;
  /**
   * Opens on this province (and Toronto or Montréal), over saved figures.
   * `municipality` (an Ontario city on file) also sets its property tax rate.
   */
  place?: { province: Province; city?: "toronto" | "montreal"; municipality?: string };
  /** Inputs and results on one screen (the free calculator pages). */
  fit?: boolean;
} = {}) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  // Read once; CalculatorsTab only uses `saved` for its first state.
  const [saved] = useState(() => {
    const stored = typeof window === "undefined" ? null : readStored();
    if (!place) return stored;
    const cityTax =
      place.province === "ON" ? propertyTaxRateFor(place.municipality) : null;
    // A province page: its place wins over whatever was saved last.
    return {
      ...stored,
      purchase: {
        ...stored?.purchase,
        province: place.province,
        toronto: place.city === "toronto",
        montreal: place.city === "montreal",
      },
      // A city page: its 2025 property tax rate wins too.
      ...(cityTax && {
        afford: { ...stored?.afford, taxRate: cityTax.rate },
        tax: { ...stored?.tax, municipality: cityTax.name },
      }),
    } satisfies SavedCalculators;
  });
  // The calculators' measured height at each breakpoint (stacked on
  // phones, two columns from lg), so the page doesn't jump on mount.
  if (!inBrowser) {
    return (
      <Skeleton className="h-[134rem] w-full sm:h-[113.5rem] lg:h-[77rem] xl:h-[67rem]" />
    );
  }
  return (
    <FadeIn>
      <CalcFitContext.Provider value={fit}>
      <CalculatorsTab
        storageKey={STORAGE_KEY}
        listPrice={null}
        city={null}
        province={null}
        propertyType={null}
        saved={saved}
        initialCalculator={initialCalculator}
      />
      </CalcFitContext.Provider>
    </FadeIn>
  );
}
