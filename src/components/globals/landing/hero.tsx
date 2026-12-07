import { MapPinnedIcon } from "lucide-react";
import * as motion from "motion/react-client";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { HeroVisual } from "./hero-visual";

const EASE = [0.16, 1, 0.3, 1] as const;

const line = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto grid max-w-7xl items-center gap-12 px-5 pt-6 pb-12 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pt-10 lg:pb-16"
    >
      <div className="lg:col-span-5">
        {/* The keywords lead the h1 (what people search for); the hook is
            what they remember. */}
        <h1
          id="hero-title"
          className="text-[clamp(2.5rem,5.2vw,4.4rem)] leading-[0.98] font-semibold tracking-tighter text-balance"
        >
          <motion.span
            {...line(0)}
            className="mb-6 flex items-center gap-2 text-[13px] leading-none font-semibold tracking-normal text-primary"
          >
            <IconTile icon={MapPinnedIcon} accent={SECTION_ACCENT.overview} size="sm" />
            Neighbourhood reports for Canadian realtors
          </motion.span>
          <span className="sr-only">: </span>
          <motion.span {...line(0.08)} className="block">
            Is this property
          </motion.span>{" "}
          <motion.span {...line(0.16)} className="block text-primary">
            worth your time?
          </motion.span>
        </h1>
        <motion.p
          {...line(0.3)}
          className="mt-6 max-w-md text-lg leading-relaxed text-foreground/70 text-pretty"
        >
          Type any Canadian address and see how easy or hard it will be to
          sell, rent or buy there, and exactly why. Schools, commute,
          amenities and safety research, compliant MLS copy, showing prep, a
          branded PDF and a map video come with it, every figure sourced.
        </motion.p>
        {/* The real composer: signed-out visitors sign in, then land on
            the report for the address they typed. */}
        <motion.div {...line(0.46)} className="relative z-20 mt-8">
          <AddressSearch />
        </motion.div>
        <motion.p {...line(0.56)} className="mt-5 text-sm text-foreground/50">
          Your first address is free · No card needed · From C$109.95 a month
        </motion.p>
      </div>

      <div className="lg:col-span-7">
        <HeroVisual />
      </div>
    </section>
  );
}
