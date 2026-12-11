import { MapPinIcon, SendIcon, SparklesIcon, TimerIcon } from "lucide-react";
import * as motion from "motion/react-client";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { BAND, SectionHead } from "./section-head";
import { FilmPlayer } from "./film-player";

const EASE = [0.16, 1, 0.3, 1] as const;

const STEPS = [
  {
    icon: MapPinIcon,
    title: "Type the address",
    text: "Any Canadian address. If Google can't place it, you confirm the match or drop a pin on the map. Add the list price, beds and baths whenever you have them.",
  },
  {
    icon: SparklesIcon,
    title: "Get on with your day",
    text: "Areaview gathers the location data, times every trip and writes the copy. Most analyses are ready in a few minutes, and you can watch each section arrive.",
  },
  {
    icon: SendIcon,
    title: "Present, post and share",
    text: "Open the analysis in front of the seller, send your client a view-only link, post the copy and the map video, download the PDF, or ask the chat anything the analysis doesn't cover.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className={BAND.plain}
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <SectionHead
            id="how-title"
            icon={TimerIcon}
            accent={SECTION_ACCENT.commute}
            eyebrow="How it works"
            title="From address to appointment-ready in minutes."
          />
          <ol className="mt-10 grid gap-3">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
                className={cn(WIDGET, "grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 p-5")}
              >
                <IconTile icon={s.icon} accent={SECTION_ACCENT.commute} size="lg" />
                <div>
                  <h3 className="flex items-baseline gap-2 font-semibold">
                    <span className="text-xs font-medium text-foreground/40 tabular-nums">
                      {i + 1}
                    </span>
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/65 text-pretty">
                    {s.text}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
        <div className="lg:col-span-7 lg:pt-4">
          <FilmPlayer
            src="/videos/homepage/areaview-howto.mp4"
            poster="/videos/homepage/areaview-howto-poster.jpg"
            label="How Areaview works: from an address to a shared analysis, step by step"
            posterAt={40}
            sizes="(min-width: 1024px) 700px, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
