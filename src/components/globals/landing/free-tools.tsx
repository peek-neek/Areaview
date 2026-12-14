import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BanknoteIcon,
  Building2Icon,
  CalculatorIcon,
  HandCoinsIcon,
  GiftIcon,
  LandmarkIcon,
  type LucideIcon,
  PercentIcon,
  ReceiptIcon,
  ScaleIcon,
  WalletIcon,
} from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { cn } from "cn";
import { IconTile } from "@/components/globals/report/icon-tile";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { Button } from "@/components/ui/button";
import { BAND, SectionHead } from "./section-head";
import { TOOLS, type Tool } from "./tools";

const EASE = [0.16, 1, 0.3, 1] as const;

const ICONS: Partial<Record<Tool["calculator"], LucideIcon>> = {
  sellerNet: HandCoinsIcon,
  commission: PercentIcon,
  landTransfer: LandmarkIcon,
  firstTimeBuyer: GiftIcon,
  affordability: WalletIcon,
  closing: ReceiptIcon,
  rental: Building2Icon,
  rentVsBuy: ScaleIcon,
  payment: BanknoteIcon,
};

/**
 * The seven calculators on the homepage: the grid is four across with the
 * report as the eighth cell. The rest are one click away on /tools.
 */
const HOMEPAGE = [
  "mortgage-payment-calculator",
  "mortgage-affordability-calculator",
  "land-transfer-tax-calculator",
  "closing-costs-calculator",
  "seller-net-sheet-calculator",
  "real-estate-commission-calculator",
  "rental-property-calculator",
];

/** One line per card, in step with each calculator's own page. */
const BLURBS: Record<string, string> = {
  "seller-net-sheet-calculator":
    "What a seller walks away with after commissions, the mortgage payout and any prepayment penalty.",
  "real-estate-commission-calculator":
    "Your take-home on a sale after the brokerage split, referral fee and transaction fee.",
  "land-transfer-tax-calculator":
    "Every province's tax or its equivalent, with first-time buyer relief and Toronto and Montréal's municipal tax.",
  "mortgage-affordability-calculator":
    "The most a buyer qualifies for under the stress test, with the GDS and TDS ratios behind it.",
  "closing-costs-calculator":
    "The cash a buyer needs on closing day, from the down payment to land transfer tax and legal fees.",
  "rental-property-calculator":
    "Monthly cash flow, cap rate and cash-on-cash return, with Canadian mortgage rules built in.",
  "rent-vs-buy-calculator":
    "Net worth from buying compared with renting and investing the difference, over the years you choose.",
  "mortgage-payment-calculator":
    "Monthly, bi-weekly or accelerated payments with CMHC insurance, and the full amortization schedule.",
};

/**
 * Links to the free public calculator pages. Free tools bring the most
 * search traffic, and a crawlable link from the homepage (anchor text = the
 * calculator's name) is how those pages get found and ranked.
 */
export function FreeTools() {
  return (
    <section id="free-tools" aria-labelledby="free-tools-title" className={BAND.muted}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <SectionHead
            id="free-tools-title"
            icon={CalculatorIcon}
            accent={SECTION_ACCENT.calculators}
            eyebrow="Free tools, no account needed"
            title="Free real estate calculators for Canadian agents."
            lede="Built on Canadian rules: semi-annual compounding, the stress test, CMHC premiums and every province's land transfer tax. Use them with a client today, free."
            className="lg:col-span-8"
          />
          <div className="lg:col-span-4 lg:justify-self-end">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/tools" />}
              className="group h-10 px-4"
            >
              All free calculators
              <ArrowRightIcon
                data-icon="inline-end"
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Button>
          </div>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOMEPAGE.map((slug) => TOOLS.find((t) => t.slug === slug)!).map((tool, i) => {
            const Icon = ICONS[tool.calculator] ?? CalculatorIcon;
            return (
              <motion.li
                key={tool.slug}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: (i % 4) * 0.06, ease: EASE }}
                className="flex"
              >
                <Link
                  href={`/tools/${tool.slug}`}
                  className={cn(
                    WIDGET,
                    "group flex w-full flex-col p-5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  )}
                >
                  <span className="flex items-center justify-between">
                    <IconTile icon={Icon} accent={SECTION_ACCENT.calculators} size="lg" />
                    <ArrowUpRightIcon
                      aria-hidden
                      className="size-4 text-foreground/25 transition-[color,transform] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground/60"
                    />
                  </span>
                  <span className="mt-5 font-semibold tracking-tight">{tool.h1}</span>
                  <span className="mt-1.5 text-sm leading-relaxed text-foreground/60 text-pretty">
                    {BLURBS[tool.slug] ?? tool.intro}
                  </span>
                </Link>
              </motion.li>
            );
          })}
          {/* The eighth cell: the full report the calculators come from. */}
          <motion.li
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.18, ease: EASE }}
            className="flex"
          >
            <div
              className="flex w-full flex-col p-5 text-white"
              style={{ backgroundColor: SECTION_ACCENT.calculators }}
            >
              <IconTile icon={CalculatorIcon} accent={SECTION_ACCENT.calculators} size="lg" solid />
              <span className="mt-5 font-semibold tracking-tight">
                16 calculators in every analysis
              </span>
              <span className="mt-1.5 text-sm leading-relaxed text-white/80 text-pretty">
                Inside an analysis they start from the home&apos;s list price,
                and the scenarios go into the PDF.
              </span>
              <div className="mt-auto pt-5">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/sign-up" />}
                  className="border-transparent bg-white text-neutral-900 hover:bg-white/90 hover:text-neutral-900 dark:bg-white dark:hover:bg-white/90"
                >
                  Try an analysis free
                </Button>
              </div>
            </div>
          </motion.li>
        </ul>
      </div>
    </section>
  );
}
