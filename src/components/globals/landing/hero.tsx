import { MapPinnedIcon } from "lucide-react";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { PRICING_TAGLINE } from "@/components/globals/homepage/content";
import { HeroVideo } from "./hero-video";

// No entrance animation: it starts hidden in the server HTML, so the
// headline showed as a blank space first. Above the fold, it just renders.
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto max-w-8xl px-4 pt-12 pb-12 sm:px-8 sm:pt-16 lg:pt-20 lg:pb-16"
    >
      {/* One column on every screen: the headline, the composer, then the
          film full width beneath them. */}
      <div className="mx-auto max-w-3xl text-center">
        {/* The keywords lead the h1 (what people search for); the hook is
            what they remember. */}
        <h1
          id="hero-title"
          className="text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.02] font-semibold tracking-tight text-balance"
        >
          {/* <span className="mb-6 flex items-center justify-center gap-2 text-[13px] leading-none font-semibold tracking-normal text-primary"
          >
            <IconTile icon={MapPinnedIcon} accent={SECTION_ACCENT.overview} size="sm" />
            Neighbourhood analysis for Canadian realtors
          </span> */}
          <span className="sr-only">: </span>
          <span className="block">
            Is this property
          </span>{" "}
          <span className="block text-primary">
            worth your time?
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-3xl text-xl leading-snug text-foreground/55 text-pretty sm:text-[1.375rem]"
        >
          Type any Canadian address and see how easy it will be to sell, rent
          or buy there.
        </p>
        {/* The real composer: signed-out visitors sign in, then land on
            the report for the address they typed. */}
        <div className="relative z-20 mx-auto mt-7 max-w-3xl text-left">
          <AddressSearch />
        </div>
        <p className="mt-4 text-sm text-foreground/55">
          {PRICING_TAGLINE}
        </p>
      </div>

      {/* The brand film. */}
      <div className="mx-auto mt-10 max-w-8xl lg:mt-12">
        <HeroVideo />
      </div>
    </section>
  );
}
