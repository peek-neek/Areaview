"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrandMark } from "@/components/globals/brand-mark";
import { SampleTag, EASE, useAutoCycle } from "../shared";
import { SAMPLE_HOME } from "../sample";

/** One scene: a line from the home to a place, its time and the caption. */
const SCENES = [
  {
    to: [0.74, 0.3],
    label: "Ashgrove Fresh Market",
    time: "7 min walk",
    caption: "Fresh groceries, a seven-minute walk away.",
  },
  {
    to: [0.22, 0.24],
    label: "Oakville GO",
    time: "5 min drive",
    caption: "Oakville GO is a five-minute drive.",
  },
  {
    to: [0.3, 0.72],
    label: "Hollowbrook Public School",
    time: "8 min walk",
    caption: "An elementary school eight minutes on foot.",
  },
] as const;

const HOME: [number, number] = [0.52, 0.5];
const W = 270;
const H = 480;

export function VideoVisual() {
  const { ref, index, inView } = useAutoCycle(SCENES.length, 3000);
  const reduce = useReducedMotion();
  const scene = SCENES[index];
  const [hx, hy] = [HOME[0] * W, HOME[1] * H];
  const [px, py] = [scene.to[0] * W, scene.to[1] * H];

  return (
    <div ref={ref} className="flex flex-col items-center">
      <div className="relative aspect-9/16 w-[min(17rem,78%)] overflow-hidden border-[6px] border-foreground bg-[#ece9e4] dark:bg-[#1f1e1c] shadow-[0_24px_48px_-20px_rgb(0_0_0/0.45)]">
        {/* Streets */}
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden>
          {[70, 150, 250, 340, 420].map((y) => (
            <line key={`h${y}`} x1={0} x2={W} y1={y} y2={y + 18} className="stroke-white dark:stroke-[#2f2e2b]" strokeWidth={7} />
          ))}
          {[40, 120, 200].map((x) => (
            <line key={`v${x}`} x1={x} x2={x + 24} y1={0} y2={H} className="stroke-white dark:stroke-[#2f2e2b]" strokeWidth={7} />
          ))}
          <rect x={150} y={360} width={70} height={50} className="fill-[#d7e8cf] dark:fill-[#1f2e22]" />
          <rect x={20} y={180} width={60} height={40} className="fill-[#d7e8cf] dark:fill-[#1f2e22]" />

          {/* The route */}
          <motion.path
            key={index}
            d={`M ${hx} ${hy} Q ${(hx + px) / 2 + 30} ${(hy + py) / 2 - 30} ${px} ${py}`}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth={4}
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={inView ? { pathLength: 1 } : undefined}
            transition={{ duration: 1, ease: EASE }}
          />
          <circle cx={px} cy={py} r={7} fill="var(--color-primary)" stroke="#fff" strokeWidth={3} />
          <circle cx={hx} cy={hy} r={10} fill="#161614" stroke="#fff" strokeWidth={3} />
        </svg>

        {/* Story progress, one bar per scene */}
        <div aria-hidden className="absolute inset-x-3 top-3 flex gap-1">
          {SCENES.map((s, i) => (
            <span key={s.label} className="h-1 flex-1 bg-foreground/15">
              <span
                className={`block h-full bg-foreground transition-[width] duration-300 ${i <= index ? "w-full" : "w-0"}`}
              />
            </span>
          ))}
        </div>

        <div className="absolute inset-x-3 top-7 text-[11px] font-semibold text-foreground">
          {SAMPLE_HOME.street}
        </div>

        {/* Place and travel time */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.label}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, delay: reduce ? 0 : 0.6, ease: EASE }}
            className="absolute inset-x-3 bottom-20 bg-card px-3 py-2 shadow-sm"
          >
            <p className="truncate text-xs font-semibold">{scene.label}</p>
            <p className="text-[11px] font-medium text-primary">{scene.time}</p>
          </motion.div>
        </AnimatePresence>

        {/* Caption, as burned into the video, over a shade for contrast */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
        <AnimatePresence mode="wait">
          <motion.p
            key={scene.caption}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-x-4 bottom-5 text-center text-sm leading-snug font-semibold text-balance text-white [text-shadow:0_1px_6px_rgb(0_0_0/0.7)]"
          >
            {scene.caption}
          </motion.p>
        </AnimatePresence>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-foreground/55">
        <BrandMark className="size-4" />
        Ends on your branding, on Pro
      </p>
      <SampleTag className="mt-3" />
    </div>
  );
}
