// Synthesizes the launch video's original music bed, arranged to the scene
// timeline: a tense intro under the hook, a riser into a drop on the reveal,
// a driving groove through the features, a breakdown on "share", a second
// drop on "leads", and a final hit and resolve on the closing card.
// Writes launch-video/public/music.mp3. No samples: everything is synthesized.
//
//   npm run launch:music
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BPM, FPS, SCENES, TOTAL_FRAMES } from "../../src/video/launch/timeline.ts";

const SR = 44_100;
const at = (id: string) => SCENES.find((s) => s.id === id)!.from / FPS;
const END = TOTAL_FRAMES / FPS;
const LEN = Math.ceil((END + 0.2) * SR);
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);
// Reverb send.
const RL = new Float32Array(LEN);
const RR = new Float32Array(LEN);

const BEAT_S = 60 / BPM;
const BAR_S = BEAT_S * 4;
const T_DROP = at("reveal");
const T_BREAK = at("share");
const T_DROP2 = at("leads");
const T_CTA = at("cta");

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
let seed = 1234567;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

// Am – F – C – G, one bar each.
const CHORDS = [
  { bass: 45, notes: [57, 60, 64, 69] },
  { bass: 41, notes: [53, 57, 60, 65] },
  { bass: 48, notes: [55, 60, 64, 67] },
  { bass: 43, notes: [55, 59, 62, 67] },
];
const chordAt = (t: number) => {
  const bar = Math.floor((t - T_DROP) / BAR_S);
  return CHORDS[((bar % 4) + 4) % 4];
};

/** Chamberlin state-variable filter. */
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

// --- Drums ------------------------------------------------------------------

function kick(t0: number, gain = 1) {
  const n = Math.floor(0.5 * SR);
  const s = Math.floor(t0 * SR);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = 46 + 120 * Math.exp(-t * 32);
    phase += (2 * Math.PI * f) / SR;
    const click = k < 90 ? noise() * 0.25 * (1 - k / 90) : 0;
    const v = (Math.sin(phase) * Math.exp(-t * 6.5) + click) * 0.9 * gain;
    add(s + k, v, v);
  }
}

function clap(t0: number, gain = 1) {
  const n = Math.floor(0.3 * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    // Three quick bursts, then a tail.
    const burst = t < 0.03 ? Math.exp(-((t * 1000) % 10) * 0.35) : Math.exp(-(t - 0.03) * 18);
    const v = f(noise(), 1600, 1.2).band * burst * 0.55 * gain;
    add(s + k, v * 0.9, v, 0.35);
  }
}

function hat(t0: number, gain = 1, open = false) {
  const n = Math.floor((open ? 0.22 : 0.06) * SR);
  const s = Math.floor(t0 * SR);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = f(noise(), 7000, 0.5).high * Math.exp(-t * (open ? 14 : 60)) * 0.16 * gain;
    add(s + k, v * 0.8, v, 0.1);
  }
}

function tick(t0: number, gain = 1) {
  const n = Math.floor(0.03 * SR);
  const s = Math.floor(t0 * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v = Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t * 220) * 0.12 * gain;
    add(s + k, v, v * 0.7, 0.2);
  }
}

// --- FX -----------------------------------------------------------------------

function riser(t0: number, t1: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0) * SR);
  const fl = svf();
  const fr = svf();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const cutoff = 250 * (9000 / 250) ** p;
    const amp = p ** 2.2 * 0.35 * gain;
    phase += (2 * Math.PI * (110 * 2 ** (p * 2))) / SR;
    const tone = Math.sin(phase) * 0.15 * p;
    add(s + k, (fl(noise(), cutoff, 0.4).band + tone) * amp, (fr(noise(), cutoff * 1.05, 0.4).band + tone) * amp, 0.4);
  }
}

function impact(t0: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(2.2 * SR);
  const f = svf();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    phase += (2 * Math.PI * (30 + 50 * Math.exp(-t * 6))) / SR;
    const boom = Math.sin(phase) * Math.exp(-t * 2.2) * 0.9;
    const crash = f(noise(), 5000, 0.6).high * Math.exp(-t * 2.8) * 0.3;
    add(s + k, (boom + crash) * gain, (boom + crash * 0.9) * gain, 0.5);
  }
}

// --- Tonal ---------------------------------------------------------------------

