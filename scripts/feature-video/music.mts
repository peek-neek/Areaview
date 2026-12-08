// Synthesizes a feature film's music bed, arranged to its scene timeline:
// a boom on frame one, a filtered build with a riser under the hook, the
// groove (four-on-the-floor kick, offbeat bass, claps, hats, plucks) from
// MUSIC.drop, a crash and sub drop on MUSIC.impact, a lighter half-time bar
// under MUSIC.lift, and a resolving chord with a bell on MUSIC.resolve,
// all in the key MUSIC.transpose sets.
// Writes launch-video/public/features/<feature>/music.mp3. No samples.
//
//   npm run feature:music -- compare
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const feature = process.argv[2];
if (!feature) throw new Error("Usage: npm run feature:music -- <feature>");
type Timeline = {
  BPM: number;
  FPS: number;
  TOTAL_FRAMES: number;
  SCENES: { id: string; from: number }[];
  /** `transpose`: semitones up from A minor, so each film has its own key. */
  MUSIC: { drop: string; impact: string; lift: string; resolve: string; transpose?: number };
};
const tl = (await import(pathToFileURL(path.join(process.cwd(), "src/video/features", feature, "timeline.ts")).href)) as Timeline;

const SR = 44_100;
const at = (id: string) => tl.SCENES.find((s) => s.id === id)!.from / tl.FPS;
const END = tl.TOTAL_FRAMES / tl.FPS;
const LEN = Math.ceil((END + 0.5) * SR);
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);
const RL = new Float32Array(LEN);
const RR = new Float32Array(LEN);

const BEAT_S = 60 / tl.BPM;
const BAR_S = BEAT_S * 4;
const T_DROP = at(tl.MUSIC.drop);
const T_IMPACT = at(tl.MUSIC.impact);
const T_LIFT = at(tl.MUSIC.lift);
const T_CTA = at(tl.MUSIC.resolve);

const KEY = tl.MUSIC.transpose ?? 0;
const midi = (m: number) => 440 * 2 ** ((m + KEY - 69) / 12);
let seed = 7_771_777;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

// Am – F – C – G: driving and bright, resolving to C on the closing card.
const CHORDS = [
  { bass: 33, notes: [57, 60, 64, 67, 72] },
  { bass: 29, notes: [57, 60, 65, 69, 72] },
  { bass: 36, notes: [55, 60, 64, 67, 71] },
  { bass: 31, notes: [55, 59, 62, 67, 69] },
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

const grooveOn = (t: number) => t >= T_DROP && t < T_CTA && !(t >= T_LIFT && t < T_LIFT + BAR_S);
/** Sidechain pump on each beat while the kick plays. */
const pump = (t: number) => (grooveOn(t) ? 1 - 0.45 * Math.exp(-((t - T_DROP + 1e-3) % BEAT_S) * 9) : 1);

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

/** A detuned saw pad; `cutoff(t)` sweeps the filter over time. */
function pad(t0: number, t1: number, notes: number[], cutoff: (t: number) => number, gain: number) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0 + 0.8) * SR);
  const detune = [-0.1, 0.09];
  const ph = notes.map(() => detune.map(() => [Math.random(), Math.random()]));
  const fl = svf();
  const fr = svf();
  for (let k = 0; k < n; k++) {
    const t = t0 + k / SR;
    const env = Math.min(1, k / SR / 0.25) * (t > t1 ? Math.max(0, 1 - (t - t1) / 0.8) : 1);
    let l = 0;
    let r = 0;
    notes.forEach((m, ni) =>
      detune.forEach((d, di) => {
        const p = ph[ni][di];
        const fL = midi(m + d) / SR;
        const fR = midi(m - d) / SR;
        p[0] = (p[0] + fL) % 1;
        p[1] = (p[1] + fR) % 1;
        l += saw(p[0], fL);
        r += saw(p[1], fR);
      }),
    );
    const c = cutoff(t);
    const g = (env * gain * pump(t)) / (notes.length * 2);
    add(s + k, fl(l, c, 0.5).low * g, fr(r, c * 1.03, 0.5).low * g, 0.5);
  }
}

