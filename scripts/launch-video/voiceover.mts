// Records the launch video's narration with OpenAI TTS (the provider the
// app's map video uses), then transcribes each clip for word timings.
// Writes launch-video/public/vo/<id>.mp3 and src/video/launch/vo.json.
//
//   npm run launch:voiceover            # only scenes whose line changed
//   npm run launch:voiceover -- --all   # re-record everything
import "dotenv/config";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SCRIPT } from "../../src/video/launch/script.ts";

const KEY = process.env.OPENAI_API_KEY;
if (!KEY) throw new Error("OPENAI_API_KEY is not set (.env)");

const ROOT = process.cwd();
const OUT = path.join(ROOT, "launch-video/public/vo");
const JSON_PATH = path.join(ROOT, "src/video/launch/vo.json");
mkdirSync(OUT, { recursive: true });

const VOICE = process.env.LAUNCH_TTS_VOICE || "coral";
/** Pitch-preserving speed-up: TTS pauses long between list items. */
const TEMPO = 1.15;
const INSTRUCTIONS =
  "You are the narrator of a polished product launch film for a Canadian real estate software company. Confident, warm and upbeat, with crisp energy. Medium-fast pace, clear articulation, short natural pauses between sentences. Never salesy or shouty. Canadian English.";

type Word = { word: string; start: number; end: number };
type Entry = { id: string; vo: string; duration: number; words: Word[] };

const previous: Record<string, Entry> = existsSync(JSON_PATH)
  ? Object.fromEntries(
      (JSON.parse(readFileSync(JSON_PATH, "utf8")) as Entry[]).map((e) => [e.id, e]),
    )
  : {};
const all = process.argv.includes("--all");

async function tts(text: string): Promise<Buffer> {
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.LAUNCH_TTS_MODEL || "gpt-4o-mini-tts",
      voice: VOICE,
      input: text,
      instructions: INSTRUCTIONS,
      response_format: "wav",
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

async function transcribe(file: string): Promise<{ duration: number; words: Word[] }> {
  const form = new FormData();
  form.append("file", new Blob([readFileSync(file)]), path.basename(file));
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Transcribe ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { duration: number; words?: Word[] };
  return { duration: json.duration, words: json.words ?? [] };
}

/**
 * Trims leading/trailing silence from a 16-bit PCM WAV in place (Remotion's
 * ffmpeg build has no silenceremove), keeping a few ms of air either side.
 */
function trimSilence(wavPath: string) {
  const buf = readFileSync(wavPath);
  let offset = 12;
  let rate = 24_000;
  let channels = 1;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "fmt ") {
      channels = buf.readUInt16LE(offset + 10);
      rate = buf.readUInt32LE(offset + 12);
    }
    if (id === "data") {
      // Streamed WAVs often carry a placeholder size: use what's there.
      const pcm = buf.subarray(offset + 8);
      const frames = Math.floor(pcm.length / (2 * channels));
      const threshold = 0.012 * 32768;
      const loud = (i: number) => Math.abs(pcm.readInt16LE(i * 2 * channels)) > threshold;
      let first = 0;
      while (first < frames && !loud(first)) first++;
      let last = frames - 1;
      while (last > first && !loud(last)) last--;
      const start = Math.max(0, first - Math.round(rate * 0.03));
      const end = Math.min(frames, last + Math.round(rate * 0.12));
      const body = pcm.subarray(start * 2 * channels, end * 2 * channels);
      const header = Buffer.alloc(44);
      header.write("RIFF", 0, "ascii");
      header.writeUInt32LE(36 + body.length, 4);
      header.write("WAVEfmt ", 8, "ascii");
      header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20);
      header.writeUInt16LE(channels, 22);
      header.writeUInt32LE(rate, 24);
      header.writeUInt32LE(rate * 2 * channels, 28);
      header.writeUInt16LE(2 * channels, 32);
      header.writeUInt16LE(16, 34);
      header.write("data", 36, "ascii");
      header.writeUInt32LE(body.length, 40);
      writeFileSync(wavPath, Buffer.concat([header, body]));
      return;
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error(`No PCM data in ${wavPath}`);
}

/** Encodes MP3 with Remotion's bundled ffmpeg. */
function encode(wav: string, mp3: string) {
  trimSilence(wav);
  execFileSync(
    "npx",
    ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", `atempo=${TEMPO},loudnorm=I=-16:TP=-1.5:LRA=11`, "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", mp3],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
}

const entries: Entry[] = [];
for (const scene of SCRIPT) {
  const mp3 = path.join(OUT, `${scene.id}.mp3`);
  const prev = previous[scene.id];
  if (!all && prev && prev.vo === scene.vo && existsSync(mp3)) {
    entries.push(prev);
    continue;
  }
  process.stdout.write(`Recording ${scene.id}… `);
  const wav = path.join(OUT, `${scene.id}.wav`);
  writeFileSync(wav, await tts(scene.vo));
  encode(wav, mp3);
  const { duration, words } = await transcribe(mp3);
  entries.push({ id: scene.id, vo: scene.vo, duration, words });
  console.log(`${duration.toFixed(2)}s`);
}

writeFileSync(JSON_PATH, JSON.stringify(entries, null, 2) + "\n");
const total = entries.reduce((s, e) => s + e.duration, 0);
console.log(`Done: ${entries.length} clips, ${total.toFixed(1)}s of narration.`);
