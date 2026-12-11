// Synthesizes the brand film's score (no narration, so the music carries it),
// arranged on the film's own grid from src/video/features/brand/timeline.ts:
//
//   intro   filtered pad, ticking hats, a soft key tick under every typed letter
//   build   a pluck on each section chip as it lands, a snare roll, a riser,
//           then half a beat of nothing before the drop
//   drop    four-on-the-floor, offbeat bass, claps, sixteenth hats, a lead;
//           a tick on every wheel turn
//   break   half time, filtered; the duel rows land on plucks
//   drop2   the groove, harder: the code's digits ring out, then a chord stab
//           on every cut of the montage
//   stop    silence, the question's key ticks, a reversed swell
//   outro   the hit, a sub drop, a resolving major chord and a bell
//
// The cue frames below mirror the shots in brand/shots.tsx: move one there,
// move it here. Writes launch-video/public/features/brand/music.mp3. No samples.
//
//   npm run brand:music
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

type Timeline = { BPM: number; FPS: number; TOTAL_FRAMES: number; SECTIONS: Record<string, number>; shotAt: (id: string) => number };
const tl = (await import(pathToFileURL(path.join(process.cwd(), "src/video/features/brand/timeline.ts")).href)) as Timeline;

const SR = 44_100;
const BEAT_S = 60 / tl.BPM;
const BAR_S = BEAT_S * 4;
const S = tl.SECTIONS;
const bar = (n: number, beat = 0) => (n * 4 + beat) * BEAT_S;
const fr = (f: number) => f / tl.FPS;
const END = tl.TOTAL_FRAMES / tl.FPS;
const LEN = Math.ceil((END + 0.5) * SR);
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);
const RL = new Float32Array(LEN);
const RR = new Float32Array(LEN);

// B minor: Bm – G – D – A, resolving to D major on the logo.
const KEY = 2;
const midi = (m: number) => 440 * 2 ** ((m + KEY - 69) / 12);
const CHORDS = [
  { bass: 33, notes: [57, 60, 64, 67, 72] },
  { bass: 29, notes: [57, 60, 65, 69, 72] },
  { bass: 36, notes: [55, 60, 64, 67, 71] },
  { bass: 31, notes: [55, 59, 62, 67, 69] },
];
// The bar before the stop always holds A, the dominant, so the stop and the
// D major hit after it resolve the same way whatever the length of drop two.
const chordAt = (t: number) => (t >= bar(S.stop - 1) && t < bar(S.stop) ? CHORDS[3] : CHORDS[((Math.floor(t / BAR_S) % 4) + 4) % 4]);

let seed = 9_137_221;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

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

const T_DROP = bar(S.drop);
const T_BREAK = bar(S.break);
const T_DROP2 = bar(S.drop2);
const T_STOP = bar(S.stop);
const T_OUT = bar(S.outro);

/** Where the kick plays: the two drops (four on the floor) and the break (half time). */
const inDrop = (t: number) => (t >= T_DROP && t < T_BREAK) || (t >= T_DROP2 && t < T_STOP);
/** Sidechain: everything ducks under the kick. */
const pump = (t: number) => {
  if (inDrop(t)) return 1 - 0.5 * Math.exp(-((t + 1e-3) % BEAT_S) * 9);
  if (t >= T_BREAK && t < T_DROP2) return 1 - 0.35 * Math.exp(-((t + 1e-3) % (BEAT_S * 2)) * 6);
  return 1;
};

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

function pad(t0: number, t1: number, notes: number[], cutoff: (t: number) => number, gain: number) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0 + 0.6) * SR);
  const detune = [-0.12, 0.1];
  const ph = notes.map(() => detune.map(() => [Math.random(), Math.random()]));
  const fl = svf();
  const fr2 = svf();
  for (let k = 0; k < n; k++) {
    const t = t0 + k / SR;
    const env = Math.min(1, k / SR / 0.2) * (t > t1 ? Math.max(0, 1 - (t - t1) / 0.6) : 1);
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
    add(s + k, fl(l, c, 0.5).low * g, fr2(r, c * 1.03, 0.5).low * g, 0.5);
  }
}