/** A short plucked synth note. */
function pluck(t0: number, m: number, gain = 1, pan = 0, cutoff = 3200) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.5 * SR);
  const f = midi(m) / SR;
  const lp = svf();
  let p = 0;
  let q = 0.25;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    p = (p + f) % 1;
    q = (q + f * 1.005) % 1;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 9);
    const v = lp(saw(p, f) + saw(q, f), 400 + cutoff * Math.exp(-t * 14), 0.6).low * env * 0.07 * gain;
    add(s + k, v * (1 - pan), v * (1 + pan), 0.4);
  }
}

/** An offbeat bass note: saw through a closing filter, plus a sine sub. */
function bass(t0: number, dur: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  const f = midi(m) / SR;
  const lp = svf();
  let p = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    p = (p + f) % 1;
    const env = Math.min(1, t / 0.004) * Math.min(1, (n - k) / (0.02 * SR));
    const body = lp(saw(p, f), 220 + 900 * Math.exp(-t * 18), 0.4).low;
    const v = (body * 0.55 + Math.sin(2 * Math.PI * p) * 0.6) * env * 0.26 * gain;
    add(s + k, v, v);
  }
}

function kick(t0: number, gain = 1) {
  const n = Math.floor(0.4 * SR);
  const s = Math.floor(t0 * SR);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (46 + 120 * Math.exp(-t * 32))) / SR;
    const click = k < 60 ? noise() * 0.15 * (1 - k / 60) : 0;
    const v = (Math.tanh(Math.sin(phase) * 1.6) * Math.exp(-t * 7.5) * 0.5 + click) * gain;
    add(s + k, v, v);
  }
}

function clap(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.25 * SR);
  const bp = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    // Three quick bursts, then the tail.
    const burst = [0, 0.011, 0.022].reduce((e, o) => e + (t >= o ? Math.exp(-(t - o) * 180) : 0), 0);
    const env = burst * 0.6 + Math.exp(-t * 18) * 0.5;
    const v = bp(noise(), 1500, 0.9).band * env * 0.22 * gain;
    add(s + k, v * 0.9, v, 0.45);
  }
}

function hat(t0: number, gain = 1, open = false) {
  const n = Math.floor((open ? 0.22 : 0.06) * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.exp(-t * (open ? 16 : 70));
    const v = f(noise(), 9000, 0.5).high * env * 0.06 * gain;
    add(s + k, v * 0.75, v, 0.15);
  }
}

/** White noise rising in pitch and level up to `t1`: the classic build. */
function riser(t0: number, t1: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0) * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const v = f(noise(), 500 + 9000 * p * p, 1.2).band * p ** 2.2 * 0.22 * gain;
    add(s + k, v * (1 - 0.3 * Math.sin(p * 20)), v * (1 + 0.3 * Math.sin(p * 20)), 0.5);
  }
}

/** A crash: bright noise with a long tail, and a falling sub boom. */
function impact(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(2.4 * SR);
  const f = svf();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (30 + 70 * Math.exp(-t * 6))) / SR;
    const boom = Math.sin(phase) * Math.exp(-t * 2.2) * 0.55;
    const crash = f(noise(), 6000, 0.6).high * Math.exp(-t * 2.6) * 0.16;
    const v = (boom + crash) * gain;
    add(s + k, v, v, 0.35);
  }
}

function bell(t0: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(3.5 * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 3)) * Math.exp(-t * 1.2) * 0.08 * gain;
    add(s + k, v, v, 0.8);
  }
}

// --- Arrangement -------------------------------------------------------------

// Frame one: a boom, so the film opens with weight.
impact(0, 0.8);

// Pads: closed and opening up through the hook, full in the groove.
for (let b = 0; b < T_CTA - 1e-6; b += BAR_S) {
  const end = Math.min(b + BAR_S, T_CTA);
  const cutoff = b < T_DROP ? (t: number) => 500 + 2200 * Math.min(1, t / T_DROP) ** 2 : () => (b >= T_LIFT && b < T_LIFT + BAR_S ? 1600 : 2600);
  pad(b, end, chordAt(b + 1e-4).notes, cutoff, b < T_DROP ? 0.55 : 0.42);
}

