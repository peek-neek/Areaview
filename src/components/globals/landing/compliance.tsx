import {
  CalendarCheckIcon,
  HomeIcon,
  type LucideIcon,
  RulerIcon,
  ShieldCheckIcon,
  TagIcon,
} from "lucide-react";
import * as motion from "motion/react-client";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { BAND, SectionHead } from "./section-head";

const EASE = [0.16, 1, 0.3, 1] as const;

const RULES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: HomeIcon,
    title: "Homes and places, never people",
    text: "Copy never describes or targets buyers by race, religion, age, family status, disability or any other ground protected by provincial human rights codes. Buyers are described by needs and lifestyle only.",
  },
  {
    icon: TagIcon,
    title: "No labels on neighbourhoods",
    text: "Areas are never called “safe”, “unsafe” or “high-crime”. You get the crime severity figure, the comparison and the source.",
  },
  {
    icon: RulerIcon,
    title: "Distances, not catchments",
    text: "Analyses never promise a school boundary. They give distances (and EQAO or FSA results in Ontario and BC), and remind you to confirm attendance areas with the board or district.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Sourced and dated",
    text: "Every section shows where its data came from, and the money tools are clear that figures are estimates. Nothing promises future value or returns.",
  },
];

export function Compliance() {
  const accent = SECTION_ACCENT.safety;
  return (
    <section
      id="compliance"
      aria-labelledby="compliance-title"
      className={BAND.muted}
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHead
            id="compliance-title"
            icon={ShieldCheckIcon}
            accent={accent}
            eyebrow="Your licence, protected"
            title="Listing copy drafted with provincial advertising rules built in."
            lede="One careless line about a neighbourhood can turn into a complaint. These rules shape every analysis, post and chat answer, so you start from a draft written with human rights law and RECO, BCFSA, RECA and OACIQ advertising rules in mind. You still review before you publish."
          />
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:self-center">
          {RULES.map((r, i) => (
            <motion.li
              key={r.title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
              className={cn(WIDGET, "p-6")}
            >
              <IconTile icon={r.icon} accent={accent} />
              <h3 className="mt-4 font-semibold">{r.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-foreground/65 text-pretty">
                {r.text}
              </p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