function pluck(t0: number, m: number, gain = 1, pan = 0, cutoff = 3200, decay = 9) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.6 * SR);
  const f = midi(m) / SR;
  const lp = svf();
  let p = 0;
  let q = 0.25;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    p = (p + f) % 1;
    q = (q + f * 1.006) % 1;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * decay);
    const v = lp(saw(p, f) + saw(q, f), 400 + cutoff * Math.exp(-t * 12), 0.6).low * env * 0.07 * gain;
    add(s + k, v * (1 - pan), v * (1 + pan), 0.45);
  }
}

/** A short, bright saw chord: the montage's stab. */
function stab(t0: number, notes: number[], gain = 1) {
  notes.forEach((m, i) => pluck(t0, m, gain * 0.8, i % 2 ? 0.35 : -0.35, 5200, 7));
}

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
    const body = lp(saw(p, f), 240 + 1100 * Math.exp(-t * 16), 0.4).low;
    const v = (body * 0.6 + Math.sin(2 * Math.PI * p) * 0.6) * env * 0.27 * gain;
    add(s + k, v, v);
  }
}

function kick(t0: number, gain = 1) {
  const n = Math.floor(0.45 * SR);
  const s = Math.floor(t0 * SR);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (44 + 140 * Math.exp(-t * 30))) / SR;
    const click = k < 70 ? noise() * 0.18 * (1 - k / 70) : 0;
    const v = (Math.tanh(Math.sin(phase) * 1.8) * Math.exp(-t * 7) * 0.55 + click) * gain;
    add(s + k, v, v);
  }
}

function clap(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.28 * SR);
  const bp = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const burst = [0, 0.011, 0.022].reduce((e, o) => e + (t >= o ? Math.exp(-(t - o) * 180) : 0), 0);
    const env = burst * 0.6 + Math.exp(-t * 16) * 0.55;
    const v = bp(noise(), 1500, 0.9).band * env * 0.24 * gain;
    add(s + k, v * 0.9, v, 0.5);
  }
}

function snare(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.16 * SR);
  const hp = svf();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * 190) / SR;
    const v = (hp(noise(), 2400, 0.7).high * 0.5 + Math.sin(phase) * 0.3 * Math.exp(-t * 40)) * Math.exp(-t * 26) * 0.2 * gain;
    add(s + k, v, v * 0.95, 0.3);
  }
}

function hat(t0: number, gain = 1, open = false) {
  const n = Math.floor((open ? 0.24 : 0.05) * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.exp(-t * (open ? 15 : 80));
    const v = f(noise(), 9500, 0.5).high * env * 0.065 * gain;
    add(s + k, v * 0.75, v, 0.15);
  }
}

/** A dry, high click: a key under each typed letter. */
function tick(t0: number, gain = 1) {
  const n = Math.floor(0.018 * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = f(noise(), 6000, 0.4).band * Math.exp(-t * 260) * 0.12 * gain;
    add(s + k, v, v, 0.05);
  }
}

/** A woody tom: the wheel turning. */
function tom(t0: number, gain = 1, pitch = 1) {
  const n = Math.floor(0.3 * SR);
  const s = Math.floor(t0 * SR);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (120 * pitch + 90 * Math.exp(-t * 25))) / SR;
    const v = Math.sin(phase) * Math.exp(-t * 14) * 0.22 * gain;
    add(s + k, v, v, 0.3);
  }
}

function riser(t0: number, t1: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0) * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const v = f(noise(), 500 + 10000 * p * p, 1.2).band * p ** 2.2 * 0.24 * gain;
    add(s + k, v * (1 - 0.3 * Math.sin(p * 22)), v * (1 + 0.3 * Math.sin(p * 22)), 0.5);
  }
}

/** Noise swelling in, cut dead at `t1`: a reversed cymbal. */
function swell(t0: number, t1: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0) * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const v = f(noise(), 7000, 0.6).high * p ** 3 * 0.3 * gain;
    add(s + k, v, v, 0.6);
  }
}

