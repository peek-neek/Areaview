// The brand film runs on the music's grid: 120 BPM at 30 fps is 15 frames
// a beat and 60 a bar, and every cut, wheel tick and hit lands on it. The
// music script (scripts/feature-video/brand-music.mts) reads the same
// sections, so picture and sound can't drift apart.

export const FPS = 30;
export const BPM = 120;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const BEAT = (60 / BPM) * FPS; // 15
export const BAR = BEAT * 4; // 60

/** The frame at bar `n`, plus `beat` beats (fractions allowed). */
export const bar = (n: number, beat = 0) => Math.round(n * BAR + beat * BEAT);

/** The arrangement, in bars. */
export const SECTIONS = {
  /** Pad, ticking hats and plucks: the type-in. */
  intro: 0,
  /** Plucks on every beat as the sections arrive, a riser into the drop. */
  build: 4,
  /** The groove: the analysis opens. */
  drop: 8,
  /** Half time, filtered: Compare and Ask. */
  break: 16,
  /** The groove again, harder: Share and Leads, then the montage. */
  drop2: 20,
  /** Everything stops: one line typed in silence. */
  stop: 28,
  /** The hit, the logo, the resolve. */
  outro: 29,
  end: 32,
} as const;

export const TOTAL_FRAMES = bar(SECTIONS.end);

/** The shots, in bars; each is a Sequence of its own. */
export const SHOTS = [
  { id: "intro", from: 0, to: 2 },
  { id: "address", from: 2, to: 6 },
  { id: "sections", from: 6, to: 8 },
  { id: "reveal", from: 8, to: 10 },
  { id: "tabs", from: 10, to: 14 },
  { id: "wheel", from: 14, to: 16 },
  { id: "compare", from: 16, to: 18 },
  { id: "ask", from: 18, to: 20 },
  { id: "share", from: 20, to: 22 },
  { id: "unlock", from: 22, to: 24 },
  { id: "leads", from: 24, to: 26 },
  { id: "montage", from: 26, to: 28 },
  { id: "stop", from: 28, to: 29 },
  { id: "logo", from: 29, to: 32 },
] as const;

export type ShotId = (typeof SHOTS)[number]["id"];

export const SCENES = SHOTS.map((s) => ({ id: s.id, from: bar(s.from), durationInFrames: bar(s.to) - bar(s.from), voFrames: 0, words: [] }));
