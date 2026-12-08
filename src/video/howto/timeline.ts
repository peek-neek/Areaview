import { SCRIPT, type SceneId } from "./script";
import VO from "./vo.json";

// The how-to film's clock. Each scene lasts its narration plus some air,
// rounded up to whole beats of the 90 BPM music bed, so every cut lands on
// a beat. The music generator reads this file too.

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const BPM = 90;
/** One beat in frames (2/3 s at 90 BPM). */
export const BEAT = (FPS * 60) / BPM;

/** Narration starts this many frames into its scene. */
export const VO_LEAD = 8;
/** Frames kept after the narration ends, before rounding up to a beat. */
const TAIL = 16;
/** Scenes that need to breathe longer than their narration (frames). */
const EXTRA: Partial<Record<SceneId, number>> = {
  hook: 12,
  create: 10,
  travel: 8,
  rewrite: 10,
  chat: 24,
  pdf: 30,
  compare: 26,
  cta: 100,
};

export type Word = { word: string; start: number; end: number };
type VoEntry = { id: string; vo: string; duration: number; words: Word[] };

const byId = new Map((VO as VoEntry[]).map((e) => [e.id, e]));

export type TimelineScene = {
  id: SceneId;
  from: number;
  durationInFrames: number;
  voFrames: number;
  words: Word[];
};

export const SCENES: TimelineScene[] = (() => {
  let from = 0;
  return SCRIPT.map(({ id }) => {
    const vo = byId.get(id);
    if (!vo) throw new Error(`No narration for "${id}": run npm run howto:voiceover`);
    const voFrames = Math.ceil(vo.duration * FPS);
    const raw = VO_LEAD + voFrames + TAIL + (EXTRA[id] ?? 0);
    const durationInFrames = Math.ceil(raw / BEAT) * BEAT;
    const scene = { id, from, durationInFrames, voFrames, words: vo.words };
    from += durationInFrames;
    return scene;
  });
})();

export const TOTAL_FRAMES = SCENES.reduce((s, x) => s + x.durationInFrames, 0);

export const sceneById = (id: SceneId) => SCENES.find((s) => s.id === id)!;

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * The frame (relative to the scene's start) at which the narration says
 * `word` (its `nth` occurrence, 0-based). Falls back to `fallback` when the
 * transcript spells it differently, so a re-recording never breaks a scene.
 */
export function wordFrame(id: SceneId, word: string, fallback: number, nth = 0): number {
  const target = norm(word);
  const hits = sceneById(id).words.filter((w) => norm(w.word) === target);
  const hit = hits[nth];
  return hit ? VO_LEAD + Math.round(hit.start * FPS) : fallback;
}

/** Whether narration is playing at a global frame (for ducking the music). */
export function isSpeaking(globalFrame: number): boolean {
  return SCENES.some((s) => {
    const local = globalFrame - s.from - VO_LEAD;
    return local >= -6 && local <= s.voFrames + 4;
  });
}