function impact(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(2.6 * SR);
  const f = svf();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (30 + 80 * Math.exp(-t * 6))) / SR;
    const boom = Math.sin(phase) * Math.exp(-t * 2.2) * 0.6;
    const crash = f(noise(), 6000, 0.6).high * Math.exp(-t * 2.4) * 0.17;
    const v = (boom + crash) * gain;
    add(s + k, v, v, 0.35);
  }
}

function bell(t0: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(3.6 * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 3)) * Math.exp(-t * 1.2) * 0.08 * gain;
    add(s + k, v, v, 0.8);
  }
}

// --- Cues from the picture (frames in the film; keep in step with shots.tsx) -------------------

// Each shot's start comes from the timeline, so a shot can change length
// without the music drifting; the offsets inside a shot mirror shots.tsx.
const at = tl.shotAt;
const typing = (from: number, per: number, n: number) => Array.from({ length: n }, (_, i) => fr(from + i * per));
const TYPED = [
  ...typing(14, 2, "Introducing Areaview".length),
  ...typing(at("address") + 16, 1.5, "42 Willow Harbour Ln, Maple Cove, ON".length),
  ...typing(at("ask") + 8, 1.3, "Is it a good street for kids?".length),
];
const TYPED_STOP = [...typing(at("stop") + 2, 1.1, "Is this property".length), ...typing(at("stop") + 22, 1.1, "worth your time?".length)];
const CHIPS = Array.from({ length: 8 }, (_, i) => fr(at("sections") + Math.round((2 + i * 0.5) * 15)));
const TAB_TURNS = [0, 30, 60, 90, 120, 180].map((f) => fr(at("tabs") + f));
const VERB_TURN = fr(at("wheel") + 45);
const DUEL_ROWS = Array.from({ length: 6 }, (_, i) => fr(at("compare") + Math.round(3.8 * 15) + Math.round(i * 0.5 * 15)));
const PLACES = [8.5, 9.5, 10.5].map((beat) => fr(at("share") + Math.round(beat * 15)));
const DIGITS = Array.from({ length: 6 }, (_, i) => fr(at("unlock") + 8 + Math.round(i * 7.5)));
const UNLOCKED = fr(at("unlock") + 60);
const CUTS = Array.from({ length: 8 }, (_, i) => fr(at("montage") + i * 15));

// --- Arrangement ------------------------------------------------------------------------------

// Intro: a soft boom, the pad opening, hats ticking on eighths, a key under every letter.
impact(0, 0.45);
for (let b = 0; b < T_DROP - 1e-6; b += BAR_S) {
  const open = (t: number) => 380 + 2400 * Math.min(1, t / T_DROP) ** 2;
  pad(b, b + BAR_S, chordAt(b + 1e-4).notes, open, 0.22 + 0.12 * (b / T_DROP));
}
for (let t = 0; t < bar(S.build + 2) - 1e-6; t += BEAT_S / 2) hat(t, 0.32 + 0.3 * (t / T_DROP));
for (const t of TYPED) tick(t, 0.9);
// Sixteenth plucks creep in under the address.
const ORDER = [0, 2, 4, 2, 1, 3, 4, 3];
for (let t = bar(2); t < bar(S.build + 2) - 1e-6; t += BEAT_S / 4) {
  const step = Math.round(t / (BEAT_S / 4));
  pluck(t, chordAt(t + 1e-4).notes[ORDER[step % 8]] + 12, 0.35 + 0.35 * ((t - bar(2)) / (bar(6) - bar(2))), step % 4 < 2 ? -0.3 : 0.3, 500 + 2200 * ((t - bar(2)) / (bar(6) - bar(2))));
}

