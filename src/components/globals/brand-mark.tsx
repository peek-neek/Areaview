import { cn } from "cn";
import { AREAVIEW } from "@/lib/branding";

/**
 * Areaview's mark on the site: the Hugeicons pin-and-house, the pin in the
 * primary colour and the house in the current text colour (black, or white
 * on a dark background). Size it with `className` (default size-6).
 * `mono`: all in the current text colour, for a fill the red would clash
 * with (a red or coloured map pin).
 * `ai`: the AI mark, the pin's dot swapped for a filled lightning bolt.
 */
export function BrandMark({
  className,
  mono = false,
  ai = false,
  ...props
}: React.ComponentProps<"svg"> & {
  mono?: boolean;
  ai?: boolean;
}) {
  const pinClass = mono ? undefined : "text-primary";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      data-slot="brand-mark"
      {...props}
      className={cn("size-6 shrink-0", className)}
    >
      {AREAVIEW.markPaths.map(({ d, tone }, i) =>
        ai && i === 0 ? (
          <path
            key="bolt"
            d={AREAVIEW.aiBoltPath}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={0.6}
            strokeLinejoin="round"
            className={pinClass}
          />
        ) : (
          <path
            key={d}
            d={d}
            stroke="currentColor"
            strokeWidth={AREAVIEW.markStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={tone === "pin" ? pinClass : undefined}
          />
        ),
      )}
    </svg>
  );
}

/**
 * The AI mark (chat, generate buttons): a lightning bolt in the pin. Sized
 * like a Lucide icon (size-4); pass `data-icon` in a Button as usual. `mono`
 * on a filled button, where the red bolt would vanish into the red.
 */
export function AiMark({
  className,
  ...props
}: React.ComponentProps<"svg"> & { mono?: boolean }) {
  return <BrandMark ai className={cn("size-4", className)} {...props} />;
}
