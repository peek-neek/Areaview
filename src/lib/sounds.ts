"use client";

/**
 * Soft notification sounds, synthesized with the Web Audio API (no audio
 * files to load). Every sound is a few quiet, bell-like sine tones with a
 * gentle attack, a long fade and a touch of echo, so they sit in the
 * background instead of beeping.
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

  // Tones → soft low-pass → master volume, plus a quiet echo for space.
  const tone = context.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2800;
  const master = context.createGain();
  master.gain.value = 0.12;
  const delay = context.createDelay(1);
  delay.delayTime.value = 0.17;
  const feedback = context.createGain();
  feedback.gain.value = 0.2;
  const wet = context.createGain();
  wet.gain.value = 0.16;

  tone.connect(master);
  tone.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(master);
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

/** One bell-like note: a sine with faint, faster-fading overtones. */
function bell(ctx: AudioContext, out: AudioNode, note: Note) {
  const { freq, at, gain = 1, decay = 0.9, attack = 0.015 } = note;
  const start = ctx.currentTime + 0.02 + at;
  const end = start + attack + decay;

  const partials: [multiple: number, level: number, fade: number][] = [
    [1, 1, 1],
    [2, 0.16, 0.55],
    [3, 0.04, 0.35],
  ];
  for (const [multiple, level, fade] of partials) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * multiple;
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

// Notes (Hz).
const C4 = 261.63;
const E4 = 329.63;
const A4 = 440;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;

const SOUNDS: Record<SoundKind, Note[]> = {
  // A gentle rising fourth.
  success: [
    { freq: A4, at: 0, gain: 0.8, decay: 0.7 },
    { freq: D5, at: 0.11, gain: 0.7, decay: 0.9 },
  ],
  // Two low, slow notes stepping down: noticeable, never harsh.
  error: [
    { freq: E4, at: 0, gain: 0.75, decay: 0.8, attack: 0.04 },
    { freq: C4, at: 0.16, gain: 0.7, decay: 1.1, attack: 0.04 },
  ],
  // A single soft bell.
  info: [{ freq: D5, at: 0, gain: 0.6, decay: 0.9 }],
  // The same note twice, softly.
  warning: [
    { freq: A4, at: 0, gain: 0.6, decay: 0.45, attack: 0.025 },
    { freq: A4, at: 0.2, gain: 0.55, decay: 0.8, attack: 0.025 },
  ],
  // Report ready: a slow major arpeggio with a quiet shimmer on top.
  complete: [
    { freq: C5, at: 0, gain: 0.65, decay: 1.2 },
    { freq: E5, at: 0.1, gain: 0.6, decay: 1.2 },
    { freq: G5, at: 0.2, gain: 0.55, decay: 1.3 },
    { freq: C6, at: 0.32, gain: 0.35, decay: 1.6 },
  ],
};

/** Plays a notification sound, if the agent has sounds on. */
export function playSound(kind: SoundKind) {
  if (!soundsEnabled()) return;
  const ctx = getContext();
  if (!ctx || !input) return;
  const out = input;
  const play = () => SOUNDS[kind].forEach((note) => bell(ctx, out, note));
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