// Build: kicks on quarters, a rising pluck on each chip, a snare roll, then nothing.
for (let t = bar(S.build + 2); t < bar(S.drop - 1, 3.5) - 1e-6; t += BEAT_S) kick(t, 0.75);
for (let t = bar(S.build + 2); t < bar(S.drop - 1, 3.5) - 1e-6; t += BEAT_S / 2) hat(t + BEAT_S / 4, 0.7);
const RISE = [57, 60, 64, 67, 69, 72, 76, 79];
CHIPS.forEach((t, i) => pluck(t, RISE[i] + 12, 1.1, i % 2 ? 0.3 : -0.3, 4200));
function roll(t0: number, t1: number, gain = 1) {
  let t = t0;
  while (t < t1 - 1e-6) {
    const p = (t - t0) / (t1 - t0);
    snare(t, gain * (0.35 + 0.65 * p));
    t += p < 0.5 ? BEAT_S / 4 : p < 0.8 ? BEAT_S / 8 : BEAT_S / 16;
  }
}
roll(bar(S.drop - 1), bar(S.drop - 1, 3.5), 1);
riser(bar(S.drop - 2), bar(S.drop - 1, 3.5), 1);

// The groove (both drops); the second has open hats and a higher lead.
const LEAD = [76, 74, 72, 74, 76, 79, 76, 72];
function groove(t0: number, t1: number, hard: boolean) {
  for (let b = t0; b < t1 - 1e-6; b += BAR_S) pad(b, b + BAR_S, chordAt(b + 1e-4).notes, () => (hard ? 3200 : 2600), 0.42);
  for (let t = t0; t < t1 - 1e-6; t += BEAT_S) {
    const beat = Math.round((t - t0) / BEAT_S) % 4;
    kick(t, beat === 0 ? 1 : 0.92);
    if (beat === 1 || beat === 3) clap(t, 1);
    hat(t + BEAT_S / 2, 1, hard && beat === 3);
    hat(t + BEAT_S * 0.25, 0.4);
    hat(t + BEAT_S * 0.75, 0.5);
    bass(t + BEAT_S / 2, BEAT_S * 0.42, chordAt(t + 1e-4).bass + 12, 1);
  }
  for (let t = t0; t < t1 - 1e-6; t += BEAT_S / 2) {
    const step = Math.round((t - t0) / (BEAT_S / 2));
    if (step % 2 === 1 && !hard) continue;
    pluck(t, LEAD[step % 8] + (hard ? 12 : 0), step % 4 === 0 ? 0.9 : 0.6, step % 2 ? 0.35 : -0.35, 3600);
  }
}
impact(T_DROP, 1);
groove(T_DROP, T_BREAK - BEAT_S, false);
TAB_TURNS.forEach((t, i) => tom(t, 0.9, 1 + i * 0.08));
tom(VERB_TURN, 1, 1.3);
// Into the break: a quick rush, then the floor drops out.
riser(T_BREAK - BAR_S / 2, T_BREAK - BEAT_S * 0.25, 0.7);

// Break: half time, filtered, the duel rows on plucks; a build back up.
impact(T_BREAK, 0.55);
for (let b = T_BREAK; b < T_DROP2 - 1e-6; b += BAR_S) {
  pad(b, b + BAR_S, chordAt(b + 1e-4).notes, (t) => 900 + 1200 * Math.max(0, (t - T_BREAK) / (T_DROP2 - T_BREAK)), 0.55);
  bass(b, BAR_S - 0.05, chordAt(b + 1e-4).bass + 12, 0.75);
}
for (let t = T_BREAK; t < T_DROP2 - BAR_S - 1e-6; t += BEAT_S * 2) {
  kick(t, 0.8);
  clap(t + BEAT_S, 0.7);
  hat(t + BEAT_S / 2, 0.5);
  hat(t + BEAT_S * 1.5, 0.5);
}
DUEL_ROWS.forEach((t, i) => pluck(t, [69, 72, 76, 74, 72, 79][i] + 12, 0.9, i % 2 ? 0.3 : -0.3, 3800));
for (const t of TYPED.filter((x) => x > T_BREAK)) tick(t, 0.9);
roll(T_DROP2 - BAR_S, T_DROP2 - BEAT_S / 2, 1.1);
riser(T_DROP2 - BAR_S * 1.5, T_DROP2 - BEAT_S / 2, 1.1);

