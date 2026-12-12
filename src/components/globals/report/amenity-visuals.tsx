"use client";

// The Amenities tab's top row: how much is close (a reach chart) and the
// everyday essentials at a glance. Both filter the tab when clicked.
import { GaugeIcon, SparklesIcon } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useTravelMode } from "@/components/globals/travel-mode";
import {
  CORE_AMENITY_CATEGORIES,
  type AmenitiesData,
  type AmenityCategoryId,
} from "@/lib/report-sections";
import { AMENITY_ICONS } from "./amenity-icons";
import { DashCard } from "./dash-card";
import { SECTION_ACCENT, tint } from "./section-theme";

const ACCENT = SECTION_ACCENT.amenities;

/** Time bands, closest first; the last is open-ended. */
const BANDS = [
  { max: 5, label: "≤5" },
  { max: 10, label: "6–10" },
  { max: 15, label: "11–15" },
  { max: 20, label: "16–20" },
  { max: Infinity, label: "20+" },
] as const;

/** Close enough to count as "on your doorstep". */
const CLOSE_MINUTES = 15;

/** The everyday ones, in the order people ask about them. */
const ESSENTIALS: AmenityCategoryId[] = [
  "groceries",
  "pharmacies",
  "parks",
  "cafes",
  "restaurants",
  "gyms",
  "doctors",
  "healthcare",
];

export function AmenitiesOverview({
  amenities,
  onPick,
}: {
  amenities: AmenitiesData;
  onPick: (id: AmenityCategoryId) => void;
}) {
  const travel = useTravelMode();
  // Core categories only: on-demand ones aren't there until opened.
  const nearest = CORE_AMENITY_CATEGORIES.map((c) => {
    const place = amenities.categories[c.id]?.[0];
    return { category: c, place, minutes: place ? travel.time(place).minutes : null };
  });
  const found = nearest.filter((n) => n.minutes != null);
  const close = found.filter((n) => n.minutes! <= CLOSE_MINUTES).length;
  const bands = BANDS.map((band, i) => {
    const lo = i === 0 ? -Infinity : BANDS[i - 1].max;
    return { ...band, items: found.filter((n) => n.minutes! > lo && n.minutes! <= band.max) };
  });
  const tallest = Math.max(1, ...bands.map((b) => b.items.length));
  const essentials = ESSENTIALS.map((id) => nearest.find((n) => n.category.id === id)).filter(
    (n): n is (typeof nearest)[number] => n != null,
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <DashCard title="What's close" icon={GaugeIcon} accent={ACCENT} className="lg:col-span-5">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums" style={{ color: ACCENT }}>
            {close}
            <span className="text-lg text-foreground/35">/{CORE_AMENITY_CATEGORIES.length}</span>
          </span>
          <span className="text-xs text-foreground/55">
            kinds of place within {CLOSE_MINUTES} min {travel.verb}
          </span>
        </div>

        {/* Columns of categories by how far the nearest one is. */}
        <div className="mt-5 grid h-36 grid-cols-5 items-end gap-2">
          {bands.map((b, i) => {
            const strength = 90 - i * 17;
            return (
              <div key={b.label} className="flex h-full flex-col justify-end">
                <span className="mb-1 text-center text-xs font-semibold tabular-nums">{b.items.length}</span>
                <motion.div
                  className="w-full"
                  style={{ backgroundColor: tint(ACCENT, strength), originY: 1 }}
                  title={b.items.map((n) => n.category.label).join(", ") || "None"}
                  initial={{ height: 0 }}
                  whileInView={{ height: `${Math.max(4, (b.items.length / tallest) * 100)}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.55, delay: i * 0.06, ease: "easeOut" }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 grid grid-cols-5 gap-2 border-t pt-1.5">
          {bands.map((b) => (
            <span key={b.label} className="text-center text-[10px] text-foreground/50 tabular-nums">
              {b.label} min
            </span>
          ))}
        </div>
      </DashCard>

      <DashCard title="Everyday essentials" icon={SparklesIcon} accent={ACCENT} className="lg:col-span-7">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {essentials.map(({ category, place, minutes }, i) => {
            const Icon = AMENITY_ICONS[category.id];
            const near = minutes != null && minutes <= CLOSE_MINUTES;
            return (
              <motion.div
                key={category.id}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.035 }}
              >
                <Button
                  variant="outline"
                  disabled={!place}
                  onClick={() => onPick(category.id)}
                  className="group/ess h-auto w-full flex-col items-start gap-2 bg-card p-3 text-left whitespace-normal hover:bg-card hover:shadow-[0_8px_20px_-12px_rgb(0_0_0/0.35)]"
                  style={{ borderColor: near ? tint(category.color, 35) : undefined }}
                >
                  <span className="flex w-full items-center justify-between">
                    <span
                      aria-hidden
                      className="grid size-7 place-items-center [&_svg]:size-4"
                      style={{ backgroundColor: tint(category.color, 14), color: category.color }}
                    >
                      <Icon />
                    </span>
                    <span className="text-lg leading-none font-semibold tabular-nums">
                      {minutes != null ? (
                        <>
                          {minutes}
                          <span className="ml-0.5 text-[11px] font-normal text-foreground/50">min</span>
                        </>
                      ) : (
                        <span className="text-xs font-normal text-foreground/40">—</span>
                      )}
                    </span>
                  </span>
                  <span className="w-full min-w-0">
                    <span className="block text-[13px] leading-tight font-semibold">{category.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-foreground/50">
                      {place?.name ?? "None nearby"}
                    </span>
                  </span>
                </Button>
              </motion.div>
            );
          })}
        </div>
      </DashCard>
    </div>
  );
}
