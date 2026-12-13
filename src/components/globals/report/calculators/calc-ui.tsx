"use client";

import { cn } from "cn";
import { EXPORT_HIDE } from "./calc-export";
import {
  AlertTriangleIcon,
  InfoIcon,
  type LucideIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import { createContext, useContext, useEffect, useId, useState } from "react";
import { Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { SegmentedChoice } from "@/components/globals/option-tiles";
import { IconTile } from "../dash-card";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { WIDGET } from "../widget-styles";

/** The open calculator's group colour, set by the tab around it. */
export const CalcAccentContext = createContext("#2563eb");
const useAccent = () => useContext(CalcAccentContext);
const tintOf = (color: string, percent: number) =>
  `color-mix(in oklch, ${color} ${percent}%, transparent)`;

/** Stat tiles cycle through these, so neighbours never look alike. */
const STAT_COLORS = [
  "#2563eb",
  "#0f766e",
  "#7c3aed",
  "#ea580c",
  "#db2777",
  "#65a30d",
];

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const cad0 = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});
const cad2 = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "$1,234" (or "$1,234.56" with cents). */
export const money = (v: number, cents = false) =>
  (cents ? cad2 : cad0).format(Number.isFinite(v) ? v : 0);

/** 0.0429 → "4.29%". */
export const pct = (v: number, digits = 2) =>
  `${(v * 100)
    .toFixed(digits)
    .replace(/(\.\d*?)0+$/, "$1")
    .replace(/\.$/, "")}%`;

export const years = (v: number) => {
  const whole = Math.floor(v);
  const months = Math.round((v - whole) * 12);
  if (months === 12) return `${whole + 1} years`;
  return months
    ? `${whole} yr ${months} mo`
    : `${whole} year${whole === 1 ? "" : "s"}`;
};

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

/**
 * A number field that keeps what the agent types (no reformatting while
 * typing), shows thousands separators otherwise, and reports a number.
 */
