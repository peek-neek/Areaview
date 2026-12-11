// Cuts the homepage copies of the product films: the same films we market
// with, less the branded scenes (the logo cards, the outros, "Introducing
// Areaview"). Reads public/videos/areaview-*.mp4 and writes the cut films
// and their posters to public/videos/homepage/.
//
// Cuts are by scene id, read from each film's own timeline, so a re-render
// that moves a scene still cuts in the right place. Re-run after encoding a
// new web copy of any film:
//
//   npm run homepage:videos
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const FPS = 30;
const SRC = "public/videos";
const OUT = "public/videos/homepage";

type Word = { word: string; start: number; end: number };
type Scene = { id: string; from: number; durationInFrames: number; voFrames: number; words: Word[] };
type Film = {
  /** public/videos/areaview-<name>.mp4 */
  name: string;
  timeline: string;
  /** Scenes to drop: the ones that carry the brand. */
  drop: string[];
  /**
   * A spoken brand mention inside a kept scene: cut from the pause before
   * `word` to the end of the scene's narration (picture and sound together).
   */
  snip?: { scene: string; word: string };
  /** The poster's second, in the cut film. Keep in step with `posterAt` on the page. */
  posterAt: number;
};

const FILMS: Film[] = [
  // Hero: the logo above the search box, and the logo outro.
  // Its chat scene also says "And Areaview even works inside ChatGPT and Claude."
  {
    name: "launch",
    timeline: "src/video/launch/timeline.ts",
    drop: ["reveal", "cta"],
    snip: { scene: "chat", word: "And" },
    posterAt: 3,
  },
  // Tour: "Introducing Areaview", then the pause into the logo, and the logo.
  { name: "brand", timeline: "src/video/features/brand/timeline.ts", drop: ["intro", "stop", "logo"], posterAt: 14 },
  { name: "howto", timeline: "src/video/howto/timeline.ts", drop: ["cta"], posterAt: 40 },
  { name: "chat", timeline: "src/video/features/chat/timeline.ts", drop: ["cta"], posterAt: 20 },
  { name: "compare", timeline: "src/video/features/compare/timeline.ts", drop: ["cta"], posterAt: 26 },
  { name: "share-leads", timeline: "src/video/features/share/timeline.ts", drop: ["cta"], posterAt: 20 },
];

/** Remotion's bundled ffmpeg/ffprobe (no system install needed). */
const remotion = (tool: "ffmpeg" | "ffprobe", args: string[]) =>
  execFileSync("npx", ["--no-install", "remotion", tool, ...args], { encoding: "utf8" });

const hasAudio = (file: string) =>
  remotion("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file]).trim() !== "";

/** The frames a snip removes, from the scene's words (narration starts `voLead` in). */
function snipRange(scenes: Scene[], snip: NonNullable<Film["snip"]>, voLead: number): [number, number] {
  const s = scenes.find((x) => x.id === snip.scene);
  if (!s) throw new Error(`no scene ${snip.scene}`);
  const i = s.words.findIndex((w) => w.word.replace(/\W/g, "") === snip.word);
  if (i < 1) throw new Error(`no "${snip.word}" after the first word of ${snip.scene}`);
  const pause = (s.words[i - 1].end + s.words[i].start) / 2;
  return [s.from + voLead + Math.round(pause * FPS), s.from + voLead + s.voFrames + 3];
}

/** The frame ranges kept: every frame outside the cuts, as runs. */
function keptRanges(total: number, cuts: [number, number][]) {
  const ranges: [number, number][] = [];
  let at = 0;
  for (const [a, b] of [...cuts].sort((x, y) => x[0] - y[0])) {
    if (a > at) ranges.push([at, a]);
    at = Math.max(at, b);
  }
  if (at < total) ranges.push([at, total]);
  return ranges;
}

mkdirSync(OUT, { recursive: true });

for (const film of FILMS) {
  const { SCENES, VO_LEAD } = (await import(join(process.cwd(), film.timeline))) as { SCENES: Scene[]; VO_LEAD: number };
  const missing = film.drop.filter((id) => !SCENES.some((s) => s.id === id));
  if (missing.length) throw new Error(`${film.name}: no scene ${missing.join(", ")}`);

  const src = join(SRC, `areaview-${film.name}.mp4`);
  const out = join(OUT, `areaview-${film.name}.mp4`);
  const total = SCENES.reduce((n, s) => Math.max(n, s.from + s.durationInFrames), 0);
  const cuts: [number, number][] = SCENES.filter((s) => film.drop.includes(s.id)).map((s) => [s.from, s.from + s.durationInFrames]);
  if (film.snip) cuts.push(snipRange(SCENES, film.snip, VO_LEAD));
  const ranges = keptRanges(total, cuts);
  const audio = hasAudio(src);

  // Each kept range is its own input, seeked to the frame (this ffmpeg build
  // has no setpts, so a seeked input is how each part starts at zero). The
  // sound fades over 40 ms at every cut, so a join never clicks.
  const inputs: string[] = [];
  const parts: string[] = [];
  const labels: string[] = [];
  ranges.forEach(([a, b], i) => {
    const len = (b - a) / FPS;
    inputs.push("-ss", String(a / FPS), "-t", String(len), "-i", src);
    labels.push(`[${i}:v]`);
    if (audio) {
      parts.push(`[${i}:a]volume='min(1,min(t/0.04,(${len}-t)/0.04))':eval=frame[a${i}]`);
      labels.push(`[a${i}]`);
    }
  });
  parts.push(`${labels.join("")}concat=n=${ranges.length}:v=1:a=${audio ? 1 : 0}${audio ? "[v][a]" : "[v]"}`);

  remotion("ffmpeg", [
    "-y", "-loglevel", "error", ...inputs,
    "-filter_complex", parts.join(";"),
    "-map", "[v]", ...(audio ? ["-map", "[a]"] : []),
    "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-pix_fmt", "yuv420p",
    ...(audio ? ["-c:a", "aac", "-b:a", "128k"] : []),
    "-movflags", "+faststart", out,
  ]);

  // The poster is the cut film's own frame at posterAt, so playback starts on it.
  remotion("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", String(film.posterAt), "-i", out,
    "-frames:v", "1", "-q:v", "3", join(OUT, `areaview-${film.name}-poster.jpg`),
  ]);

  const kept = ranges.reduce((s, [a, b]) => s + b - a, 0) / FPS;
  const cutList = cuts.map(([a, b]) => `${(a / FPS).toFixed(2)}–${(b / FPS).toFixed(2)}s`).join(", ");
  console.log(`${film.name}: cut ${cutList}; ${kept.toFixed(1)}s kept`);
}