/** Band-limited saw (polyBLEP). */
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

/** Sidechain duck from the groove's kicks (only while drums play). */
function pump(t: number) {
  if (!drumsOn(t)) return 1;
  const since = (t - T_DROP) % BEAT_S;
  return 1 - 0.55 * Math.exp(-since * 9);
}

const drumsOn = (t: number) => (t >= T_DROP && t < T_BREAK) || (t >= T_DROP2 && t < T_CTA);

function pad(t0: number, t1: number, notes: number[], cutoff: (t: number) => number, gain: number) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor((t1 - t0 + 0.6) * SR);
  const detune = [-0.11, 0, 0.09];
  const phases = notes.map(() => detune.map(() => [Math.random(), Math.random()]));
  const fl = svf();
  const fr = svf();
  for (let k = 0; k < n; k++) {
    const t = t0 + k / SR;
    const env = Math.min(1, (k / SR) / 0.25) * (t > t1 ? Math.max(0, 1 - (t - t1) / 0.6) : 1);
    let l = 0;
    let r = 0;
    notes.forEach((m, ni) => {
      detune.forEach((d, di) => {
        const pr = phases[ni][di];
        const fL = midi(m + d) / SR;
        const fR = midi(m - d * 0.8) / SR;
        pr[0] = (pr[0] + fL) % 1;
        pr[1] = (pr[1] + fR) % 1;
        l += saw(pr[0], fL);
        r += saw(pr[1], fR);
      });
    });
    const c = cutoff(t);
    const g = (env * gain * pump(t)) / (notes.length * 3);
    add(s + k, fl(l, c, 0.5).low * g, fr(r, c, 0.5).low * g, 0.45);
  }
}

function bassNote(t0: number, dur: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  const f = midi(m);
  const flt = svf();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    ph = (ph + f / SR) % 1;
    const env = Math.min(1, t / 0.005) * Math.exp(-t * 3) * Math.min(1, (n - k) / 200);
    const raw = Math.sin(2 * Math.PI * ph) * 0.8 + saw(ph, f / SR) * 0.35;
    const v = flt(raw, 420 + 900 * Math.exp(-t * 12), 0.6).low * env * 0.5 * gain * pump(t0 + t);
    add(s + k, v, v);
  }
}

function pluck(t0: number, m: number, gain = 1, pan = 0) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(0.5 * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const w = 2 * Math.PI * f * t;
    const v = (Math.sin(w) + 0.35 * Math.sin(2 * w) + 0.12 * Math.sin(3 * w)) * Math.exp(-t * 9) * 0.11 * gain;
    add(s + k, v * (1 - pan), v * (1 + pan), 0.5);
  }
}

function bell(t0: number, m: number, gain = 1) {
  const s = Math.floor(t0 * SR);
  const n = Math.floor(2.5 * SR);
  const f = midi(m);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const v =
      (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 3)) *
      Math.exp(-t * 1.6) * 0.1 * gain;
    add(s + k, v, v, 0.7);
  }
}

// --- Arrangement -------------------------------------------------------------

// Intro: low drone and a clock tick, tension building to the drop.
impact(0, 0.55);
pad(0, T_DROP, [33, 45, 52], (t) => 220 + 900 * (t / T_DROP) ** 2, 0.9);
for (let t = T_DROP - BEAT_S; t > 0.4; t -= BEAT_S) tick(t, 0.6 + 0.6 * (t / T_DROP));
for (let t = T_DROP - BAR_S; t > 0.4; t -= BAR_S / 2) kick(t, 0.35);
riser(T_DROP - 3, T_DROP, 1);

