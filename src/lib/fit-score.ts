import { z } from "zod";
import type { MarketFactor } from "./market-score";

// A home's fit for one buyer: the analysis's own factors (the same ones as
// the sell / rent / buy score), weighted by what that buyer says matters.
// Rule-based and free; nothing about who lives in the area is used.

export const FIT_FACTORS = [
  { id: "errands", label: "Everyday errands", hint: "Groceries, pharmacy, cafés and a park close by" },
  { id: "transit", label: "Transit", hint: "Subway, GO, LRT and bus stops within reach" },
  { id: "commute", label: "Commute", hint: "Getting downtown and to the airport" },
  { id: "schools", label: "Schools", hint: "Nearby schools and their results" },
  { id: "safety", label: "Safety", hint: "Crime compared with the province" },
  { id: "environment", label: "Quiet and dry", hint: "Away from highways, rail and flood areas" },
  { id: "upside", label: "Growth nearby", hint: "Transit and projects being built" },
  { id: "price", label: "Affordability", hint: "Income a buyer needs at the list price" },
] as const;
export type FitFactorId = (typeof FIT_FACTORS)[number]["id"];

export const FIT_WEIGHTS = [
  { value: 0, label: "Skip" },
  { value: 1, label: "Nice to have" },
  { value: 2, label: "Important" },
  { value: 3, label: "Must-have" },
] as const;
export type FitWeight = 0 | 1 | 2 | 3;

/** How much each level counts: a must-have outweighs four nice-to-haves. */
const MULTIPLIER: Record<FitWeight, number> = { 0: 0, 1: 1, 2: 2, 3: 4 };

/** Below this a must-have is flagged as missed. */
const MISSED = 0.4;

const ids = FIT_FACTORS.map((f) => f.id) as [FitFactorId, ...FitFactorId[]];
export const fitPrioritiesSchema = z.partialRecord(z.enum(ids), z.number().int().min(0).max(3));
export type FitPriorities = Partial<Record<FitFactorId, FitWeight>>;

export const weightOf = (priorities: FitPriorities, id: FitFactorId): FitWeight => priorities[id] ?? 1;

export const FIT_LEVELS = [
  { min: 80, label: "Great fit", color: "#16a34a" },
  { min: 65, label: "Good fit", color: "#65a30d" },
  { min: 50, label: "Mixed fit", color: "#ca8a04" },
  { min: 0, label: "Poor fit", color: "#ea580c" },
] as const;

export type FitRow = {
  id: FitFactorId;
  label: string;
  weight: FitWeight;
  /** 0 … 1. */
  score: number;
  /** The fact behind it, e.g. "Groceries 4 min walk". */
  detail: string;
};

export type FitScore = {
  /** 0 … 100. */
  percent: number;
  label: string;
  color: string;
  /** What counts, most important first, then best first. */
  rows: FitRow[];
  /** Must-haves this home falls short on. */
  missed: FitRow[];
  /** Priorities the analysis has no data for (e.g. affordability without a list price). */
  unscored: FitFactorId[];
};

/** The fit, or null when nothing they care about can be scored yet. */
export function fitScore(factors: MarketFactor[], priorities: FitPriorities): FitScore | null {
  const byId = new Map(factors.map((f) => [f.id, f]));
  const rows: FitRow[] = [];
  const unscored: FitFactorId[] = [];
  for (const { id, label } of FIT_FACTORS) {
    const weight = weightOf(priorities, id);
    if (weight === 0) continue;
    const factor = byId.get(id);
    if (!factor) {
      unscored.push(id);
      continue;
    }
    rows.push({ id, label, weight, score: factor.score, detail: factor.detail });
  }
  const total = rows.reduce((sum, r) => sum + MULTIPLIER[r.weight], 0);
  if (total === 0) return null;
  const percent = Math.round(
    (rows.reduce((sum, r) => sum + r.score * MULTIPLIER[r.weight], 0) / total) * 100,
  );
  const level = FIT_LEVELS.find((l) => percent >= l.min)!;
  rows.sort((a, b) => b.weight - a.weight || b.score - a.score);
  return {
    percent,
    label: level.label,
    color: level.color,
    rows,
    missed: rows.filter((r) => r.weight === 3 && r.score < MISSED),
    unscored,
  };
}
