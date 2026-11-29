"use client";

import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  CalculatorIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  GaugeIcon,
  GraduationCapIcon,
  Link2Icon,
  type LucideIcon,
  MegaphoneIcon,
  MessageSquareTextIcon,
  ShieldAlertIcon,
  ShoppingBasketIcon,
  TrainFrontIcon,
  VideoIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";
import { EASE } from "./shared";

export type ExplorerChapter = {
  id: string;
  name: string;
  title: string;
  body: string;
  points: { lead: string; text: string }[];
  visual: React.ReactNode;
};

const ICONS: Record<string, LucideIcon> = {
  amenities: ShoppingBasketIcon,
  commute: TrainFrontIcon,
  schools: GraduationCapIcon,
  safety: ShieldAlertIcon,
  score: GaugeIcon,
  marketing: MegaphoneIcon,
  video: VideoIcon,
  playbook: ClipboardCheckIcon,
  calculators: CalculatorIcon,
  pdf: FileTextIcon,
  share: Link2Icon,
  chat: MessageSquareTextIcon,
  compare: ArrowLeftRightIcon,
};

/** The order agents work in: learn the area, market it, then present it. */
const GROUPS = [
  { label: "Know the area", ids: ["amenities", "commute", "schools", "safety", "score"] },
  { label: "Market the listing", ids: ["marketing", "video", "playbook"] },
  { label: "Present and decide", ids: ["pdf", "share", "calculators", "compare", "chat"] },
];

/**
 * Every report feature in one place: pick one on the left, see it working
 * on the right. All panels stay in the page (for search engines and
 * /#feature links); only the chosen one is shown.
 */
export function FeatureExplorer({ chapters }: { chapters: ExplorerChapter[] }) {
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const order = GROUPS.flatMap((g) => g.ids).filter((id) => byId.has(id));
  const [active, setActive] = useState(order[0]);
  const reduce = useReducedMotion();

  // /#schools (from a link elsewhere) opens that feature.
  useEffect(() => {
    const open = (id: string) => byId.has(id) && setActive(id);
    const onHash = (e: Event) => open((e as CustomEvent<string>).detail);
    open(decodeURIComponent(window.location.hash.slice(1)));
    window.addEventListener("site:hash", onHash);
    return () => window.removeEventListener("site:hash", onHash);
    // byId is rebuilt each render from the same chapters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = order[(order.indexOf(active) + 1) % order.length];

  return (
    <Tabs
      value={active}
      onValueChange={(v) => setActive(String(v))}
      orientation="vertical"
      className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12"
    >
      {/* The list: a sticky column on desktop, a scrolling row on phones */}
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:sticky lg:top-24 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0">
        <TabsList
          variant="line"
          aria-label="Report features"
          className="flex h-auto! w-max flex-row! items-stretch gap-1 p-0 lg:w-full lg:flex-col! lg:gap-0"
        >
          {GROUPS.map((g) => (
            <div key={g.label} className="contents lg:block lg:pb-4">
              <p className="hidden px-3 pb-1.5 text-xs font-medium text-foreground/45 lg:block">
                {g.label}
              </p>
              {g.ids
                .filter((id) => byId.has(id))
                .map((id) => {
                  const Icon = ICONS[id] ?? GaugeIcon;
                  return (
                    <TabsTrigger
                      key={id}
                      value={id}
                      className={cn(
                        "h-10 shrink-0 justify-start gap-2.5 rounded-none border border-border! bg-card px-3 text-sm font-normal text-foreground/65 after:hidden lg:w-full lg:border-0! lg:bg-transparent",
                        // ! beats the line variant's own active styles.
                        "data-active:border-foreground! data-active:bg-foreground! data-active:text-background! lg:data-active:bg-card! lg:data-active:font-medium lg:data-active:text-foreground! lg:data-active:shadow-[inset_3px_0_0_var(--color-primary)]!",
                      )}
                    >
                      <Icon aria-hidden className="size-4 opacity-70" />
                      {byId.get(id)!.name}
                    </TabsTrigger>
                  );
                })}
            </div>
          ))}
        </TabsList>
      </div>

      <div className="min-w-0">
        {order.map((id) => {
          const c = byId.get(id)!;
          return (
            <TabsContent key={id} value={id} keepMounted id={id} className="text-base">
              <AnimatePresence mode="wait" initial={false}>
                {active === id && (
                  <motion.div
                    key={id}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="grid gap-8"
                  >
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-10">
                      <h3 className="text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.1] font-semibold tracking-tight text-balance">
                        {c.title}
                      </h3>
                      <p className="leading-relaxed text-foreground/70 text-pretty lg:pt-1">
                        {c.body}
                      </p>
                    </div>
                    <div>{c.visual}</div>
                    <ul className="grid gap-x-8 gap-y-4 border-t pt-6 sm:grid-cols-3">
                      {c.points.map((p) => (
                        <li key={p.lead} className="text-sm leading-relaxed text-foreground/65">
                          <span className="block font-medium text-foreground">{p.lead}</span>
                          {p.text}
                        </li>
                      ))}
                    </ul>
                    <div>
                      <Button
                        variant="outline"
                        onClick={() => setActive(next)}
                        className="group h-10 gap-2 rounded-none bg-card px-4"
                      >
                        Next: {byId.get(next)!.name}
                        <ArrowRightIcon
                          data-icon="inline-end"
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              {/* Inactive panels keep their words for search engines. */}
              {active !== id && (
                <div className="sr-only">
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                </div>
              )}
            </TabsContent>
          );
        })}
      </div>
    </Tabs>
  );
}