// Groove sections.
function groove(t0: number, t1: number, arpFrom: number) {
  for (let t = t0; t < t1 - 1e-6; t += BEAT_S / 2) {
    const step = Math.round((t - t0) / (BEAT_S / 2));
    const beatIdx = Math.floor(step / 2) % 4;
    if (step % 2 === 0) {
      kick(t);
      if (beatIdx === 1 || beatIdx === 3) clap(t);
    } else {
      hat(t, 1, step % 8 === 7);
    }
    hat(t + BEAT_S / 4, 0.45);
    const ch = chordAt(t + 1e-4);
    bassNote(t, BEAT_S / 2 - 0.01, ch.bass + (step % 4 === 3 ? 12 : 0), step % 2 === 0 ? 1 : 0.75);
  }
  // Pads, one chord per bar.
  for (let b = t0; b < t1 - 1e-6; b += BAR_S) {
    const end = Math.min(b + BAR_S, t1);
    pad(b, end, chordAt(b + 1e-4).notes, () => 1900, 0.55);
  }
  // Arp: 16ths over chord tones, up an octave, after a few bars.
  for (let t = arpFrom; t < t1 - 1e-6; t += BEAT_S / 4) {
    const step = Math.round((t - arpFrom) / (BEAT_S / 4));
    const ch = chordAt(t + 1e-4).notes;
    const order = [0, 2, 1, 3, 2, 1, 3, 2];
    pluck(t, ch[order[step % 8]] + 12, step % 4 === 0 ? 1 : 0.7, step % 2 ? 0.4 : -0.4);
  }
}

impact(T_DROP, 1);
groove(T_DROP, T_BREAK, T_DROP + BAR_S * 4);

// Breakdown under "share": pads and arp only, filter opening, riser back in.
const breakEnd = T_DROP2;
for (let b = T_BREAK; b < breakEnd - 1e-6; b += BAR_S) {
  const end = Math.min(b + BAR_S, breakEnd);
  pad(b, end, chordAt(b + 1e-4).notes, (t) => 700 + 1400 * ((t - T_BREAK) / (breakEnd - T_BREAK)), 0.7);
}
for (let t = T_BREAK; t < breakEnd - 1e-6; t += BEAT_S / 2) {
  const step = Math.round((t - T_BREAK) / (BEAT_S / 2));
  pluck(t, chordAt(t + 1e-4).notes[[0, 2, 3, 1][step % 4]] + 12, 0.8, step % 2 ? 0.5 : -0.5);
}
riser(breakEnd - 2.5, breakEnd, 0.9);

impact(T_DROP2, 0.9);
groove(T_DROP2, T_CTA, T_DROP2);

// Closing card: a final hit, then F → C to resolve, with a bell.
impact(T_CTA, 1);
pad(T_CTA, T_CTA + BAR_S, [53, 57, 60, 65, 69], (t) => 2200 - 900 * Math.min(1, (t - T_CTA) / 6), 0.8);
pad(T_CTA + BAR_S, END, [48, 55, 60, 64, 67], () => 1500, 0.8);
bassNote(T_CTA, BAR_S, 41, 0.9);
bassNote(T_CTA + BAR_S, END - T_CTA - BAR_S, 36, 0.9);
[72, 76, 79, 84].forEach((m, i) => bell(T_CTA + 0.05 + i * 0.12, m, 0.9));
bell(T_CTA + BAR_S, 79, 0.8);

// --- Reverb (Schroeder) + master --------------------------------------------

function reverb(input: Float32Array, out: Float32Array, offset: number) {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  const aps = [225, 556].map((d) => ({ buf: new Float32Array(d + offset), i: 0 }));
  let lp = 0;
  for (let k = 0; k < LEN; k++) {
    let sum = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      lp = y * 0.75 + lp * 0.25;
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
    out[k] += x * 0.45;
  }
}
reverb(RL, L, 0);
reverb(RR, R, 23);

// Fade out over the last 2.5 s.
const fadeFrom = Math.floor((END - 2.5) * SR);
let peak = 0;
for (let k = 0; k < LEN; k++) {
  const fade = k > fadeFrom ? Math.max(0, 1 - (k - fadeFrom) / (2.5 * SR)) : 1;
  L[k] = Math.tanh(L[k] * 1.1) * fade;
  R[k] = Math.tanh(R[k] * 1.1) * fade;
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

const dir = path.join(process.cwd(), "launch-video/public");
mkdirSync(dir, { recursive: true });
const wav = path.join(dir, "music.wav");
writeFileSync(wav, Buffer.concat([header, data]));
execFileSync(
  "npx",
  ["--no-install", "remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", path.join(dir, "music.mp3")],
  { stdio: ["ignore", "ignore", "inherit"] },
);
console.log(`music.mp3: ${END.toFixed(1)}s, drop at ${T_DROP.toFixed(1)}s, breakdown ${T_BREAK.toFixed(1)}s, closing ${T_CTA.toFixed(1)}s`);
