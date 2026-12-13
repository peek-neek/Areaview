"use client";

import {
  CalculatorIcon,
  CheckIcon,
  type LucideIcon,
  MapIcon,
  MegaphoneIcon,
  MessageSquareTextIcon,
  MinusIcon,
  SparklesIcon,
  UserPlusIcon,
  WalletCardsIcon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { cn } from "cn";
import { Fragment, useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { pricingPlans as PLANS } from "@/components/globals/homepage/content";
import {
  chatFeature,
  formatCad,
  NEIGHBOURHOOD_NOTE,
  newAreasFeature,
  PRICE_CHANGE_NOTE,
  reportsFeature,
  SELLER_TOOLS_FEATURE,
} from "@/lib/billing";
import { IconTile } from "@/components/globals/report/icon-tile";
import { AMENITY_CATEGORIES } from "@/lib/report-sections";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { BAND, SectionHead } from "./section-head";
import { EASE, Rolling } from "./shared";

type Billing = "monthly" | "annual";

type Cell = boolean | string;

const chatCell = (perWindow: number | null) =>
  perWindow === null ? "Unlimited" : `${perWindow} every 4 hours`;
const reportsCell = (reports: number | null, free = false) =>
  reports === null ? "Unlimited" : `${reports}${free ? " free" : ""}`;
/** Rows: label, then Basic, Starter, Pro. */
const FEATURES: { group: string; rows: [string, Cell, Cell, Cell][] }[] = [
  {
    group: "Analyses and chat",
    rows: [
      [
        "Property analyses",
        reportsCell(PLANS[0].reports, true),
        reportsCell(PLANS[1].reports),
        reportsCell(PLANS[2].reports),
      ],
      [
        "New neighbourhoods every 30 days",
        `Any ${PLANS[0].reports}`,
        String(PLANS[1].newAreasPer30Days),
        String(PLANS[2].newAreasPer30Days),
      ],
      ["AI chat messages", chatCell(PLANS[0].chat), chatCell(PLANS[1].chat), chatCell(PLANS[2].chat)],
      ["Compare up to five homes side by side", true, true, true],
      ["Mark homes you've toured, rate them 1 to 5, and pick up where you left off", true, true, true],
      ["Personal fit score: every home weighed by what matters to you", true, true, true],
      ["Condo fee check: the fee per square foot and what it covers", true, true, true],
      ["New home prices and housing starts for the home's city", true, true, true],
      ["Catchment schools, or each board's school finder", true, true, true],
    ],
  },
  {
    group: "The analysis",
    rows: [
      ["Property details, with the home on a map", true, true, true],
      ["Sell / rent / buy score, with the price point", true, true, true],
      [
        `${AMENITY_CATEGORIES.length} amenity categories, timed on foot and by car`,
        true,
        true,
        true,
      ],
      ["Commute to downtowns and airports at rush hour", true, true, true],
      [
        "Nearest schools (every board and EQAO results in Ontario)",
        true,
        true,
        true,
      ],
      ["Crime, flood regulation, noise and air quality", true, true, true],
      ["Housing mix and planned development nearby", true, true, true],
    ],
  },
  {
    group: "Marketing",
    rows: [
      ["MLS descriptions in 4 tones, social posts and email", false, false, true],
      [
        "5-stage listing campaign, Reel script, carousel and ads",
        false,
        false,
        true,
      ],
      ["Showing playbook, buyer answers and checklists", false, false, true],
      ["Rewrite or translate any block in one click", false, false, true],
      ["30-second map video with voiceover and captions", false, false, true],
    ],
  },
  {
    group: "Sharing and leads",
    rows: [
      ["View-only share links, open or invite-only", false, false, true],
      ["Your listing page linked from the shared analysis", false, false, true],
      [
        "Lead capture: visitors verify by email or text to unlock the full analysis",
        false,
        false,
        true,
      ],
      [
        "Open house dates with add-to-calendar, a Request a tour button and one-tap social sharing",
        false,
        false,
        true,
      ],
      ["Leads tab with follow-up status, and an email for every new lead", false, false, true],
      ["Your logo and details on every PDF page, video and shared analysis", false, false, true],
    ],
  },
  {
    group: "Tools",
    rows: [
      [
        "16 calculators: mortgage, down payment, land transfer tax and more",
        true,
        true,
        true,
      ],
      ["Saved calculator figures in the PDF and chat", true, true, true],
      ["PDF download with clickable contents", true, true, true],
      ["Dashboard with your analyses over time", true, true, true],
      ["Support", "Email", "Email", "Priority"],
    ],
  },
];

/** The badge on each paid plan: who it's for. */
const AUDIENCE: Partial<Record<(typeof PLANS)[number]["id"], string>> = {
  starter: "For buyers",
  pro: "For sellers",
};

const GROUP_ICONS: Record<string, LucideIcon> = {
  "Analyses and chat": MessageSquareTextIcon,
  "The analysis": MapIcon,
  Marketing: MegaphoneIcon,
  "Sharing and leads": UserPlusIcon,
  Tools: CalculatorIcon,
};
const GROUP_ACCENTS: Record<string, string> = {
  "Analyses and chat": SECTION_ACCENT.overview,
  "The analysis": SECTION_ACCENT.amenities,
  Marketing: SECTION_ACCENT.marketing,
  "Sharing and leads": SECTION_ACCENT.leads,
  Tools: SECTION_ACCENT.calculators,
};

function Mark({ value }: { value: Cell }) {
  if (typeof value === "string")
    return <span className="text-sm font-medium">{value}</span>;
  return value ? (
    <CheckIcon aria-label="Included" className="size-4 text-foreground" />
  ) : (
    <MinusIcon
      aria-label="Not included"
      className="size-4 text-foreground/30"
    />
  );
}

export function Pricing() {
  const id = useId();
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className={BAND.plain}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead
            id="pricing-title"
            icon={WalletCardsIcon}
            accent={SECTION_ACCENT.overview}
            eyebrow="Pricing"
            title="Analyse every home on your list."
            lede={`Start free with two full analyses, enough to compare two homes, no card needed. Starter is for buyers: unlimited analyses and AI chat across every tab, with ${PLANS[1].newAreasPer30Days} new neighbourhoods every 30 days (homes near any recent analysis are free). Pro is for selling: ${PLANS[2].newAreasPer30Days} new neighbourhoods, plus the marketing kit, playbook, map video, share links and verified leads. Your first payment is 20% off, applied automatically at checkout. Prices in Canadian dollars, plus applicable sales tax. Cancel anytime.`}
          />
          <ToggleGroup
            aria-label="Billing period"
            value={[billing]}
            onValueChange={(v) => v[0] && setBilling(v[0] as Billing)}
            spacing={0}
            className={cn(WIDGET, "shrink-0 p-0.5")}
          >
            {(
              [
                ["monthly", "Monthly"],
                ["annual", "Annual · 2 months free"],
              ] as const
            ).map(([value, label]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className={cn(
                  "relative rounded-none px-4 text-sm font-medium hover:bg-transparent data-pressed:bg-transparent",
                  billing === value
                    ? "text-background hover:text-background"
                    : "text-foreground/60 hover:text-foreground",
                )}
              >
                {billing === value && (
                  <motion.span
                    layoutId={`billing-${id}`}
                    transition={{
                      type: "spring",
                      bounce: 0.15,
                      duration: 0.45,
                    }}
                    className="absolute inset-0 bg-foreground"
                  />
                )}
                <span className="relative">{label}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {/* The three plans, side by side */}
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {PLANS.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
              className={cn(
                WIDGET,
                "relative flex flex-col p-6 sm:p-8",
                p.highlight && "ring-2 ring-primary dark:ring-primary",
              )}
            >
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-xl font-semibold">{p.name}</h3>
                {AUDIENCE[p.id] && (
                  <Badge variant={p.highlight ? "default" : "secondary"} className="gap-1">
                    {p.highlight && <SparklesIcon data-icon="inline-start" />}
                    {AUDIENCE[p.id]}
                  </Badge>
                )}
              </div>
              <p className="mt-1.5 text-foreground/60">{p.for}</p>
              <p className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-1">
                <span className="text-4xl leading-none font-semibold tracking-tight lg:text-5xl">
                  {p.id === "basic" ? (
                    "Free"
                  ) : (
                    <Rolling
                      value={formatCad(billing === "monthly" ? p.monthly : p.annual)}
                    />
                  )}
                </span>
                {p.id !== "basic" && (
                  <span className="pb-1 text-foreground/55">
                    {billing === "monthly" ? "/ month" : "/ year"}
                  </span>
                )}
              </p>
              <p className="mt-2 mb-8 text-sm text-foreground/55">
                {p.id === "basic"
                  ? `${reportsFeature(p.reports, true)} with AI chat · no card needed`
                  : p.sellerTools
                    ? `Everything in Starter · ${newAreasFeature(p.newAreasPer30Days)} · ${SELLER_TOOLS_FEATURE.toLowerCase()}`
                    : `${reportsFeature(p.reports)} · ${newAreasFeature(p.newAreasPer30Days)} · ${chatFeature(p.chat).toLowerCase()}`}
              </p>
              <Button
                nativeButton={false}
                render={
                  <Link
                    // Sign up, then (paid plans) straight to Stripe Checkout
                    // for this plan and billing period; Basic lands on the
                    // dashboard with its free report.
                    href={`/sign-up?redirect_url=${encodeURIComponent(
                      p.id === "basic"
                        ? "/dashboard"
                        : `/billing/checkout?plan=${p.id}&interval=${billing}`,
                    )}`}
                  />
                }
                variant={p.highlight ? "default" : "outline"}
                className="mt-auto h-12 w-full px-6 text-base"
              >
                {p.id === "basic" ? "Start free" : `Choose ${p.name}`}
              </Button>
            </motion.div>
          ))}
        </div>
        <p className="mt-4 text-sm text-foreground/55">
          {NEIGHBOURHOOD_NOTE} {PRICE_CHANGE_NOTE}
        </p>

        {/* Everything each plan includes */}
        <div className={cn(WIDGET, "mt-4 overflow-x-auto px-2 pb-2 sm:px-4")}>
          <Table className="min-w-[42rem]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[52%]">
                  <span className="sr-only">Feature</span>
                </TableHead>
                <TableHead className="text-foreground">Basic</TableHead>
                <TableHead className="text-foreground">Starter</TableHead>
                <TableHead className="text-foreground">Pro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {FEATURES.map((g) => (
                <Fragment key={g.group}>
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={4}
                      className="pt-8 text-[13px] font-semibold text-foreground/55"
                    >
                      <span className="flex items-center gap-2">
                        <IconTile icon={GROUP_ICONS[g.group]} accent={GROUP_ACCENTS[g.group]} size="sm" />
                        {g.group}
                      </span>
                    </TableCell>
                  </TableRow>
                  {g.rows.map(([label, basic, starter, pro]) => (
                    <TableRow key={`${g.group}-${label}`}>
                      <TableCell className="py-3 whitespace-normal text-foreground/80">
                        {label}
                      </TableCell>
                      <TableCell className="py-3">
                        <Mark value={basic} />
                      </TableCell>
                      <TableCell className="py-3">
                        <Mark value={starter} />
                      </TableCell>
                      <TableCell className="py-3">
                        <Mark value={pro} />
                      </TableCell>
                    </TableRow>
                  ))}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </section>
  );
}