function NumberInput({
  id,
  value,
  onChange,
  decimals,
  prefix,
  suffix,
  min = 0,
  max,
  ariaInvalid,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  decimals: number;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  ariaInvalid?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown =
    draft ??
    value.toLocaleString("en-CA", {
      maximumFractionDigits: decimals,
      useGrouping: decimals === 0,
    });
  return (
    <InputGroup className="h-10 bg-card">
      {prefix ? (
        <InputGroupAddon>
          <InputGroupText>{prefix}</InputGroupText>
        </InputGroupAddon>
      ) : null}
      <InputGroupInput
        id={id}
        inputMode={decimals ? "decimal" : "numeric"}
        value={shown}
        aria-invalid={ariaInvalid || undefined}
        onFocus={() => setDraft(String(value))}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9.]/g, "");
          setDraft(raw);
          const n = Number(raw);
          if (raw !== "" && Number.isFinite(n)) {
            onChange(Math.min(max ?? Infinity, Math.max(min, n)));
          } else if (raw === "") {
            onChange(min);
          }
        }}
        className="tabular-nums"
      />
      {suffix ? (
        <InputGroupAddon align="inline-end">
          <InputGroupText>{suffix}</InputGroupText>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}

/**
 * Under a price field: says it follows the list price, or (after a manual
 * edit) shows the list price with a one-click way back to it.
 */
/** Under a rent field: CMHC's average for the area, with a way to use it. */
export function AreaRentHint({
  value,
  areaRent,
  onUse,
  fallback,
}: {
  value: number;
  areaRent: { rent: number; source: string } | null | undefined;
  onUse: (rent: number) => void;
  fallback?: React.ReactNode;
}) {
  if (!areaRent) return <>{fallback}</>;
  return (
    <>
      CMHC {areaRent.source}: {money(areaRent.rent)}.
      {Math.round(value) !== areaRent.rent && (
        <>
          {" "}
          <Button
            variant="link"
            onClick={() => onUse(areaRent.rent)}
            className="h-auto p-0 text-xs font-medium"
          >
            Use it
          </Button>
        </>
      )}
    </>
  );
}

export function ListPriceHint({
  value,
  listPrice,
  onUse,
}: {
  value: number;
  listPrice: number | null;
  onUse: () => void;
}) {
  if (listPrice == null) return null;
  if (Math.round(value) === Math.round(listPrice)) {
    return <>From the list price in the home details.</>;
  }
  return (
    <>
      List price is {money(listPrice)}.{" "}
      <Button
        variant="link"
        onClick={onUse}
        className="h-auto p-0 text-xs font-medium"
      >
        Use list price
      </Button>
    </>
  );
}

export function MoneyField({
  label,
  value,
  onChange,
  hint,
  invalid,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: React.ReactNode;
  invalid?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NumberInput
        id={id}
        value={value}
        onChange={onChange}
        decimals={0}
        prefix="$"
        ariaInvalid={invalid}
      />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

/** A plain number with a unit after it ("sq ft"). */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  hint,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  hint?: React.ReactNode;
  max?: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NumberInput id={id} value={value} onChange={onChange} decimals={0} suffix={suffix} max={max} />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

/** Percent field: shows 4.29, stores 0.0429. */
export function PercentField({
  label,
  value,
  onChange,
  hint,
  max = 25,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: React.ReactNode;
  max?: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NumberInput
        id={id}
        value={Math.round(value * 100_000) / 1_000}
        onChange={(v) => onChange(v / 100)}
        decimals={3}
        suffix="%"
        max={max}
      />
      {hint ? <FieldDescription className="empty:hidden">{hint}</FieldDescription> : null}
    </Field>
  );
}

export function SelectField<T extends string | number>({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  hint?: React.ReactNode;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        className="w-full [&>select]:h-10 [&>select]:bg-card"
        value={String(value)}
        onChange={(e) => {
          const picked = options.find(
            (o) => String(o.value) === e.target.value,
          );
          if (picked) onChange(picked.value);
        }}
      >
        {options.map((o) => (
          <NativeSelectOption
            key={String(o.value)}
            value={String(o.value)}
            disabled={o.disabled}
          >
            {o.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

export function SwitchField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <Field
      orientation="horizontal"
      className="items-start justify-between gap-4"
    >
      <div className="space-y-0.5">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description ? (
          <FieldDescription>{description}</FieldDescription>
        ) : null}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="mt-0.5"
      />
    </Field>
  );
}

/** Two or three exclusive choices as a sliding segmented switch. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel id={id}>{label}</FieldLabel>
      <SegmentedChoice
        labelledBy={id}
        options={options.map((o) => ({ id: o.value, label: o.label }))}
        value={value}
        onChange={onChange}
      />
    </Field>
  );
}

// ---------------------------------------------------------------------------
// Layout and results
// ---------------------------------------------------------------------------

/** Icon buttons for the inputs panel's header (download, reset, saved state). */
export const CalcToolbarContext = createContext<React.ReactNode>(null);

/**
 * Fit mode (the free calculator pages): on a laptop or desktop the inputs
 * and every result share one screen, so changing a figure never means
 * scrolling to find its effect. Off inside reports, where the calculators
 * sit in a longer page.
 */
export const CalcFitContext = createContext(false);

/** The open calculator's name and icon, for the top of the inputs card. */
export const CalcTitleContext = createContext<{
  label: string;
  icon: LucideIcon;
} | null>(null);

/** True on the free calculator pages, where everything fits one screen. */
export const useCalcFit = () => useContext(CalcFitContext);
/** The fit-mode workspace, for the phone summary bar to watch. */
const CalcWorkspaceContext = createContext<HTMLElement | null>(null);

/** Below the site header (h-16), with a little air. */
const HEADER_OFFSET = 80;

/** Inputs on the left, results on the right (stacked on small screens). */
export function CalcLayout({
  inputs,
  results,
}: {
  inputs: React.ReactNode;
  results: React.ReactNode;
}) {
  const accent = useAccent();
  const toolbar = useContext(CalcToolbarContext);
  const fit = useContext(CalcFitContext);
  const title = useContext(CalcTitleContext);
  const lenis = useLenis();
  const [workspace, setWorkspace] = useState<HTMLElement | null>(null);

  // The first field someone uses brings the whole workspace on screen, once:
  // after that, inputs and results stay put while they type.
  const bringIntoView = () => {
    if (!fit || !workspace || !window.matchMedia("(min-width: 1024px)").matches)
      return;
    const r = workspace.getBoundingClientRect();
    if (r.top >= HEADER_OFFSET - 24 && r.bottom <= window.innerHeight + 2) return;
    const top = window.scrollY + r.top - HEADER_OFFSET;
    if (lenis) lenis.scrollTo(top, { duration: 0.6 });
    else window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <CalcWorkspaceContext.Provider value={workspace}>
      <div
        ref={setWorkspace}
        onFocusCapture={bringIntoView}
        className={cn(
          // grid-cols-1 is minmax(0, 1fr): a wide table scrolls inside its
          // panel on phones instead of widening the whole page.
          "grid grid-cols-1 gap-4 lg:grid-cols-12",
          fit
            ? // One screen tall; each side scrolls inside itself only if a
              // very short window can't hold it. Exports lay out in full.
              "lg:h-[calc(100dvh-5.5rem)] lg:min-h-[32rem] [[data-exporting]_&]:h-auto!"
            : "items-start",
        )}
      >
        <section
          aria-label="Inputs"
          className={cn(
            WIDGET,
            fit
              ? "flex min-h-0 flex-col lg:col-span-5 xl:col-span-4"
              : // Scrolls with the page, like the results beside it.
                "lg:col-span-5",
          )}
        >
          <header
            className={cn(
              "flex h-14 shrink-0 items-center gap-2.5 border-b px-5",
              fit && "lg:h-12",
            )}
          >
            <IconTile icon={title?.icon ?? SlidersHorizontalIcon} accent={accent} />
            <h3 className="min-w-0 truncate text-sm font-semibold tracking-tight">
              {title ? `${title.label} calculator` : "Your numbers"}
            </h3>
            {toolbar && (
              <div {...EXPORT_HIDE} className="ml-auto flex items-center gap-0.5">
                {toolbar}
              </div>
            )}
          </header>
          <div
            className={cn(
              "space-y-5 p-5",
              fit &&
                // Denser on a laptop so more of the form fits beside the results.
                "space-y-4 lg:min-h-0 lg:flex-1 lg:space-y-3 lg:overflow-y-auto lg:overscroll-contain lg:p-4 lg:[&_[data-slot=field]]:gap-1 lg:[&_[data-slot=input-group]]:h-9 lg:[&_select]:h-9! [[data-exporting]_&]:overflow-visible!",
            )}
          >
            {inputs}
          </div>
        </section>
        <div
          className={cn(
            fit
              ? // Headline and tiles across the top, panels side by side
                // underneath on wide screens.
                "grid min-h-0 auto-rows-max content-start gap-4 lg:col-span-7 lg:gap-3 lg:overflow-y-auto lg:overscroll-contain xl:col-span-8 xl:grid-cols-2 [&>*]:min-w-0 [[data-exporting]_&]:overflow-visible!"
              : "min-w-0 space-y-4 lg:col-span-7",
          )}
        >
          {results}
        </div>
      </div>
    </CalcWorkspaceContext.Provider>
  );
}

export function Panel({
  title,
  icon: Icon,
  children,
  className,
  action,
}: {
  title?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  /** A control at the end of the title row, such as a button. */
  action?: React.ReactNode;
}) {
  const accent = useAccent();
  const fit = useContext(CalcFitContext);
  return (
    <section className={cn(WIDGET, "p-5", fit && "lg:p-4", className)}>
      {title ? (
        <h3
          className={cn(
            "-mt-1 mb-4 flex items-center gap-2.5 text-sm font-semibold tracking-tight",
            fit && "lg:mb-3",
          )}
        >
          {Icon ? <IconTile icon={Icon} accent={accent} /> : null}
          {title}
          {action}
        </h3>
      ) : null}
      {children}
    </section>
  );
}

/** The headline result: label, one big number, a caption, in the group's colour. */
export function BigResult({
  label,
  value,
  caption,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  caption?: React.ReactNode;
  tone?: "default" | "good" | "bad";
}) {
  const accent = useAccent();
  const color =
    tone === "good" ? "#16a34a" : tone === "bad" ? "#dc2626" : accent;
  const fit = useContext(CalcFitContext);
  const workspace = useContext(CalcWorkspaceContext);
  const [self, setSelf] = useState<HTMLElement | null>(null);
  const [showBar, setShowBar] = useState(false);

  // Phones stack the results under the inputs: while someone types and the
  // headline is off screen, a bar along the bottom keeps showing it.
  useEffect(() => {
    if (!fit || !workspace || !self) return;
    let inWorkspace = false;
    let visible = true;
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === workspace) inWorkspace = e.isIntersecting;
        else visible = e.isIntersecting;
      }
      setShowBar(inWorkspace && !visible);
    });
    observer.observe(workspace);
    observer.observe(self);
    return () => observer.disconnect();
  }, [fit, workspace, self]);

  return (
    <section
      ref={setSelf}
      className={cn(
        WIDGET,
        "relative col-span-full overflow-hidden p-5 sm:p-6",
        fit && "lg:px-5 lg:py-4 lg:[@media(max-height:50rem)]:py-3",
      )}
      style={{
        backgroundImage: `linear-gradient(120deg, ${tintOf(color, 9)}, transparent 60%)`,
      }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: color }}
      />
      <p className="text-sm font-medium text-foreground/60">{label}</p>
      <motion.p
        key={typeof value === "string" ? value : undefined}
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className={cn(
          "mt-1 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl",
          fit &&
            "lg:text-[2.75rem] lg:leading-none lg:[@media(max-height:50rem)]:text-4xl",
        )}
        style={tone === "default" ? undefined : { color }}
      >
        {value}
      </motion.p>
      {caption ? (
        <p className={cn("mt-2 text-sm text-foreground/60", fit && "lg:mt-1.5")}>
          {caption}
        </p>
      ) : null}
      <AnimatePresence>
        {showBar && (
          <motion.div
            {...EXPORT_HIDE}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t bg-card px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] lg:hidden"
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundColor: color }}
            />
            <span className="min-w-0 truncate text-sm font-medium text-foreground/60">
              {label}
            </span>
            <span
              className="shrink-0 text-xl font-semibold tracking-tight tabular-nums"
              style={tone === "default" ? undefined : { color }}
            >
              {value}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/**
 * On the free pages, panels that belong in one cell of the results grid
 * (a short panel with the note under it), so a tall neighbour isn't left
 * beside empty space. Elsewhere it changes nothing.
 */
export function FitColumn({ children }: { children: React.ReactNode }) {
  const fit = useContext(CalcFitContext);
  if (!fit) return <>{children}</>;
  return <div className="flex min-w-0 flex-col gap-4 lg:gap-3">{children}</div>;
}

/** Small KPI tiles in an even grid (all the same height). */
export function StatGrid({
  items,
}: {
  items: { label: string; value: React.ReactNode; hint?: React.ReactNode }[];
}) {
  const fit = useContext(CalcFitContext);
  return (
    <div className="col-span-full grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={cn(
            WIDGET,
            "relative flex flex-col overflow-hidden p-4",
            fit && "lg:px-4 lg:py-3",
          )}
        >
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-0.5"
            style={{ backgroundColor: STAT_COLORS[i % STAT_COLORS.length] }}
          />
          <p className="flex items-center gap-1.5 text-xs font-medium text-foreground/55">
            <span
              aria-hidden
              className="size-2 shrink-0"
              style={{ backgroundColor: STAT_COLORS[i % STAT_COLORS.length] }}
            />
            {it.label}
          </p>
          <p
            className={cn(
              "mt-1.5 text-xl font-semibold tracking-tight tabular-nums",
              fit && "lg:mt-1",
            )}
          >
            {it.value}
          </p>
          {it.hint ? (
            <p className="mt-auto pt-1 text-xs text-foreground/55">{it.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** A breakdown list: label on the left, amount on the right. */
export function Breakdown({
  rows,
  total,
}: {
  rows: { label: React.ReactNode; value: React.ReactNode; muted?: boolean }[];
  total?: { label: string; value: React.ReactNode };
}) {
  const fit = useContext(CalcFitContext);
  return (
    <dl className="text-sm">
      {rows.map((r, i) => (
        <div
          key={i}
          className={cn(
            "-mx-2 flex items-baseline justify-between gap-4 border-b px-2 py-2.5 transition-colors last:border-b-0 hover:bg-muted/50",
            fit && "lg:py-[0.4375rem] lg:[@media(max-height:50rem)]:py-1.5",
            r.muted && "text-foreground/55",
          )}
        >
          <dt>{r.label}</dt>
          <dd className="font-medium tabular-nums">{r.value}</dd>
        </div>
      ))}
      {total ? (
        <div
          className={cn(
            "-mx-2 mt-2 flex items-baseline justify-between gap-4 bg-muted/60 px-2 py-3 text-base font-semibold",
            fit && "lg:py-2",
          )}
        >
          <dt>{total.label}</dt>
          <dd className="tabular-nums">{total.value}</dd>
        </div>
      ) : null}
    </dl>
  );
}

/** A ratio against its lender limit, as a bar with the limit marked. */
export function RatioBar({
  label,
  value,
  limit,
  description,
}: {
  label: string;
  value: number;
  limit: number;
  description: string;
}) {
  const scale = Math.max(limit * 1.25, value);
  const over = value > limit + 1e-9;
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span
          className={cn(
            "font-semibold tabular-nums",
            over ? "text-red-600" : "text-emerald-600",
          )}
        >
          {pct(value, 1)}{" "}
          <span className="font-normal text-foreground/55">
            of {pct(limit, 0)} max
          </span>
        </span>
      </div>
      <div className="relative mt-2 h-3 bg-muted">
        <div
          className={cn(
            "absolute inset-y-0 left-0",
            over ? "bg-red-600" : "bg-emerald-600",
          )}
          style={{ width: `${Math.min(100, (value / scale) * 100)}%` }}
        />
        <div
          aria-hidden
          className="absolute inset-y-[-3px] w-0.5 bg-foreground"
          style={{ left: `${(limit / scale) * 100}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-foreground/55">{description}</p>
    </div>
  );
}

/**
 * Where a total goes (the sale price, a monthly budget): a ring with the
 * biggest share in the middle, a thin bar of the same split, and a legend
 * with amounts and shares. Tiny segments still get a sliver.
 */
export function SplitBar({
  segments,
  total,
}: {
  segments: { label: string; amount: number; color: string }[];
  total: number;
}) {
  const shown = segments.filter((s) => s.amount > 0);
  const config = Object.fromEntries(
    shown.map((s, i) => [`s${i}`, { label: s.label, color: s.color }]),
  ) satisfies ChartConfig;
  const top = [...shown].sort((a, b) => b.amount - a.amount)[0];
  const fit = useContext(CalcFitContext);
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="relative mx-auto shrink-0">
        <ChartContainer
          config={config}
          className={cn(
            "aspect-square h-44",
            fit && "lg:[@media(max-height:50rem)]:h-36",
          )}
        >
          <PieChart>
            <ChartTooltip
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(v, n) =>
                    `${config[n as string]?.label ?? n}: ${money(Number(v))}`
                  }
                />
              }
            />
            <Pie
              data={shown.map((s, i) => ({
                key: `s${i}`,
                amount: s.amount,
                fill: s.color,
              }))}
              dataKey="amount"
              nameKey="key"
              innerRadius="66%"
              outerRadius="100%"
              paddingAngle={1.5}
              stroke="var(--color-card)"
              strokeWidth={2}
              animationDuration={700}
            />
          </PieChart>
        </ChartContainer>
        {top && total > 0 && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <span>
              <span
                className="block text-xl leading-none font-semibold tabular-nums"
                style={{ color: top.color }}
              >
                {pct(top.amount / total, 0)}
              </span>
              <span className="mt-1 block max-w-[6rem] text-[10px] leading-tight text-foreground/55">
                {top.label}
              </span>
            </span>
          </span>
        )}
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-1">
        {shown.map((s) => (
          <li key={s.label} className="space-y-1 py-1">
            <span className="flex items-center gap-2 text-xs">
              <span
                aria-hidden
                className="size-2.5 shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="min-w-0 flex-1 truncate text-foreground/75">
                {s.label}
              </span>
              <span className="font-semibold tabular-nums">
                {money(s.amount)}
              </span>
              <span className="w-10 text-right text-foreground/50 tabular-nums">
                {total > 0 ? pct(s.amount / total, 0) : "—"}
              </span>
            </span>
            <span aria-hidden className="block h-1 bg-muted">
              <motion.span
                className="block h-full"
                style={{ backgroundColor: s.color }}
                initial={{ width: 0 }}
                animate={{
                  width: `${total > 0 ? Math.max(1, (s.amount / total) * 100) : 0}%`,
                }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "warn";
  children: React.ReactNode;
}) {
  const Icon = tone === "warn" ? AlertTriangleIcon : InfoIcon;
  const fit = useContext(CalcFitContext);
  return (
    <p
      className={cn(
        "col-span-full flex gap-2 p-3 text-sm",
        fit && "lg:py-2.5",
        tone === "warn"
          ? "bg-amber-500/10 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200"
          : "bg-muted text-foreground/70",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
