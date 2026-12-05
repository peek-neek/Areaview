import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { tint } from "./section-theme";

// No "use client": server components (the marketing pages) render it too,
// and an icon component can't be passed across to a client one.

/** An icon on a square tinted with its colour: how sections are recognised. */
export function IconTile({
  icon: Icon,
  accent,
  size = "md",
  solid,
  className,
}: {
  icon: LucideIcon;
  accent: string;
  size?: "sm" | "md" | "lg";
  /** White icon on the full colour (on coloured backgrounds). */
  solid?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center",
        size === "sm" && "size-6 [&_svg]:size-3.5",
        size === "md" && "size-7 [&_svg]:size-4",
        size === "lg" && "size-10 [&_svg]:size-5",
        className,
      )}
      style={{
        backgroundColor: solid ? "rgb(255 255 255 / 0.2)" : tint(accent, 13),
        color: solid ? "#fff" : accent,
      }}
    >
      <Icon />
    </span>
  );
}
