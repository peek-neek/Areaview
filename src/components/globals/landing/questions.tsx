import {
  ArrowRightIcon,
  HouseIcon,
  KeyRoundIcon,
  MessageCircleQuestionIcon,
  SignpostIcon,
} from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";
import { BAND, SectionHead } from "./section-head";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The three questions an agent asks before taking a property on. Each
 * answer only names what the report really does; the links go to the
 * use-case page that covers it in depth.
 */
const QUESTIONS = [
  {
    icon: SignpostIcon,
    accent: SECTION_ACCENT.upside,
    tag: "Listing agents",
    q: "Will it sell, and how hard will it be?",
    a: "A 1-to-5 sell / rent / buy score built from errands, transit, commute, schools, safety, flood and noise, planned projects and the income a buyer needs at the list price. You see what helps most and what holds it back, before you book the listing appointment.",
    href: "/for/listing-agents",
    cta: "Reports for listing agents",
  },
  {
    icon: KeyRoundIcon,
    accent: SECTION_ACCENT.calculators,
    tag: "Rentals and investors",
    q: "Will it rent, and do the numbers work?",
    a: "The same score shows how easy the location is to rent. The rental property calculator turns the rent into monthly cash flow and cap rate, so you can tell an investor client whether it pays.",
    href: "/for/rentals-and-investors",
    cta: "Reports for rentals and investors",
  },
  {
    icon: HouseIcon,
    accent: SECTION_ACCENT.amenities,
    tag: "Buyer agents",
    q: "Is it a good buy for my client?",
    a: "The watch-outs up front: crime compared with the province, the nearest highway and rail line, flood regulation in Ontario and what's being built nearby. Then affordability, closing costs and rent vs buy, or two homes side by side.",
    href: "/for/buyer-agents",
    cta: "Reports for buyer agents",
  },
];

export function Questions() {
  return (
    <section aria-labelledby="questions-title" className={BAND.plain}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead
          id="questions-title"
          icon={MessageCircleQuestionIcon}
          accent={SECTION_ACCENT.overview}
          eyebrow="Property research for realtors"
          title={
            <>
              Three questions every property raises.{" "}
              <span className="text-foreground/45">
                Answered before you spend an evening on it.
              </span>
            </>
          }
        />

        <ol className="mt-12 grid gap-4 sm:mt-14 lg:grid-cols-3">
          {QUESTIONS.map((item, i) => (
            <motion.li
              key={item.tag}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
              className={cn(WIDGET, "flex flex-col p-6")}
            >
              <p
                className="flex items-center gap-2.5 text-[13px] font-semibold"
                style={{ color: item.accent }}
              >
                <IconTile icon={item.icon} accent={item.accent} />
                {item.tag}
              </p>
              <h3 className="mt-5 text-xl leading-snug font-semibold tracking-tight text-pretty">
                {item.q}
              </h3>
              <p className="mt-3 leading-relaxed text-foreground/65 text-pretty">
                {item.a}
              </p>
              <Button
                variant="link"
                nativeButton={false}
                render={<Link href={item.href} />}
                className="mt-auto self-start px-0 pt-5"
              >
                {item.cta}
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </motion.li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Button
            nativeButton={false}
            render={<Link href="/sign-up" />}
            className="group h-11 px-5"
          >
            Check your first address free
            <ArrowRightIcon
              data-icon="inline-end"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Button>
          <p className="text-sm text-foreground/55">
            Scores are for location and price point. They never guess at
            condition or recent sales.{" "}
            <Button
              variant="link"
              nativeButton={false}
              render={<Link href="/sell-rent-ease-score" />}
              className="h-auto p-0 text-sm"
            >
              How the sell / rent ease score works
            </Button>
          </p>
        </div>
      </div>
    </section>
  );
}
