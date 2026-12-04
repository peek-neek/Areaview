// Crime pictures shared by the Safety tab and the PDF, so static: no hooks,
// no scroll animation (print never scrolls).
//   VersusDot: this area as a square dot on a track, the reference
//     (city / province) as a tick, the gap between them filled in.
//   TrendColumns: yearly values as labelled columns with the change since
//     the first year.
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { cn } from "cn";

export type Verdict = "Higher" | "Lower" | "Similar" | null;

export const VERDICT_COLOR: Record<Exclude<Verdict, null>, string> = {
  Lower: "#16a34a",
  Similar: "#475569",
  Higher: "#d97706",
};

export function VersusDot({
  value,
  reference,
  max,
  verdict,
  referenceLabel,
}: {
  /** null: only the reference is known (shown as the main dot). */
  value: number | null;
  reference: number | null;
  max: number;
  verdict: Verdict;
  referenceLabel: string;
}) {
  const scale = Math.max(1, max) * 1.08;
  const at = (v: number) => `${Math.min(100, Math.max(0, (v / scale) * 100))}%`;
  const color = verdict ? VERDICT_COLOR[verdict] : "#475569";
  const main = value ?? reference;
  const showRef = value != null && reference != null;
  const lo = showRef ? Math.min(value, reference) : 0;
  const hi = showRef ? Math.max(value, reference) : 0;
  return (
    <span className="relative block h-6" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-foreground/10" />
      {showRef && (
        <span
          className="absolute top-1/2 h-1 -translate-y-1/2"
          style={{ left: at(lo), width: `calc(${at(hi)} - ${at(lo)})`, backgroundColor: color, opacity: 0.35 }}
        />
      )}
      {showRef && (
        <span
          className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-foreground/55"
          style={{ left: at(reference) }}
          title={`${referenceLabel}: ${Math.round(reference)}`}
        />
      )}
      {main != null && (
        <span
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_0_2px_var(--card)]"
          style={{ left: at(main), backgroundColor: value == null ? "#94a3b8" : color }}
        />
      )}
    </span>
  );
}

/** Legend for VersusDot: the square is this area, the tick the reference. */
export function VersusLegend({ referenceLabel, area = true }: { referenceLabel: string; area?: boolean }) {
  return (
    <span className="flex items-center gap-3 text-[11px] text-foreground/55">
      {area && (
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 bg-foreground/70" /> This area
        </span>
      )}
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="h-3 w-0.5 bg-foreground/55" /> {referenceLabel}
      </span>
    </span>
  );
}

export function TrendColumns({
  values,
  firstYear,
  label,
  color,
  compact,
  className,
}: {
  values: (number | null)[];
  firstYear: number;
  /** Screen-reader description. */
  label: string;
  /** Column colour; follows the trend (green falling, amber rising) when left out. */
  color?: string;
  /** Small inline version (no year labels or headline). */
  compact?: boolean;
  className?: string;
}) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const first = values.find((v) => v != null) ?? null;
  const last = [...values].reverse().find((v) => v != null) ?? null;
  const change = first != null && last != null && first > 0 ? (last - first) / first : null;
  // Falling crime is good: green down, amber up.
  const tone = change == null || Math.abs(change) < 0.03 ? "#475569" : change < 0 ? "#16a34a" : "#d97706";
  const bar = color ?? tone;
  const Arrow = change != null && change > 0 ? TrendingUpIcon : TrendingDownIcon;

  if (compact) {
    return (
      <span className={cn("flex h-6 items-end gap-0.5", className)} role="img" aria-label={label}>
        {values.map((v, i) => (
          <span
            key={i}
            className="w-1.5"
            style={{
              height: `${Math.max(10, ((v ?? 0) / max) * 100)}%`,
              backgroundColor: i === values.length - 1 ? tone : "color-mix(in oklch, var(--foreground) 20%, transparent)",
            }}
          />
        ))}
      </span>
    );
  }

  return (
    <figure className={cn("min-w-0", className)} role="img" aria-label={label}>
      <figcaption className="mb-3 flex items-center gap-2">
        {change != null && (
          <span
            className="flex items-center gap-1 px-1.5 py-0.5 text-xs font-semibold tabular-nums [&_svg]:size-3.5"
            style={{ color: tone, backgroundColor: `color-mix(in oklch, ${tone} 12%, transparent)` }}
          >
            <Arrow aria-hidden />
            {change > 0 ? "+" : "−"}
            {Math.abs(Math.round(change * 100))}%
          </span>
        )}
        <span className="text-xs text-foreground/55">since {firstYear}</span>
      </figcaption>
      <div className="flex h-28 items-end gap-1.5 border-b border-foreground/15">
        {values.map((v, i) => {
          const isLast = i === values.length - 1;
          return (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span
                className={cn(
                  "mb-1 text-[10px] tabular-nums",
                  isLast ? "font-semibold text-foreground" : "text-foreground/45",
                )}
              >
                {v == null ? "" : Math.round(v)}
              </span>
              <span
                className="w-full max-w-8"
                style={{
                  height: `${Math.max(3, ((v ?? 0) / max) * 78)}%`,
                  backgroundColor: isLast ? bar : `color-mix(in oklch, ${bar} 28%, transparent)`,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1.5">
        {values.map((_, i) => (
          <span key={i} className="min-w-0 flex-1 text-center text-[10px] text-foreground/45 tabular-nums">
            ’{String(firstYear + i).slice(2)}
          </span>
        ))}
      </div>
    </figure>
  );
}
