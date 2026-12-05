import type { LucideIcon } from "lucide-react";
import * as motion from "motion/react-client";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";

const EASE = [0.16, 1, 0.3, 1] as const;

/** A section's band: plain page, or the app's grey backdrop for widget cards. */
export const BAND = {
  plain: "py-20 sm:py-28",
  muted: "bg-muted/50 py-20 sm:py-28",
} as const;

export const H2 =
  "text-[clamp(1.9rem,3.6vw,3.1rem)] leading-[1.08] font-semibold tracking-tight text-balance";

/**
 * The top of every homepage section, in the report's language: the section
 * colour on an icon tile with a coloured label, the headline, then the lede.
 */
export function SectionHead({
  id,
  icon,
  accent,
  eyebrow,
  title,
  lede,
  className,
}: {
  id: string;
  icon: LucideIcon;
  accent: string;
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.8, ease: EASE }}
      className={cn("max-w-3xl", className)}
    >
      <p
        className="flex items-center gap-2 text-[13px] font-semibold"
        style={{ color: accent }}
      >
        <IconTile icon={icon} accent={accent} size="sm" />
        {eyebrow}
      </p>
      <h2 id={id} className={cn(H2, "mt-5")}>
        {title}
      </h2>
      {lede && (
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/65 text-pretty">
          {lede}
        </p>
      )}
    </motion.div>
  );
}
