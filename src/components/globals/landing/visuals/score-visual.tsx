"use client";

import { motion, useReducedMotion } from "motion/react";
import { MARKET_LEVELS } from "@/lib/market-score";
import { SAMPLE_FACTORS } from "../sample";
import { EASE, Frame, SampleTag, useReveal } from "../shared";

const LEVEL = 4 as const;
const LEVELS = [1, 2, 3, 4, 5] as const;
const total = SAMPLE_FACTORS.reduce((a, f) => a + f.weight, 0);
/** What lifts the score most, and what holds it back. */
const HELPS = [...SAMPLE_FACTORS]
  .filter((f) => f.score >= 0.6)
  .sort((a, b) => b.score * b.weight - a.score * a.weight)
  .slice(0, 2);
const DRAG = [...SAMPLE_FACTORS].sort((a, b) => a.score - b.score)[0];
const tone = (score: number) =>
  score >= 0.6 ? "#16a34a" : score >= 0.4 ? "#ca8a04" : "#d10001";

/**
 * The sell / rent ease score as a report shows it: the level on a
 * five-step scale, what helps and what holds it back, then every factor
 * with its weight, its bar and the fact behind it.
 */
export function ScoreVisual() {
  const { ref, inView } = useReveal();
  const reduce = useReducedMotion();
  const level = MARKET_LEVELS[LEVEL];
  const grow = (delay: number) => ({
    initial: { scaleX: reduce ? 1 : 0 },
    animate: inView ? { scaleX: 1 } : undefined,
    transition: { duration: 0.6, delay, ease: EASE },
  });

  return (
    <div ref={ref}>
      <Frame>
        {/* Summary */}
        <div className="grid gap-5 border-b p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
          <div className="flex items-baseline gap-2">
            <span
              className="text-6xl leading-none font-semibold tracking-tighter tabular-nums"
              style={{ color: level.color }}
            >
              {LEVEL}
            </span>
            <span className="text-sm text-foreground/55">
              of 5
              <span className="block text-base font-medium text-foreground">
                {level.label}
              </span>
              <span className="block text-xs">sell / rent / buy score</span>
            </span>
          </div>
          <div className="grid gap-3">
            <div>
              <div className="grid grid-cols-5 gap-1" aria-hidden>
                {LEVELS.map((l) => (
                  <motion.span
                    key={l}
                    {...grow(0.1 + l * 0.06)}
                    className="h-2.5 origin-left"
                    style={{
                      backgroundColor:
                        l <= LEVEL ? level.color : "var(--color-muted)",
                    }}
                  />
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-foreground/50">
                <span>Hard</span>
                <span>Very easy</span>
              </div>
            </div>
            <dl className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              <div className="flex items-center gap-2">
                <dt className="text-foreground/55">Helps most</dt>
                <dd className="font-medium">
                  {HELPS.map((f) => f.label).join(", ")}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="text-foreground/55">Holds it back</dt>
                <dd className="font-medium text-primary">{DRAG.label}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Factors */}
        <ul className="grid sm:grid-cols-2">
          {SAMPLE_FACTORS.map((f, i) => (
            <li
              key={f.label}
              className="border-b px-5 py-3 last:border-b-0 sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0"
            >
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">{f.label}</span>
                <span className="text-xs text-foreground/45 tabular-nums">
                  {Math.round((f.weight / total) * 100)}% weight
                </span>
              </div>
              <span className="mt-2 block h-1.5 bg-muted">
                <motion.span
                  {...grow(0.25 + i * 0.05)}
                  className="block h-full origin-left"
                  style={{
                    width: `${Math.max(6, f.score * 100)}%`,
                    backgroundColor: tone(f.score),
                  }}
                />
              </span>
              <p className="mt-1.5 line-clamp-1 text-xs text-foreground/60">
                {f.detail}
              </p>
            </li>
          ))}
        </ul>
      </Frame>
      <SampleTag className="mt-3" />
    </div>
  );
}
