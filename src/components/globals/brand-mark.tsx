import { cn } from "cn";
import { AREAVIEW } from "@/lib/branding";

/**
 * Areaview's mark on the site: the Hugeicons pin-and-house, the pin in the
 * primary colour and the house in the current text colour (black, or white
 * on a dark background). Size it with `className` (default size-6).
 * `mono`: all in the current text colour, for a fill the red would clash
 * with (a red or coloured map pin).
 */
export function BrandMark({
  className,
  mono = false,
}: {
  className?: string;
  mono?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      data-slot="brand-mark"
      className={cn("size-6 shrink-0", className)}
    >
      {AREAVIEW.markPaths.map(({ d, tone }) => (
        <path
          key={d}
          d={d}
          stroke="currentColor"
          strokeWidth={AREAVIEW.markStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={tone === "pin" && !mono ? "text-primary" : undefined}
        />
      ))}
    </svg>
  );
}
