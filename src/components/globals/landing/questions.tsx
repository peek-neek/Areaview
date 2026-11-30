import { ArrowRightIcon, HouseIcon, KeyRoundIcon, SignpostIcon } from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The three questions an agent asks before taking a property on. Each
 * answer only names what the report really does; the links go to the
 * use-case page that covers it in depth.
 */
const QUESTIONS = [
  {
    icon: SignpostIcon,
    tag: "Selling",
    q: "Will it sell, and how hard will it be?",
    a: "A 1-to-5 sell / rent / buy score built from errands, transit, commute, schools, safety, flood and noise, planned projects and the income a buyer needs at the list price. You see what helps most and what holds it back, before you book the appointment.",
    href: "/for/listing-agents",
    cta: "For listing agents",
  },
  {
    icon: KeyRoundIcon,
    tag: "Renting",
    q: "Will it rent, and do the numbers work?",
    a: "The same score shows how easy the location is to rent. The rental calculator turns the rent into monthly cash flow and cap rate, so you can tell an investor client whether it pays.",
    href: "/for/rentals-and-investors",
    cta: "For rentals and investors",
  },
  {
    icon: HouseIcon,
    tag: "Buying",
    q: "Is it a good buy for my client?",
    a: "The watch-outs up front: crime compared with the province, the nearest highway and rail line, flood regulation in Ontario and what's being built nearby. Then affordability, closing costs and rent vs buy, or two homes side by side.",
    href: "/for/buyer-agents",
    cta: "For buyer agents",
  },
];

export function Questions() {
  return (
    <section aria-labelledby="questions-title" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.h2
          id="questions-title"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="max-w-4xl text-[clamp(1.9rem,3.6vw,3.1rem)] leading-[1.08] font-semibold tracking-tight text-balance"
        >
          Three questions every property raises.{" "}
          <span className="text-foreground/45">
            Answered before you spend an evening on it.
          </span>
        </motion.h2>

        <ol className="mt-14 grid gap-px bg-border sm:mt-16 lg:grid-cols-3">
          {QUESTIONS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.li
                key={item.tag}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
                className="flex flex-col bg-background py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0"
              >
                <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-primary uppercase">
                  <Icon aria-hidden className="size-4" />
                  {item.tag}
                </p>
                <h3 className="mt-4 text-xl leading-snug font-medium text-pretty">
                  {item.q}
                </h3>
                <p className="mt-3 leading-relaxed text-foreground/65 text-pretty">
                  {item.a}
                </p>
                <Button
                  variant="link"
                  nativeButton={false}
                  render={<Link href={item.href} />}
                  className="mt-4 self-start px-0"
                >
                  {item.cta}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </motion.li>
            );
          })}
        </ol>

        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center">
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
              How the score works
            </Button>
          </p>
        </div>
      </div>
    </section>
  );
}
