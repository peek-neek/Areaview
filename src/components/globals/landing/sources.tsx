import { ArrowRightIcon, DatabaseIcon } from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";

/** Every source the reports actually read from. */
export const SOURCES = [
  "Google Maps Platform",
  "Statistics Canada",
  "Toronto Police Service",
  "Land Information Ontario",
  "Conservation authorities",
  "Ontario school data and EQAO",
  "Municipal open data",
];

export function Sources() {
  return (
    <section aria-label="Data sources" className="mx-auto max-w-7xl px-5 sm:px-8">
      <div
        className={cn(
          WIDGET,
          "flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:gap-8",
        )}
      >
        <p
          className="flex shrink-0 items-center gap-2 text-[13px] font-semibold"
          style={{ color: SECTION_ACCENT.neighbourhood }}
        >
          <IconTile icon={DatabaseIcon} accent={SECTION_ACCENT.neighbourhood} size="sm" />
          Every figure traced to its source
        </p>
        <motion.ul
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.4 }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.06 } },
          }}
          className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2"
        >
          {SOURCES.map((s) => (
            <motion.li
              key={s}
              variants={{
                hidden: { opacity: 0, y: 8 },
                visible: { opacity: 1, y: 0 },
              }}
              className="text-sm font-medium text-foreground/70"
            >
              {s}
            </motion.li>
          ))}
        </motion.ul>
        <Button
          variant="link"
          nativeButton={false}
          render={<Link href="/coverage" />}
          className="h-auto shrink-0 self-start p-0 lg:self-center"
        >
          Coverage across Canada
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </section>
  );
}
