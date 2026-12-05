import {
  BadgeCheckIcon,
  DoorOpenIcon,
  MegaphoneIcon,
  PresentationIcon,
} from "lucide-react";
import * as motion from "motion/react-client";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { BAND, SectionHead } from "./section-head";

const EASE = [0.16, 1, 0.3, 1] as const;

const MOMENTS = [
  {
    icon: PresentationIcon,
    accent: SECTION_ACCENT.neighbourhood,
    when: "At the listing presentation",
    line: "The seller asks what makes their street worth the price.",
    answer:
      "You have the schools, the commute, what's within a short walk and what's being built nearby, already laid out.",
  },
  {
    icon: DoorOpenIcon,
    accent: SECTION_ACCENT.commute,
    when: "At the showing",
    line: "A buyer asks how long the walk to the GO train really is.",
    answer:
      "You answer on the spot, in their way of getting around: on foot or by car.",
  },
  {
    icon: MegaphoneIcon,
    accent: SECTION_ACCENT.marketing,
    when: "When the listing goes live",
    line: "Your MLS description has to stand out and stay compliant.",
    answer:
      "Copy written from the home's real surroundings, in your tone, with no wording about who should live there.",
  },
];

export function Homework() {
  return (
    <section aria-labelledby="homework-title" className={BAND.muted}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="homework-title"
          icon={BadgeCheckIcon}
          accent={SECTION_ACCENT.playbook}
          eyebrow="Win more listings"
          title={
            <>
              Sellers don&apos;t hire the agent with the nicest brochure.{" "}
              <span className="text-foreground/45">
                They hire the one who clearly did the homework.
              </span>
            </>
          }
        />

        <ol className="mt-12 grid gap-4 sm:mt-14 lg:grid-cols-3">
          {MOMENTS.map((m, i) => (
            <motion.li
              key={m.when}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
              className={cn(WIDGET, "flex flex-col p-6")}
            >
              <div className="flex items-center justify-between gap-3">
                <p
                  className="flex items-center gap-2.5 text-[13px] font-semibold"
                  style={{ color: m.accent }}
                >
                  <IconTile icon={m.icon} accent={m.accent} />
                  {m.when}
                </p>
                <span className="text-xs font-medium text-foreground/35 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-5 text-xl leading-snug font-semibold tracking-tight text-pretty">
                {m.line}
              </p>
              <p className="mt-3 leading-relaxed text-foreground/65 text-pretty">
                {m.answer}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
