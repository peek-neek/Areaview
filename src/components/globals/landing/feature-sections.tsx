import {
  ArrowLeftRightIcon,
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
import * as motion from "motion/react-client";
import { cn } from "cn";
import { SECTION_ACCENT } from "@/components/globals/report/section-theme";
import { Badge } from "@/components/ui/badge";
import { EASE } from "./shared";

export type FeatureChapter = {
  id: string;
  name: string;
  /** A short headline: one line at half width. */
  title: string;
  /** One sentence under it. */
  body: string;
  visual: React.ReactNode;
  /** The visual runs to the card's side edges (the films), not inside its padding. */
  bleed?: boolean;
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

/** Each feature in its report section's colour (the same as in the app). */
const ACCENTS: Record<string, string> = {
  amenities: SECTION_ACCENT.amenities,
  commute: SECTION_ACCENT.commute,
  schools: SECTION_ACCENT.schools,
  safety: SECTION_ACCENT.safety,
  score: SECTION_ACCENT.overview,
  marketing: SECTION_ACCENT.marketing,
  video: SECTION_ACCENT.video,
  playbook: SECTION_ACCENT.playbook,
  calculators: SECTION_ACCENT.calculators,
  pdf: SECTION_ACCENT.neighbourhood,
  share: SECTION_ACCENT.leads,
  chat: SECTION_ACCENT.upside,
  compare: SECTION_ACCENT.commute,
};

/** Two to a row, in the order agents work; Share spans the full width. */
const ORDER = [
  "amenities", "commute",
  "schools", "safety",
  "score", "pdf",
  "marketing", "video",
  "playbook", "calculators",
  "share",
  "compare", "chat",
];
const WIDE = new Set(["share"]);

/** A film across a half-width feature card, edge to edge. */
export const FEATURE_FILM_SIZES = "(min-width: 1280px) 596px, (min-width: 1024px) 50vw, 100vw";

/** A film in a feature card: a little taller than 16:9 (the sides crop). */
export const FEATURE_FILM_CLASS = "aspect-[16/10]";

/**
 * Every feature of an analysis as its own card, two to a row. Each card has
 * an id, so /#schools lands on it.
 */
export function FeatureSections({ chapters }: { chapters: FeatureChapter[] }) {
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const items = [
    ...ORDER.flatMap((id) => byId.get(id) ?? []),
    ...chapters.filter((c) => !ORDER.includes(c.id)),
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
      {items.map((c) => (
        <FeatureCard key={c.id} chapter={c} wide={WIDE.has(c.id)} />
      ))}
    </div>
  );
}

function FeatureCard({ chapter: c, wide }: { chapter: FeatureChapter; wide: boolean }) {
  const accent = ACCENTS[c.id] ?? SECTION_ACCENT.overview;
  const Icon = ICONS[c.id] ?? GaugeIcon;
  return (
    <motion.article
      id={c.id}
      aria-labelledby={`${c.id}-title`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, ease: EASE }}
      className={cn(
        "flex min-w-0 scroll-mt-24 flex-col bg-foreground/[0.035] p-6 sm:p-10",
        wide && "lg:col-span-2",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="h-7 gap-1.5 bg-background px-3 text-sm text-foreground/60">
          <Icon style={{ color: accent }} />
          {c.name}
        </Badge>
      </div>
      <h3
        id={`${c.id}-title`}
        className="mt-6 text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-[1.75rem]"
      >
        {c.title}
      </h3>
      <p className="mt-2 text-lg leading-snug text-foreground/55 text-pretty">{c.body}</p>
      {/* The visual fills the rest, centred, so cards in a row match. */}
      <div
        className={cn(
          "mt-8 flex min-w-0 flex-1 flex-col justify-center sm:mt-10",
          c.bleed && "-mx-6 sm:-mx-10",
        )}
      >
        {c.visual}
      </div>
    </motion.article>
  );
}
