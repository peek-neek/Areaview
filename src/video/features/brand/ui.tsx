import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, fontFamily } from "../../launch/kit";

// The brand film's visual language: an off-white void, one thing in focus at
// a time, everything else pulled out of focus by depth; long dollies that
// arrive softly; type with a caret; motion blur that follows the camera.

// The site's light theme (globals.css :root, via the video kit): warm paper,
// near-black ink, the red primary, hairline borders, and square corners.
export const INK = C.ink;
export const SUB = C.muted;
export const RED = C.red;
export const LINE = C.border;
export const PAPER = C.paper;
/** A faint fill: the muted/accent token. */
export const WASH = "#f4f1ef";

/**
 * The frame this film is rendered into: 1920×1080, or 1080×1920 for phones.
 * Shots lay themselves out from it; the camera centres on it.
 */
export function useStage() {
  const { width, height } = useVideoConfig();
  return { W: width, H: height, CX: width / 2, CY: height / 2, portrait: height > width };
}

/**
 * The site has no rounded corners (--radius: 0, Clerk and MapLibre squared
 * too): neither does anything in this film, shared app mock-ups included.
 * Status dots, avatars, window buttons and glows opt out with data-round.
 * On phones, the section pages stack their columns.
 */
const FILM_CSS = `
.av-brand *:not([data-round]), .av-brand *:not([data-round])::before, .av-brand *:not([data-round])::after { border-radius: 0 !important; }
.av-stack > div { grid-template-columns: 1fr !important; }
`;

/** Arrivals: fast out, a long soft landing. */
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
/** Dollies: slow in, slow out. */
export const GLIDE = Easing.bezier(0.65, 0, 0.35, 1);
/** Rushes into a cut: accelerating. */
export const RUSH = Easing.bezier(0.55, 0, 1, 0.45);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const ramp = (frame: number, a: number, b: number, ease = OUT) => (b <= a ? (frame >= a ? 1 : 0) : ease(clamp01((frame - a) / (b - a))));

/** The void every shot sits in. */
export function Void({ children }: { children?: ReactNode }) {
  return (
    <AbsoluteFill className="av-brand" style={{ background: `radial-gradient(ellipse 75% 70% at 50% 46%, #fbfaf9 0%, ${PAPER} 52%, #ebe8e4 100%)`, fontFamily, color: INK, overflow: "hidden" }}>
      <style>{FILM_CSS}</style>
      {children}
    </AbsoluteFill>
  );
}

/** A camera key: look at stage point (x, y) at scale `s`, tilted `rx` degrees, arriving at `at`. */
export type CamKey = { at: number; x: number; y: number; s: number; rx?: number; ease?: (t: number) => number };

function camAt(keys: CamKey[], f: number) {
  if (f <= keys[0].at) return { ...keys[0], rx: keys[0].rx ?? 0 };
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (f <= b.at) {
      const t = (b.ease ?? GLIDE)(clamp01((f - a.at) / (b.at - a.at)));
      // Scale travels in log space so pushes and pulls feel even.
      const s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s, rx: (a.rx ?? 0) + ((b.rx ?? 0) - (a.rx ?? 0)) * t };
    }
  }
  const z = keys[keys.length - 1];
  return { ...z, rx: z.rx ?? 0 };
}

/**
 * Frames the stage (the frame's own size; desktop app mock-ups stay 1920×1080
 * inside it and are framed by the keys). Each key is reached at its `at`, easing from the
 * one before. The faster the camera moves, the more the frame blurs.
 *
 * Kept crisp when zoomed in: the motion blur sits on an outer layer, so it
 * blurs the finished frame rather than making Chrome draw the stage at 1×
 * and stretch it; and the 3D perspective is only switched on while the
 * camera is actually tilted, for the same reason.
 */