// Drop two: the link's places, the digits ringing up the chord, the montage stabs.
impact(T_DROP2, 1.1);
groove(T_DROP2, fr(at("montage")), true);
PLACES.forEach((t, i) => pluck(t, [77, 81, 84][i], 1, i % 2 ? 0.3 : -0.3, 4400));
DIGITS.forEach((t, i) => pluck(t, [72, 76, 79, 84, 88, 91][i], 0.9, i % 2 ? 0.35 : -0.35, 5000, 11));
bell(UNLOCKED, 84, 0.7);
// The montage: kick, clap and a chord stab on every cut; a riser into the stop.
CUTS.forEach((t, i) => {
  kick(t, 1);
  if (i % 2 === 1) clap(t, 1);
  hat(t + BEAT_S / 2, 1, true);
  bass(t + BEAT_S / 2, BEAT_S * 0.42, chordAt(t + 1e-4).bass + 12, 1);
  stab(t, chordAt(t + 1e-4).notes.map((m) => m + 12), 1);
});
for (let b = fr(at("montage")); b < T_STOP - 1e-6; b += BAR_S) pad(b, b + BAR_S, chordAt(b + 1e-4).notes, () => 3600, 0.46);
riser(T_STOP - BAR_S, T_STOP - 0.02, 1.2);

// Stop: dead air (cut after the reverb, below), a reversed swell into the hit.
swell(T_OUT - BEAT_S * 1.5, T_OUT, 1);

// Outro: the hit, then D major, a bell, plucks rising.
impact(T_OUT, 1.15);
kick(T_OUT, 1);
pad(T_OUT, END - 1, [48, 55, 60, 64, 67, 72], () => 2400, 0.62);
bass(T_OUT, END - T_OUT - 0.8, 36, 0.85);
[72, 76, 79, 84].forEach((m, i) => pluck(T_OUT + 0.4 + i * 0.12, m, 1.1, i % 2 ? 0.3 : -0.3, 3600));
bell(T_OUT + 0.05, 84, 1);
bell(T_OUT + BAR_S, 79, 0.6);

// --- Reverb + master ----------------------------------------------------------------------------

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

// The stop really stops: everything (tails included) is cut at bar 28 except
// the key ticks and the swell, which are added back after the cut.
const stopFrom = Math.floor(T_STOP * SR);
const stopTo = Math.floor((T_OUT - BEAT_S * 1.5) * SR);
for (let k = stopFrom; k < stopTo; k++) {
  const g = Math.max(0, 1 - (k - stopFrom) / (0.03 * SR));
  L[k] *= g;
  R[k] *= g;
}
// Back over the silence, dry: the question's keys.
for (const t of TYPED_STOP) tick(t, 1.1);
const L2 = L;
const R2 = R;

const fadeFrom = Math.floor((END - 2.2) * SR);
let peak = 0;
for (let k = 0; k < LEN; k++) {
  const fout = k > fadeFrom ? Math.max(0, 1 - (k - fadeFrom) / (2.2 * SR)) : 1;
  L2[k] = Math.tanh(L2[k] * 1.3) * fout;
  R2[k] = Math.tanh(R2[k] * 1.3) * fout;
  peak = Math.max(peak, Math.abs(L2[k]), Math.abs(R2[k]));
}
const norm = 0.89 / peak;

const data = Buffer.alloc(LEN * 4);
for (let k = 0; k < LEN; k++) {
  data.writeInt16LE(Math.round(L2[k] * norm * 32767), k * 4);
  data.writeInt16LE(Math.round(R2[k] * norm * 32767), k * 4 + 2);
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

const dir = path.join(process.cwd(), "launch-video/public/features/brand");
mkdirSync(dir, { recursive: true });
const wav = path.join(dir, "music.wav");
writeFileSync(wav, Buffer.concat([header, data]));
execFileSync("npx", ["--no-install", "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", path.join(dir, "music.mp3")], { stdio: ["ignore", "ignore", "inherit"] });
console.log(`music.mp3: ${END.toFixed(1)}s, drop ${T_DROP.toFixed(1)}s, break ${T_BREAK.toFixed(1)}s, drop2 ${T_DROP2.toFixed(1)}s, stop ${T_STOP.toFixed(1)}s, outro ${T_OUT.toFixed(1)}s`);
