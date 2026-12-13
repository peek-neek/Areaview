"use client";

import {
  Building2Icon,
  CalendarCheckIcon,
  DoorOpenIcon,
  FileDownIcon,
  GlobeIcon,
  KeyRoundIcon,
  LockOpenIcon,
  type LucideIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TimerIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { IconTile } from "./dash-card";
import type { OpenHouse } from "@/lib/open-house";
import { LeadDialog, type LeadPurpose } from "./lead-dialog";
import { OpenHouseList } from "./open-house";
import { REPORT_TABS, tabAccent, type TabId } from "./report-tabs";
import { ShareUnlockProvider } from "./share-unlock";
import { WIDGET } from "./widget-styles";

export type LeadAgent = {
  name: string;
  brokerage: string;
  phone: string;
  email: string;
  website: string;
  /** URL of their logo or headshot, null for initials. */
  logoSrc: string | null;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const websiteHref = (site: string) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** The sections a full report holds, as their icons (the bottom panel). */
const EVIDENCE: TabId[] = ["amenities", "schools", "commute", "safety", "neighbourhood", "upside"];
const evidenceTabs = REPORT_TABS.filter((t) => (EVIDENCE as string[]).includes(t.id));

/** Three short promises instead of a sentence about them. */
const PROMISES: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheckIcon, label: "Free" },
  { icon: TimerIcon, label: "30 seconds" },
  { icon: KeyRoundIcon, label: "No account" },
];

/**
 * A Pro agent's shared report: who it's from at the top, the report, and a
 * way to get the full PDF (after confirming an email or phone) at both ends.
 * Until the visitor confirms, only Overview and Calculators open (`locked`):
 * the same form then unlocks the rest, and the page reloads its data.
 */
