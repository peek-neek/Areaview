"use client";

import { useState, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type SavedCalculators,
  savedCalculatorsSchema,
} from "@/lib/finance/scenario";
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
}: {
  /** The calculator shown first; the full set stays one click away. */
  initialCalculator?: CalculatorId;
} = {}) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  // Read once; CalculatorsTab only uses `saved` for its first state.
  const [saved] = useState(() =>
    typeof window === "undefined" ? null : readStored(),
  );
  // The calculators' measured height at each breakpoint (stacked on
  // phones, two columns from lg), so the page doesn't jump on mount.
  if (!inBrowser) {
    return (
      <Skeleton className="h-[134rem] w-full sm:h-[113.5rem] lg:h-[77rem] xl:h-[67rem]" />
    );
  }
  return (
    <FadeIn>
      <CalculatorsTab
        storageKey={STORAGE_KEY}
        listPrice={null}
        city={null}
        province={null}
        propertyType={null}
        saved={saved}
        initialCalculator={initialCalculator}
      />
    </FadeIn>
  );
}