export function Cam({ keys, children, blur = 1 }: { keys: CamKey[]; children: ReactNode; blur?: number }) {
  const frame = useCurrentFrame();
  const { W, H, CX, CY } = useStage();
  const c = camAt(keys, frame);
  const p = camAt(keys, frame - 1);
  const speed = Math.hypot((c.x - p.x) * c.s, (c.y - p.y) * c.s) + Math.abs(Math.log(c.s / p.s)) * 1400;
  // Only real moves blur: a slow drift (following the typing) stays sharp.
  const mb = Math.min(10, Math.max(0, speed - 18) * 0.06) * blur;
  const tilt = Math.abs(c.rx) > 0.01;
  return (
    <AbsoluteFill style={{ perspective: tilt ? 2400 : undefined, perspectiveOrigin: "50% 60%", filter: mb > 0.3 ? `blur(${mb.toFixed(2)}px)` : undefined }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformOrigin: `${c.x}px ${c.y}px`,
          transform: `translate(${CX - c.x}px, ${CY - c.y}px) scale(${c.s})${tilt ? ` rotateX(${c.rx}deg)` : ""}`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}

/** Pulls its children into focus at `inAt` and out of it at `outAt`. */
export function Focus({ inAt = -100, outAt, dur = 14, depth = 18, drift = 0, style, children }: { inAt?: number; outAt?: number; dur?: number; depth?: number; drift?: number; style?: CSSProperties; children: ReactNode }) {
  const frame = useCurrentFrame();
  const a = ramp(frame, inAt, inAt + dur);
  const b = outAt == null ? 0 : ramp(frame, outAt, outAt + dur, GLIDE);
  if (a <= 0 || b >= 1) return null;
  const blur = depth * ((1 - a) + b);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: a * (1 - b),
        filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
        transform: `translateX(${(1 - a) * drift - b * drift}px) scale(${1.04 - 0.04 * a - 0.03 * b})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Type that appears a character at a time, with a caret that blinks once it's done. */
export function Typed({ text, at, per = 1.6, caretUntil, caretColor = INK, style }: { text: string; at: number; per?: number; caretUntil?: number; caretColor?: string; style?: CSSProperties }) {
  const frame = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((frame - at) / per) + 1));
  const done = frame >= at + text.length * per;
  const showCaret = frame >= at - 10 && (caretUntil == null || frame < caretUntil) && (!done || Math.floor((frame - at) / 15) % 2 === 0);
  return (
    <span style={{ whiteSpace: "pre", ...style }}>
      {frame >= at ? text.slice(0, n) : ""}
      <span style={{ display: "inline-block", width: "0.06em", height: "1.05em", marginLeft: "0.04em", verticalAlign: "-0.15em", background: caretColor, opacity: showCaret ? 1 : 0 }} />
    </span>
  );
}

export type WheelItem = { label: string; icon?: ReactNode; color?: string };

/**
 * Words on a wheel: the one in focus sits in the middle, its neighbours fade
 * and blur with distance. `steps` are [frame, index] pairs.
 */
export function Wheel({ items, steps, size = 96, gap = 80, y, weight = 550, style }: { items: WheelItem[]; steps: [number, number][]; size?: number; gap?: number; y?: number; weight?: number; style?: CSSProperties }) {
  const frame = useCurrentFrame();
  const { W, CX, CY } = useStage();
  y ??= CY;
  const widths = items.map((it) => it.label.length * size * 0.53 + (it.icon ? size * 0.85 : 0));
  const centers: number[] = [];
  widths.reduce((x, w) => {
    centers.push(x + w / 2);
    return x + w + gap;
  }, 0);
  let pos = steps[0][1];
  for (let i = 1; i < steps.length; i++) {
    const [f, idx] = steps[i];
    const t = ramp(frame, f - 4, f + 14);
    pos += (idx - steps[i - 1][1]) * t;
  }
  const lo = Math.floor(pos);
  const hi = Math.min(items.length - 1, lo + 1);
  const cx = centers[lo] + (centers[hi] - centers[lo]) * (pos - lo);
  return (
    <div style={{ position: "absolute", left: 0, top: y - size * 0.7, width: W, height: size * 1.4, ...style }}>
      {items.map((it, i) => {
        const d = Math.abs(i - pos);
        const op = clamp01(1 - d * 0.62);
        if (op <= 0.01) return null;
        return (
          <div
            key={it.label}
            style={{
              position: "absolute",
              left: CX + centers[i] - cx,
              top: 0,
              height: size * 1.4,
              translate: "-50% 0",
              display: "flex",
              alignItems: "center",
              gap: size * 0.22,
              whiteSpace: "nowrap",
              fontSize: size,
              fontWeight: weight,
              letterSpacing: "-0.035em",
              color: d < 0.5 && it.color ? it.color : INK,
              opacity: op,
              filter: d > 0.05 ? `blur(${(d * 9).toFixed(2)}px)` : undefined,
              scale: String(1 - Math.min(d, 1.5) * 0.08),
            }}
          >
            {it.icon}
            {it.label}
          </div>
        );
      })}
    </div>
  );
}

/** A white card, square like the site's: the composer, a chip, a link. */
export function Pill({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${LINE}`, boxShadow: "0 1px 2px rgba(22,22,20,0.04), 0 24px 60px -28px rgba(22,22,20,0.22)", display: "flex", alignItems: "center", fontFamily, color: INK, ...style }}>
      {children}
    </div>
  );
}

/** A spring-ish pop for things that land on a beat. */
export const land = (frame: number, at: number, dur = 12) => {
  const t = clamp01((frame - at) / dur);
  return t <= 0 ? 0 : interpolate(t, [0, 0.6, 1], [0, 1.04, 1], { easing: OUT });
};