export function LeadCapture({
  token,
  agent,
  smsAvailable,
  locked,
  address,
  openHouses,
  children,
}: {
  token: string;
  agent: LeadAgent;
  smsAvailable: boolean;
  /** The home, for the calendar buttons. */
  address: string;
  /** Upcoming open houses the agent set, soonest first. */
  openHouses: OpenHouse[];
  /** Some shared tabs wait for the visitor to confirm their contact. */
  locked: boolean;
  /** The shared report. */
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [purpose, setPurpose] = useState<LeadPurpose>(locked ? "unlock" : "download");
  const openForm = () => {
    setPurpose(locked ? "unlock" : "download");
    setOpen(true);
  };
  const requestTour = () => {
    setPurpose("tour");
    setOpen(true);
  };
  const ctaLabel = locked ? "Unlock the full analysis" : "Get the full analysis";
  const CtaIcon = locked ? LockOpenIcon : FileDownIcon;

  // Phones: once the agent card scrolls away, a slim bar keeps them in reach.
  const heroRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setHeroVisible(entry!.isIntersecting), {
      rootMargin: "-56px 0px 0px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <AgentHero
        ref={heroRef}
        agent={agent}
        cta={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button onClick={openForm} className="h-11 px-5 text-sm font-semibold">
              <CtaIcon data-icon="inline-start" aria-hidden />
              {ctaLabel}
            </Button>
            <Button variant="outline" onClick={requestTour} className="h-11 bg-card/80 px-5 text-sm font-semibold">
              <CalendarCheckIcon data-icon="inline-start" aria-hidden />
              Request a tour
            </Button>
          </div>
        }
        openHouses={
          openHouses.length > 0 && (
            <OpenHouseStrip slots={openHouses} address={address} />
          )
        }
      />

      <ShareUnlockProvider value={locked ? openForm : null}>{children}</ShareUnlockProvider>

      <ClosingPanel
        agent={agent}
        locked={locked}
        onCta={openForm}
        onTour={requestTour}
        ctaLabel={ctaLabel}
        CtaIcon={CtaIcon}
      />

      {/* Phones only: the agent and the next step, always one tap away. */}
      <AnimatePresence>
        {!heroVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.2)] backdrop-blur-md lg:hidden"
          >
            <div className="flex items-center gap-3">
              <AgentAvatar agent={agent} className="size-10" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{agent.name}</p>
                <p className="truncate text-xs text-foreground/55">Your agent</p>
              </div>
              {agent.phone && (
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={`Call ${agent.name}`}
                  nativeButton={false}
                  render={<a href={telHref(agent.phone)} />}
                  className="size-10"
                >
                  <PhoneIcon aria-hidden />
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                aria-label="Request a tour"
                onClick={requestTour}
                className="size-10"
              >
                <CalendarCheckIcon aria-hidden />
              </Button>
              <Button onClick={openForm} className="h-10 px-4">
                <CtaIcon data-icon="inline-start" aria-hidden />
                {locked ? "Unlock" : "Get PDF"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LeadDialog
        token={token}
        agent={agent}
        smsAvailable={smsAvailable}
        purpose={purpose}
        locked={locked}
        openHouses={openHouses}
        // The verify call remembered the unlock (a cookie): reload the
        // report with every tab.
        onVerified={() => {
          if (locked) router.refresh();
        }}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

export function AgentAvatar({ agent, className }: { agent: LeadAgent; className?: string }) {
  return (
    <Avatar className={className}>
      {agent.logoSrc && <AvatarImage src={agent.logoSrc} alt="" className="bg-white object-contain p-1" />}
      <AvatarFallback className="bg-gradient-to-br from-primary to-[#7c3aed] text-base font-semibold text-white">
        {initials(agent.name)}
      </AvatarFallback>
    </Avatar>
  );
}

/** The agent, front and centre: who prepared this, how to reach them. */
function AgentHero({
  ref,
  agent,
  cta,
  openHouses,
}: {
  ref: React.Ref<HTMLElement>;
  agent: LeadAgent;
  cta: React.ReactNode;
  /** The open house strip along the bottom, when there are any. */
  openHouses?: React.ReactNode;
}) {
  const showBrokerage = agent.brokerage && agent.brokerage !== agent.name;
  return (
    <section
      ref={ref}
      aria-label="Your agent"
      className={`${WIDGET} relative isolate mx-auto mb-6 w-full max-w-[90rem] overflow-hidden`}
    >
      {/* Decoration: soft colour from the brand and the section palette. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-16 size-72 bg-primary/15 blur-3xl" />
        <div className="absolute -top-28 left-1/3 size-64 bg-[#7c3aed]/15 blur-3xl" />
        <div className="absolute -right-10 -bottom-24 size-72 bg-[#2563eb]/15 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] [mask-image:linear-gradient(to_right,black,transparent_70%)] bg-[size:28px_28px] opacity-60" />
      </div>

      <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:gap-8">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="relative shrink-0">
            <AgentAvatar
              agent={agent}
              className="size-16 shadow-[0_8px_20px_-8px_rgb(0_0_0/0.35)] ring-4 ring-card after:hidden sm:size-[4.5rem]"
            />
            <span
              aria-hidden
              className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center bg-emerald-500 text-white ring-[3px] ring-card"
            >
              <SparklesIcon className="size-3.5" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
              Prepared for you by
            </p>
            <p className="mt-0.5 truncate text-xl font-semibold tracking-tight sm:text-2xl">
              {agent.name}
            </p>
            {showBrokerage && (
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-foreground/60">
                <Building2Icon aria-hidden className="size-3.5 shrink-0" />
                {agent.brokerage}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {agent.phone && (
            <ContactAction
              icon={PhoneIcon}
              accent="#16a34a"
              label="Call"
              detail={agent.phone}
              href={telHref(agent.phone)}
            />
          )}
          {agent.email && (
            <ContactAction
              icon={MailIcon}
              accent="#2563eb"
              label="Email"
              detail={agent.email}
              href={`mailto:${agent.email}`}
            />
          )}
          {agent.website && (
            <ContactAction
              icon={GlobeIcon}
              accent="#7c3aed"
              label="Website"
              detail={agent.website.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
              href={websiteHref(agent.website)}
              external
            />
          )}
        </div>

        <div className="flex flex-col gap-2 border-t pt-5 sm:items-start lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {cta}
          <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/55">
            {PROMISES.map((p) => (
              <li key={p.label} className="flex items-center gap-1">
                <p.icon aria-hidden className="size-3.5 text-emerald-600" />
                {p.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {openHouses}
    </section>
  );
}

/** Along the agent card's foot: each upcoming open house, with its calendar button. */
function OpenHouseStrip({ slots, address }: { slots: OpenHouse[]; address: string }) {
  return (
    <div className="flex flex-col gap-3 border-t bg-primary/[0.04] px-5 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
      <p className="flex shrink-0 items-center gap-2 text-sm font-semibold">
        <DoorOpenIcon aria-hidden className="size-4 text-primary" />
        {slots.length > 1 ? "Open houses" : "Open house"}
        <span className="font-normal text-foreground/55">· drop in, no appointment</span>
      </p>
      <OpenHouseList
        slots={slots}
        address={address}
        className="flex-1 gap-x-6 sm:grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]"
      />
    </div>
  );
}

/** A way to reach the agent: a coloured icon, the method, the detail. */
function ContactAction({
  icon,
  accent,
  label,
  detail,
  href,
  external,
}: {
  icon: LucideIcon;
  accent: string;
  label: string;
  detail: string;
  href: string;
  external?: boolean;
}) {
  return (
    <Button
      variant="outline"
      nativeButton={false}
      title={detail}
      render={
        <a
          href={href}
          // Counted in the agent's analytics (share-visit-tracker).
          data-track="contact"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        />
      }
      className="h-auto flex-col gap-1.5 bg-card/80 px-3 py-2.5 backdrop-blur-sm sm:flex-row sm:gap-2.5 sm:py-2 sm:pr-4 sm:pl-2"
    >
      <IconTile icon={icon} accent={accent} size="md" />
      <span className="flex min-w-0 flex-col items-center text-xs sm:items-start">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="hidden max-w-[11rem] truncate font-normal text-foreground/55 sm:block">
          {detail}
        </span>
      </span>
    </Button>
  );
}

/** The last word: what's still waiting, as pictures, and the one button. */
function ClosingPanel({
  agent,
  locked,
  onCta,
  onTour,
  ctaLabel,
  CtaIcon,
}: {
  agent: LeadAgent;
  locked: boolean;
  onCta: () => void;
  onTour: () => void;
  ctaLabel: string;
  CtaIcon: LucideIcon;
}) {
  return (
    <section className="relative isolate mx-auto mt-8 mb-20 w-full max-w-[90rem] overflow-hidden bg-neutral-950 text-white lg:mb-0">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -left-20 size-96 bg-primary/40 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 bg-[#7c3aed]/35 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[auto_1fr_auto] lg:gap-12">
        {/* The sections, as their coloured tiles. */}
        <ul className="grid w-fit grid-cols-3 gap-2.5">
          {evidenceTabs.map((t, i) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.06, type: "spring", bounce: 0.3, visualDuration: 0.4 }}
              className="flex w-20 flex-col items-center gap-1.5 bg-white/[0.06] px-2 py-3 ring-1 ring-white/10 sm:w-24"
            >
              <span
                className="grid size-9 place-items-center text-white shadow-[0_6px_16px_-6px_var(--glow)]"
                style={{ backgroundColor: tabAccent(t.id), "--glow": tabAccent(t.id) } as React.CSSProperties}
              >
                <t.icon aria-hidden className="size-4.5" />
              </span>
              <span className="text-[11px] font-medium text-white/80">{t.label}</span>
            </motion.li>
          ))}
        </ul>

        <div className="space-y-2">
          <p className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {locked ? "The rest of the story is one step away" : "Keep this analysis"}
          </p>
          <p className="max-w-md text-sm text-white/65">
            {locked
              ? "Every score explained, with maps and the numbers, plus a PDF to keep."
              : "Every section as a PDF, with maps and the numbers."}
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:items-end">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={onCta} className="h-12 px-6 text-sm font-semibold shadow-[0_10px_30px_-10px_var(--color-primary)]">
              <CtaIcon data-icon="inline-start" aria-hidden />
              {ctaLabel}
            </Button>
            <Button
              variant="outline"
              onClick={onTour}
              className="h-12 border-white/20 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
            >
              <CalendarCheckIcon data-icon="inline-start" aria-hidden />
              Request a tour
            </Button>
          </div>
          <div className="flex items-center gap-2.5">
            <AgentAvatar agent={agent} className="size-8 after:hidden" />
            <p className="text-xs text-white/60">
              Sent by <span className="font-medium text-white">{agent.name}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
