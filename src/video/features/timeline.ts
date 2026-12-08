// The clock shared by the feature films. Each scene lasts its narration plus
// some air, rounded up to whole beats of the 100 BPM music bed, so every cut
// lands on a beat. The music generator reads each film's timeline too.

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const BPM = 100;
/** One beat in frames (0.6 s at 100 BPM). */
export const BEAT = (FPS * 60) / BPM;
/** Narration starts this many frames into its scene. */
export const VO_LEAD = 6;
/** Frames kept after the narration ends, before rounding up to a beat. */
const TAIL = 10;

export type Word = { word: string; start: number; end: number };
export type VoEntry = { id: string; vo: string; duration: number; words: Word[] };
export type TimelineScene<Id extends string> = {
  id: Id;
  from: number;
  durationInFrames: number;
  voFrames: number;
  words: Word[];
};

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Builds a film's timeline from its script and recorded narration.
 * `extra` gives scenes that need to breathe longer than their line (frames).
 */
export function makeTimeline<Id extends string>(feature: string, script: readonly { id: Id }[], vo: VoEntry[], extra: Partial<Record<Id, number>> = {}) {
  const byId = new Map(vo.map((e) => [e.id, e]));
  let from = 0;
  const scenes: TimelineScene<Id>[] = script.map(({ id }) => {
    const v = byId.get(id);
    if (!v) throw new Error(`No narration for "${id}": run npm run feature:voiceover -- ${feature}`);
    const voFrames = Math.ceil(v.duration * FPS);
    const raw = VO_LEAD + voFrames + TAIL + (extra[id] ?? 0);
    const durationInFrames = Math.ceil(raw / BEAT) * BEAT;
    const scene = { id, from, durationInFrames, voFrames, words: v.words };
    from += durationInFrames;
    return scene;
  });
  const total = scenes.reduce((s, x) => s + x.durationInFrames, 0);
  const sceneById = (id: Id) => scenes.find((s) => s.id === id)!;

  /**
   * The frame (relative to the scene's start) at which the narration says
   * `word` (its `nth` occurrence, 0-based). Falls back to `fallback` when the
   * transcript spells it differently, so a re-recording never breaks a scene.
   */
  function wordFrame(id: Id, word: string, fallback: number, nth = 0): number {
    const hit = sceneById(id).words.filter((w) => norm(w.word) === norm(word))[nth];
    return hit ? VO_LEAD + Math.round(hit.start * FPS) : fallback;
  }

  /** Whether narration is playing at a global frame (for ducking the music). */
  function isSpeaking(globalFrame: number): boolean {
    return scenes.some((s) => {
      const local = globalFrame - s.from - VO_LEAD;
      return local >= -6 && local <= s.voFrames + 4;
    });
  }

  return { SCENES: scenes, TOTAL_FRAMES: total, sceneById, wordFrame, isSpeaking };
}
