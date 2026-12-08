// Synthesizes the how-to film's music bed: calm and warm, arranged to the
// scene timeline. A soft pad and felt-piano arpeggio under the hook, a
// gentle pulse (sub, soft kick, shaker) through the walkthrough, a lighter
// passage under sharing and the PDF, and a resolving chord with a bell on
// the closing card. Writes launch-video/public/howto/music.mp3. No samples.
//
//   npm run howto:music
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BPM, FPS, SCENES, TOTAL_FRAMES } from "../../src/video/howto/timeline";

const SR = 44_100;
const at = (id: string) => SCENES.find((s) => s.id === id)!.from / FPS;
const END = TOTAL_FRAMES / FPS;
const LEN = Math.ceil((END + 0.5) * SR);
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);
const RL = new Float32Array(LEN);
const RR = new Float32Array(LEN);

const BEAT_S = 60 / BPM;
const BAR_S = BEAT_S * 4;
const T_PULSE = at("create");
const T_LIGHT = at("share");
const T_BACK = at("compare");
const T_CTA = at("cta");

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
let seed = 424242;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

// Fmaj7 – Cmaj7/E – Dm9 – Bbmaj7: warm, unresolved, unhurried.
const CHORDS = [
  { bass: 41, notes: [57, 60, 64, 65, 69] },
  { bass: 40, notes: [55, 59, 60, 64, 67] },
  { bass: 38, notes: [57, 60, 62, 64, 65] },
  { bass: 34, notes: [57, 58, 62, 65, 69] },
];
const chordAt = (t: number) => CHORDS[((Math.floor(t / BAR_S) % 4) + 4) % 4];

function svf() {
  let low = 0;
  let band = 0;
  return (x: number, cutoff: number, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, SR / 6)) / SR);
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return { low, band, high };
  };
}

const add = (i: number, l: number, r: number, send = 0) => {
  if (i < 0 || i >= LEN) return;
  L[i] += l;
  R[i] += r;
  RL[i] += l * send;
  RR[i] += r * send;
};

const pulseOn = (t: number) => t >= T_PULSE && t < T_CTA && !(t >= T_LIGHT && t < T_BACK);
/** A gentle sidechain breath on each beat while the pulse plays. */
const breathe = (t: number) => (pulseOn(t) ? 1 - 0.25 * Math.exp(-((t - T_PULSE) % BEAT_S) * 7) : 1);

function saw(phase: number, dt: number) {
  let v = 2 * phase - 1;
  if (phase < dt) {
    const x = phase / dt;
    v -= x + x - x * x - 1;
  } else if (phase > 1 - dt) {
    const x = (phase - 1) / dt;
    v -= x * x + x + x + 1;
  }
  return v;
}

/** A slow-attack, low-passed, detuned pad. */
function pad(t0: number, t1: number, notes: number[], cutoff: number, gain: number) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0 + 1.4) * SR);
  const detune = [-0.08, 0.07];
  const ph = notes.map(() => detune.map(() => [Math.random(), Math.random()]));
  const fl = svf();
  const fr = svf();
  for (let k = 0; k < n; k++) {
    const t = t0 + k / SR;
    const env = Math.min(1, (k / SR) / 0.9) * (t > t1 ? Math.max(0, 1 - (t - t1) / 1.4) : 1);
    let l = 0;
    let r = 0;
    notes.forEach((m, ni) =>
      detune.forEach((d, di) => {
        const p = ph[ni][di];
        const fL = midi(m + d) / SR;
        const fR = midi(m - d) / SR;
        p[0] = (p[0] + fL) % 1;
        p[1] = (p[1] + fR) % 1;
        l += saw(p[0], fL) * 0.6 + Math.sin(2 * Math.PI * p[0]) * 0.4;
        r += saw(p[1], fR) * 0.6 + Math.sin(2 * Math.PI * p[1]) * 0.4;
      }),
    );
    const wobble = cutoff * (1 + 0.15 * Math.sin(t * 0.7));
    const g = (env * gain * breathe(t)) / (notes.length * 2);
    add(s + k, fl(l, wobble, 0.4).low * g, fr(r, wobble * 1.04, 0.4).low * g, 0.6);
  }
}

/** A felt-piano note: soft hammer, warm partials, gentle decay. */
function keys(t0: number, m: number, gain = 1, pan = 0) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(2.2 * SR);
  const f = midi(m);
  const lp = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const w = 2 * Math.PI * f * t;
    const tone = Math.sin(w) + 0.32 * Math.sin(2 * w) * Math.exp(-t * 4) + 0.1 * Math.sin(3 * w) * Math.exp(-t * 7);
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 2.4);
    const v = lp(tone, 2600, 0.5).low * env * 0.085 * gain;
    add(s + k, v * (1 - pan), v * (1 + pan), 0.65);
  }
}

function sub(t0: number, dur: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.04) * Math.min(1, (n - k) / (0.2 * SR));
    const v = Math.sin(2 * Math.PI * f * t) * env * 0.22 * gain;
    add(s + k, v, v);
  }
}

function softKick(t0: number, gain = 1) {
  const n = Math.floor(0.35 * SR);
  const s = Math.floor(t0 * SR);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (48 + 60 * Math.exp(-t * 28))) / SR;
    const v = Math.sin(phase) * Math.exp(-t * 9) * 0.38 * gain;
    add(s + k, v, v);
  }
}

