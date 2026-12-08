// Writes YouTube captions (SubRip) for the launch video from the narration's
// word timings, placed where each scene's narration starts in the film.
//
//   npm run launch:captions   → launch-video/out/youtube/areaview-launch.en.srt
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

type Word = { word: string; start: number; end: number };
type Scene = { id: string; from: number; words: Word[] };
const tl = (await import(pathToFileURL(path.join(process.cwd(), "src/video/launch/timeline.ts")).href)) as { FPS: number; VO_LEAD: number; SCENES: Scene[] };
const { SCRIPT } = (await import(pathToFileURL(path.join(process.cwd(), "src/video/launch/script.ts")).href)) as { SCRIPT: readonly { id: string; vo: string }[] };

/**
 * The speech timings come back without punctuation and with the recogniser's
 * spellings ("Area View", "13", "cashflow", "Cloud"), so the words shown are
 * the script's, aligned to the timings: split or joined words are merged,
 * anything else is paired in order.
 */
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
function scriptWords(scene: Scene): Word[] {
  const tokens = (SCRIPT.find((s) => s.id === scene.id)?.vo ?? "").split(/\s+/).filter(Boolean);
  const words = scene.words;
  const out: Word[] = [];
  let i = 0;
  let j = 0;
  while (i < words.length && j < tokens.length) {
    const w = words[i];
    const t = tokens[j];
    if (norm(w.word) === norm(t)) {
      out.push({ ...w, word: t });
      i++;
      j++;
    } else if (i + 1 < words.length && norm(w.word + words[i + 1].word) === norm(t)) {
      // "Area" "View" / "view" "only" → one word
      out.push({ word: t, start: w.start, end: words[i + 1].end });
      i += 2;
      j++;
    } else if (j + 1 < tokens.length && norm(t + tokens[j + 1]) === norm(w.word)) {
      // "cash" "flow" said as one
      out.push({ ...w, word: `${t} ${tokens[j + 1]}` });
      i++;
      j += 2;
    } else if (j + 1 < tokens.length && norm(tokens[j + 1]) === norm(w.word) && out.length) {
      // a word the recogniser dropped ("dot"): keep it with the one before
      out[out.length - 1].word += ` ${t}`;
      j++;
    } else {
      out.push({ ...w, word: t });
      i++;
      j++;
    }
  }
  if (j < tokens.length && out.length) out[out.length - 1].word += ` ${tokens.slice(j).join(" ")}`;
  return out;
}

/** Longest cue line, and the most lines per cue (YouTube's own guidance). */
const MAX_CHARS = 42;
const MAX_LINES = 2;

const stamp = (t: number) => {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor(ms / 60_000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms % 1000, 3)}`;
};

type Cue = { start: number; end: number; lines: string[] };
const cues: Cue[] = [];

for (const scene of tl.SCENES) {
  const offset = (scene.from + tl.VO_LEAD) / tl.FPS;
  let cue: Cue | null = null;
  for (const w of scriptWords(scene)) {
    const start = offset + w.start;
    const end = offset + w.end;
    if (cue) {
      const last = cue.lines[cue.lines.length - 1];
      if ((last + " " + w.word).length <= MAX_CHARS) {
        cue.lines[cue.lines.length - 1] = `${last} ${w.word}`;
      } else if (cue.lines.length < MAX_LINES) {
        cue.lines.push(w.word);
      } else {
        cues.push(cue);
        cue = null;
      }
    }
    if (!cue) cue = { start, end, lines: [w.word] };
    cue.end = end;
    // End a cue at a sentence break once it has some substance.
    if (/[.?!]$/.test(w.word) && cue.lines.join(" ").length > 18) {
      cues.push(cue);
      cue = null;
    }
  }
  if (cue) cues.push(cue);
}

// Hold each cue until the next one (at most 1.2 s past its last word).
cues.forEach((c, i) => {
  const next = cues[i + 1]?.start ?? c.end + 1.2;
  c.end = Math.min(next - 0.05, c.end + 1.2);
});

const srt = cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.lines.join("\n")}\n`).join("\n");
const dir = path.join(process.cwd(), "launch-video/out/youtube");
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, "areaview-launch.en.srt"), srt);
console.log(`areaview-launch.en.srt: ${cues.length} cues, ends ${stamp(cues[cues.length - 1].end)}`);
