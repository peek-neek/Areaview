"use client";

import { CheckIcon } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "cn";
import { ModeSwap } from "@/components/globals/travel-mode";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  type BillingInterval,
  formatCad as money,
  planFeatures,
} from "@/lib/billing";

export type PickerPlan = {
  id: "starter" | "pro";
  name: string;
  /** Null: unlimited. */
  reports: number | null;
  /** Messages per 4 hours; null is unlimited. */
  chat: number | null;
  /** Marketing, Playbook, Video, share links and leads. */
  sellerTools: boolean;
  /** New neighbourhoods (fresh map lookups) per 30 days. */
  newAreas: number;
  prices: Record<BillingInterval, number>;
};

const INTERVALS = [
  { value: "monthly", label: "Monthly", note: null },
  { value: "annual", label: "Annual", note: "2 months free" },
] as const;

/** Slides between the options instead of jumping. */
const slide = { type: "spring", bounce: 0.15, visualDuration: 0.3 } as const;

/**
 * Pick a plan (Starter / Pro) and a billing period, then one button to Stripe
 * Checkout for that choice. The plans sit side by side on every screen.
 */
export function PlanPicker({
  plans,
  initialPlan,
}: {
  plans: PickerPlan[];
  /** Preselected plan; Pro by default (the pricing page's highlight). */
  initialPlan?: PickerPlan["id"];
}) {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [planId, setPlanId] = useState<PickerPlan["id"]>(
    initialPlan && plans.some((p) => p.id === initialPlan)
      ? initialPlan
      : plans.some((p) => p.id === "pro")
        ? "pro"
        : (plans[0]?.id ?? "starter"),
  );
  const selected = plans.find((p) => p.id === planId) ?? plans[0];
  const per = interval === "monthly" ? "month" : "year";
  const indicator = `${useId()}-interval`;

  return (
    <div className="grid gap-5">
      {/* Joined like the header's Report | Chat switch; the filled
          background slides to the chosen period. */}
      <ButtonGroup aria-label="Billing period" className="justify-self-center">
        {INTERVALS.map(({ value, label, note }) => {
          const current = interval === value;
          return (
            <Button
              key={value}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={current}
              onClick={() => setInterval(value)}
              className={cn(
                "relative h-9 bg-card px-4 transition-colors duration-200 dark:bg-card dark:hover:bg-muted",
                current &&
                  "text-background hover:bg-card hover:text-background dark:hover:bg-card",
              )}
            >
              {current && (
                <motion.span
                  layoutId={indicator}
                  transition={slide}
                  aria-hidden
                  className="absolute inset-0 bg-foreground"
                />
              )}
              <span className="relative flex items-center gap-1.5">
                {label}
                {note && (
                  <span
                    className={cn(
                      "text-xs font-normal transition-colors duration-200",
                      current ? "text-background/70" : "text-emerald-700 dark:text-emerald-400",
                    )}
                  >
                    {note}
                  </span>
                )}
              </span>
            </Button>
          );
        })}
      </ButtonGroup>

      <RadioGroup
        aria-label="Plan"
        value={planId}
        onValueChange={(v) => setPlanId(v as PickerPlan["id"])}
        className="grid-cols-2 gap-3"
      >
        {plans.map((plan) => {
          const price = plan.prices[interval];
          return (
            <Item
              key={plan.id}
              variant="outline"
              render={<label />}
              className="relative cursor-pointer flex-col items-stretch gap-3 p-4 transition-colors has-data-checked:border-primary has-data-checked:bg-primary/5 sm:p-5"
            >
              {/* On the top edge, so both cards' rows line up. */}
              <Badge
                variant={plan.id === "pro" ? "default" : "secondary"}
                className="absolute -top-2.5 left-4 font-normal sm:left-5"
              >
                {plan.id === "pro" ? "For sellers" : "For buyers"}
              </Badge>
              <span className="flex items-start justify-between gap-2">
                <ItemTitle className="text-base">{plan.name}</ItemTitle>
                <RadioGroupItem value={plan.id} aria-label={plan.name} />
              </span>

              {/* The price rolls to the new period's figure. */}
              <span className="block">
                <span className="flex flex-wrap items-baseline gap-x-1">
                  <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                    <ModeSwap swapKey={`${plan.id}:${interval}`}>
                      {money(price)}
                    </ModeSwap>
                  </span>
                  <span className="text-sm text-foreground/55">
                    <ModeSwap swapKey={per}>/ {per}</ModeSwap>
                  </span>
                </span>
                <span className="mt-0.5 block h-4 text-xs text-foreground/55 tabular-nums">
                  <ModeSwap swapKey={interval}>
                    {interval === "annual"
                      ? `≈ ${money(Math.round((price / 12) * 100) / 100)} / month`
                      : "Billed monthly"}
                  </ModeSwap>
                </span>
              </span>

              <ItemContent className="gap-1.5 border-t pt-3">
                {planFeatures(plan).map((feature) => (
                  <ItemDescription
                    key={feature}
                    className="flex items-start gap-1.5 text-foreground/70"
                  >
                    <CheckIcon
                      aria-hidden
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                    />
                    {feature}
                  </ItemDescription>
                ))}
              </ItemContent>
            </Item>
          );
        })}
      </RadioGroup>

      {selected && (
        // Plain <a>: the route creates a Stripe session, so no prefetch.
        <Button
          nativeButton={false}
          render={
            <a
              href={`/billing/checkout?plan=${selected.id}&interval=${interval}`}
            />
          }
          className="h-10 w-full"
        >
          <span className="flex items-center gap-1">
            Continue with {selected.name} ·
            <ModeSwap swapKey={`${selected.id}:${interval}`}>
              {money(selected.prices[interval])} / {per}
            </ModeSwap>
          </span>
        </Button>
      )}
    </div>
  );
}