function shaker(t0: number, gain = 1) {
  const n = Math.floor(0.09 * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.012) * Math.exp(-t * 40);
    const v = f(noise(), 8000, 0.6).high * env * 0.07 * gain;
    add(s + k, v * 0.7, v, 0.2);
  }
}

function bell(t0: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(3.5 * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 3)) * Math.exp(-t * 1.2) * 0.07 * gain;
    add(s + k, v, v, 0.8);
  }
}

// --- Arrangement -------------------------------------------------------------

// Pads all the way through, one chord per bar.
for (let b = 0; b < T_CTA - 1e-6; b += BAR_S) {
  const light = b >= T_LIGHT && b < T_BACK;
  pad(b, Math.min(b + BAR_S, T_CTA), chordAt(b + 1e-4).notes, light ? 1100 : 1400, b < T_PULSE ? 0.75 : 0.6);
}

// Felt-piano arpeggio: sparse in the hook, flowing eighths after.
const ORDER = [0, 2, 4, 3, 1, 3, 2, 4];
for (let t = 0.4; t < T_CTA - 0.05; t += BEAT_S / 2) {
  const step = Math.round((t - 0.4) / (BEAT_S / 2));
  const sparse = t < T_PULSE || (t >= T_LIGHT && t < T_BACK);
  if (sparse && step % 2 === 1) continue;
  const ch = chordAt(t + 1e-4).notes;
  const note = ch[ORDER[step % 8]] + 12;
  keys(t, note, step % 4 === 0 ? 1 : 0.7, step % 2 ? 0.35 : -0.35);
}

// The pulse: sub on chord roots, a soft kick on 1 and 3, shakers on the offbeats.
for (let t = T_PULSE; t < T_CTA - 1e-6; t += BEAT_S) {
  if (!pulseOn(t + 1e-4)) continue;
  const beat = Math.round((t - T_PULSE) / BEAT_S) % 4;
  if (beat === 0) sub(t, BAR_S - 0.05, chordAt(t + 1e-4).bass + 12, 1);
  if (beat === 0 || beat === 2) softKick(t, beat === 0 ? 1 : 0.7);
  shaker(t + BEAT_S / 2, 1);
  shaker(t + BEAT_S * 0.75, 0.45);
}
// The light passage keeps the sub, without drums.
for (let t = T_LIGHT; t < T_BACK - 1e-6; t += BAR_S) sub(t, BAR_S - 0.05, chordAt(t + 1e-4).bass + 12, 0.7);

// Closing card: resolve to F, with a bell.
pad(T_CTA, END - 1.2, [53, 57, 60, 64, 69, 72], 1600, 0.8);
sub(T_CTA, END - T_CTA - 1, 41, 1);
[72, 76, 79, 84].forEach((m, i) => keys(T_CTA + i * 0.16, m, 1.1, i % 2 ? 0.3 : -0.3));
bell(T_CTA + 0.05, 84, 0.9);
bell(T_CTA + BAR_S, 79, 0.6);

// --- Reverb (Schroeder) + master --------------------------------------------

function reverb(input: Float32Array, out: Float32Array, offset: number) {
  const combs = [1687, 1601, 2053, 2251].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  const aps = [347, 113].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  let lp = 0;
  for (let k = 0; k < LEN; k++) {
    let sum = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      lp = y * 0.6 + lp * 0.4;
      c.buf[c.i] = input[k] + lp * 0.84;
      c.i = (c.i + 1) % c.buf.length;
      sum += y;
    }
    let x = sum * 0.25;
    for (const a of aps) {
      const y = a.buf[a.i];
      a.buf[a.i] = x + y * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      x = y - x * 0.5;
    }
    out[k] += x * 0.55;
  }
}
reverb(RL, L, 0);
reverb(RR, R, 31);

// Fade in over 1.5 s, out over the last 3 s.
const fadeFrom = Math.floor((END - 3) * SR);
let peak = 0;
for (let k = 0; k < LEN; k++) {
  const fin = Math.min(1, k / (1.5 * SR));
  const fout = k > fadeFrom ? Math.max(0, 1 - (k - fadeFrom) / (3 * SR)) : 1;
  L[k] = Math.tanh(L[k] * 1.05) * fin * fout;
  R[k] = Math.tanh(R[k] * 1.05) * fin * fout;
  peak = Math.max(peak, Math.abs(L[k]), Math.abs(R[k]));
}
const norm = 0.89 / peak;

const data = Buffer.alloc(LEN * 4);
for (let k = 0; k < LEN; k++) {
  data.writeInt16LE(Math.round(L[k] * norm * 32767), k * 4);
  data.writeInt16LE(Math.round(R[k] * norm * 32767), k * 4 + 2);
}
const header = Buffer.alloc(44);
header.write("RIFF", 0, "ascii");
header.writeUInt32LE(36 + data.length, 4);
header.write("WAVEfmt ", 8, "ascii");
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36, "ascii");
header.writeUInt32LE(data.length, 40);

const dir = path.join(process.cwd(), "launch-video/public/howto");
mkdirSync(dir, { recursive: true });
const wav = path.join(dir, "music.wav");
writeFileSync(wav, Buffer.concat([header, data]));
execFileSync(
  "npx",
  ["--no-install", "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", path.join(dir, "music.mp3")],
  { stdio: ["ignore", "ignore", "inherit"] },
);
console.log(`music.mp3: ${END.toFixed(1)}s, pulse from ${T_PULSE.toFixed(1)}s, light ${T_LIGHT.toFixed(1)}–${T_BACK.toFixed(1)}s, closing ${T_CTA.toFixed(1)}s`);