// Sixteenth plucks under the hook, filter opening; eighths in the groove.
const ORDER = [0, 2, 4, 2, 1, 3, 4, 3];
for (let t = 0; t < T_CTA - 0.05; t += BEAT_S / 4) {
  const step = Math.round(t / (BEAT_S / 4));
  const hook = t < T_DROP;
  if (!hook && step % 2 === 1) continue;
  const lift = t >= T_LIFT && t < T_LIFT + BAR_S;
  if (lift && step % 4 !== 0) continue;
  const ch = chordAt(t + 1e-4).notes;
  const note = ch[ORDER[(hook ? step : step / 2) % 8]] + 12;
  const open = hook ? 600 + 3000 * (t / T_DROP) ** 1.5 : 3200;
  pluck(t, note, hook ? 0.6 + 0.4 * (t / T_DROP) : step % 8 === 0 ? 1 : 0.75, step % 4 < 2 ? -0.3 : 0.3, open);
}

// Hook: ticking hats that thicken, then a riser into the drop.
for (let t = 0; t < T_DROP - 1e-6; t += BEAT_S / 2) hat(t, t > T_DROP - BAR_S ? 0.9 : 0.5);
riser(Math.max(0, T_DROP - BAR_S), T_DROP, 1);

// The groove.
for (let t = T_DROP; t < T_CTA - 1e-6; t += BEAT_S) {
  if (!grooveOn(t + 1e-4)) continue;
  const beat = Math.round((t - T_DROP) / BEAT_S) % 4;
  kick(t, beat === 0 ? 1 : 0.9);
  if (beat === 1 || beat === 3) clap(t, 1);
  hat(t + BEAT_S / 2, 1, beat === 3);
  hat(t + BEAT_S * 0.25, 0.35);
  hat(t + BEAT_S * 0.75, 0.45);
  const root = chordAt(t + 1e-4).bass + 12;
  bass(t + BEAT_S / 2, BEAT_S * 0.42, root, 1);
}
// The lift bar keeps a long bass note and a clap on 4, then a riser back in.
bass(T_LIFT, BAR_S - 0.05, chordAt(T_LIFT + 1e-4).bass + 12, 0.7);
clap(T_LIFT + BEAT_S * 3, 0.8);
riser(T_LIFT + BAR_S / 2, T_LIFT + BAR_S, 0.6);

// The reveal: riser into a crash and a sub drop.
riser(Math.max(T_DROP, T_IMPACT - BAR_S / 2), T_IMPACT, 1.1);
impact(T_IMPACT, 1);

// Closing card: resolve on C, with a bell.
impact(T_CTA, 0.7);
pad(T_CTA, END - 1.2, [48, 55, 60, 64, 67, 72], () => 2200, 0.6);
bass(T_CTA, END - T_CTA - 1, 36, 0.8);
[72, 76, 79, 84].forEach((m, i) => pluck(T_CTA + i * 0.12, m, 1.1, i % 2 ? 0.3 : -0.3));
bell(T_CTA + 0.05, 84, 1);
bell(T_CTA + BAR_S, 79, 0.6);

// --- Reverb (Schroeder) + master --------------------------------------------

function reverb(input: Float32Array, out: Float32Array, offset: number) {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  const aps = [225, 556].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  let lp = 0;
  for (let k = 0; k < LEN; k++) {
    let sum = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      lp = y * 0.55 + lp * 0.45;
      c.buf[c.i] = input[k] + lp * 0.8;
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
    out[k] += x * 0.4;
  }
}
reverb(RL, L, 0);
reverb(RR, R, 23);

// Fade out over the last 2.5 s; soft-clip for glue.
const fadeFrom = Math.floor((END - 2.5) * SR);
let peak = 0;
for (let k = 0; k < LEN; k++) {
  const fout = k > fadeFrom ? Math.max(0, 1 - (k - fadeFrom) / (2.5 * SR)) : 1;
  L[k] = Math.tanh(L[k] * 1.25) * fout;
  R[k] = Math.tanh(R[k] * 1.25) * fout;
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

const dir = path.join(process.cwd(), "launch-video/public/features", feature);
mkdirSync(dir, { recursive: true });
const wav = path.join(dir, "music.wav");
writeFileSync(wav, Buffer.concat([header, data]));
execFileSync(
  "npx",
  ["--no-install", "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", path.join(dir, "music.mp3")],
  { stdio: ["ignore", "ignore", "inherit"] },
);
console.log(`music.mp3: ${END.toFixed(1)}s, drop ${T_DROP.toFixed(1)}s, impact ${T_IMPACT.toFixed(1)}s, lift ${T_LIFT.toFixed(1)}s, resolve ${T_CTA.toFixed(1)}s`);
