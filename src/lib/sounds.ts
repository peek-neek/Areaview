"use client";

/**
 * Soft notification sounds, synthesized with the Web Audio API (no audio
 * files to load). Each sound is one to three low, rounded notes, like a
 * felt mallet on a wooden bar: almost pure sine tones in the middle of the
 * range, eased in rather than struck, softened by a low-pass filter and
 * given a little space by two quiet echoes. Nothing sits high enough, or
 * starts sharply enough, to sting.
 *
 * Sounds only play when the agent has them on (the "Sounds" item in the
 * account menu, saved in this browser) and the browser allows audio, which
 * it does after the first click or key press on the page.
 */

export type SoundKind = "success" | "error" | "info" | "warning" | "complete";

const STORAGE_KEY = "areaview:sounds";

// ---------------------------------------------------------------------------
// Preference (on unless turned off; read by useSoundsEnabled)
// ---------------------------------------------------------------------------

const listeners = new Set<() => void>();

export function soundsEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundsEnabled(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
  listeners.forEach((listener) => listener());
  if (on) playSound("info");
}

export function subscribeSounds(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ---------------------------------------------------------------------------
// Audio graph
// ---------------------------------------------------------------------------

let context: AudioContext | null = null;
let input: AudioNode | null = null;

function getContext() {
  if (typeof window === "undefined") return null;
  if (context) return context;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();

  // Notes → low-pass (takes the edge off) → master volume, plus two quiet,
  // darker reflections for a little space. Neither feeds back, so nothing
  // rings on after the note.
  const tone = context.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 1800;
  tone.Q.value = 0.5;
  const master = context.createGain();
  master.gain.value = 0.1;
  tone.connect(master);

  const reflections: [seconds: number, level: number][] = [
    [0.05, 0.2],
    [0.12, 0.1],
  ];
  for (const [seconds, level] of reflections) {
    const delay = context.createDelay(1);
    delay.delayTime.value = seconds;
    const dark = context.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 1100;
    const gain = context.createGain();
    gain.gain.value = level;
    tone.connect(delay).connect(dark).connect(gain).connect(master);
  }
  master.connect(context.destination);
  input = tone;
  return context;
}

/**
 * Creates (or wakes) the audio context inside a click or key press, so
 * sounds for things that finish later (a report built in the background)
 * are allowed to play.
 */
export function primeSounds() {
  if (!soundsEnabled()) return;
  const ctx = getContext();
  if (ctx?.state === "suspended") void ctx.resume().catch(() => {});
}

type Note = {
  /** Frequency in Hz. */
  freq: number;
  /** Seconds after the sound starts. */
  at: number;
  /** Relative loudness, 0–1. */
  gain?: number;
  /** Fade-out length in seconds. */
  decay?: number;
  /** Fade-in length in seconds (longer is softer). */
  attack?: number;
};

/**
 * One soft mallet note: a sine with a faint octave that fades almost at
 * once (the "wood" of the tap), settling a hair into pitch so it sounds
 * rounded rather than electronic.
 */
function mallet(ctx: AudioContext, out: AudioNode, note: Note) {
  const { freq, at, gain = 1, decay = 0.6, attack = 0.02 } = note;
  const start = ctx.currentTime + 0.02 + at;
  const end = start + attack + decay;

  const partials: [multiple: number, level: number, fade: number][] = [
    [1, 1, 1],
    [2, 0.07, 0.25],
  ];
  for (const [multiple, level, fade] of partials) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * multiple * 1.006, start);
    osc.frequency.exponentialRampToValueAtTime(freq * multiple, start + 0.05);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain * level, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay * fade);
    osc.connect(env).connect(out);
    osc.start(start);
    osc.stop(end + 0.05);
    osc.onended = () => env.disconnect();
  }
}

// Notes (Hz), kept in the warm middle of the range: nothing above E5.
const D4 = 293.66;
const E4 = 329.63;
const F4 = 349.23;
const G4 = 392;
const A4 = 440;
const C5 = 523.25;
const E5 = 659.25;

const SOUNDS: Record<SoundKind, Note[]> = {
  // Two notes rising a fourth, quick and light: "done".
  success: [
    { freq: G4, at: 0, gain: 0.7, decay: 0.45 },
    { freq: C5, at: 0.09, gain: 0.6, decay: 0.7 },
  ],
  // Two low notes falling a minor third, eased in: noticeable, not alarming.
  error: [
    { freq: F4, at: 0, gain: 0.65, decay: 0.5, attack: 0.035 },
    { freq: D4, at: 0.14, gain: 0.6, decay: 0.8, attack: 0.035 },
  ],
  // A single soft tap.
  info: [{ freq: A4, at: 0, gain: 0.55, decay: 0.6 }],
  // The same low note twice, gently.
  warning: [
    { freq: E4, at: 0, gain: 0.55, decay: 0.35, attack: 0.03 },
    { freq: E4, at: 0.17, gain: 0.5, decay: 0.6, attack: 0.03 },
  ],
  // Report ready: a slow, open major chord rolled upward.
  complete: [
    { freq: G4, at: 0, gain: 0.55, decay: 1 },
    { freq: C5, at: 0.11, gain: 0.5, decay: 1.1 },
    { freq: E5, at: 0.22, gain: 0.4, decay: 1.3 },
  ],
};

/** Plays a notification sound, if the agent has sounds on. */
export function playSound(kind: SoundKind) {
  if (!soundsEnabled()) return;
  const ctx = getContext();
  if (!ctx || !input) return;
  const out = input;
  const play = () => SOUNDS[kind].forEach((note) => mallet(ctx, out, note));
  if (ctx.state === "running") return play();
  // Not allowed yet (no click on the page so far). If the browser lets it
  // resume right away, play; a sound that would arrive late is dropped.
  const asked = Date.now();
  ctx
    .resume()
    .then(() => {
      if (Date.now() - asked < 800) play();
    })
    .catch(() => {});
}
