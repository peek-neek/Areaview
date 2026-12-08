import { MapPinnedIcon } from "lucide-react";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { HeroVideo } from "./hero-video";

// No entrance animation: it starts hidden in the server HTML, so the
// headline showed as a blank space first. Above the fold, it just renders.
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
          <span className="mb-6 flex items-center gap-2 text-[13px] leading-none font-semibold tracking-normal text-primary"
          >
            <IconTile icon={MapPinnedIcon} accent={SECTION_ACCENT.overview} size="sm" />
            Neighbourhood analysis for Canadian realtors
          </span>
          <span className="sr-only">: </span>
          <span className="block">
            Is this property
          </span>{" "}
          <span className="block text-primary">
            worth your time?
          </span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-foreground/70 text-pretty"
        >
          Type any Canadian address and see how easy or hard it will be to
          sell, rent or buy there, and exactly why. Schools, commute,
          amenities and safety research, compliant MLS copy, showing prep, a
          branded PDF and a map video come with it, every figure sourced.
        </p>
        {/* The real composer: signed-out visitors sign in, then land on
            the report for the address they typed. */}
        <div className="relative z-20 mt-8">
          <AddressSearch />
        </div>
        <p className="mt-5 text-sm text-foreground/50">
          Your first address is free · No card needed · From C$109.95 a month
        </p>
      </div>

      {/* The brand film: 16:9 from tablets up, 9:16 on phones. */}
      <div className="lg:col-span-7">
        <HeroVideo />
      </div>
    </section>
  );
}
