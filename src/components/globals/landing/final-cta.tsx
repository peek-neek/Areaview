import * as motion from "motion/react-client";
import Image from "next/image";
import { AddressSearch } from "@/components/globals/homepage/address-search";

const EASE = [0.16, 1, 0.3, 1] as const;

/** The last thing on every page: the address box itself, not a link to it. */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="relative isolate">
      <Image
        src="/images/hero-home.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/70 to-black/35" />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="mx-auto grid max-w-7xl gap-10 px-5 py-20 text-white sm:px-8 sm:py-28 lg:grid-cols-12 lg:items-center lg:gap-12"
      >
        <div className="lg:col-span-6">
          <h2
            id="cta-title"
            className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.04] font-semibold tracking-tight text-balance"
          >
            Find out if your next property is worth your time.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75 text-pretty">
            Type the address before you book the appointment. In a few
            minutes you&apos;ll know how easy it will be to sell, rent or buy,
            with the research, the marketing and the numbers done.
          </p>
        </div>
        <div className="relative z-20 text-foreground lg:col-span-6">
          <AddressSearch />
          <p className="mt-4 text-sm text-white/65">
            Your first address is free · No card needed
          </p>
        </div>
      </motion.div>
    </section>
  );
}
