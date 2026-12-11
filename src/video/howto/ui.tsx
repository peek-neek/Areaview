import { ArrowUpIcon, CheckIcon, Loader2Icon, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { alpha, Backdrop, C, fontFamily, io, pop, SceneShell, Sfx, useLocal } from "../launch/kit";

// Building blocks for the how-to film: the app's light UI (square corners,
// Inter, hairline borders), a camera that glides between points of the
// stage, and a cursor that moves and clicks like a person.

export { alpha, C, fontFamily, io, pop, Sfx, useLocal };

/** The app's light theme, as globals.css has it. */
export const T = {
  bg: "#f6f5f4",
  card: "#ffffff",
  ink: "#161614",
  sub: "rgba(22,22,20,0.62)",
  faint: "rgba(22,22,20,0.42)",
  border: "#e9e5e0",
  muted: "#f4f1ef",
  red: "#d10001",
} as const;

/** The app window on the stage: the camera never shows past it. */
export const WIN = { x: 160, y: 130, w: 1600, h: 880 } as const;

/** Calm, symmetric ease for camera and cursor travel. */
export const GLIDE = Easing.bezier(0.65, 0, 0.35, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Interpolates through keyframes `[{at, ...values}]` with GLIDE between them. */
function through<K extends string>(frame: number, keys: ({ at: number } & Record<K, number>)[], field: K, dur: (i: number) => number) {
  if (frame <= keys[0].at) return keys[0][field];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const start = Math.max(keys[i - 1].at, k.at - dur(i));
    if (frame < k.at) {
      if (frame < start) return keys[i - 1][field];
      return interpolate(frame, [start, k.at], [keys[i - 1][field], k[field]], { ...clamp, easing: GLIDE });
    }
  }
  return keys[keys.length - 1][field];
}

// --- Camera -------------------------------------------------------------------

/** A camera stop: look at (x, y) on the 1920×1080 stage at zoom `s`, arriving at `at`. */
export type Shot = { at: number; x: number; y: number; s: number; dur?: number };

/**
 * Frames the stage: each shot is reached around its `at`, gliding there over
 * `dur` frames (default 32). Everything inside, cursor included, moves with it.
 */
export function Camera({ shots, children }: { shots: Shot[]; children: ReactNode }) {
  const { frame } = useLocal();
  // Fit each shot inside the window (plus a little air) up front, so the
  // path between shots never has to be corrected mid-move. Zoom travels in
  // log space, so zooming in and out feel equally even.
  const keep = (v: number, lo: number, len: number, half: number) => {
    const min = lo - 20 + half;
    const max = lo + len + 20 - half;
    return min > max ? lo + len / 2 : Math.min(max, Math.max(min, v));
  };
  const fitted = shots.map((sh) => ({
    at: sh.at,
    x: keep(sh.x, WIN.x, WIN.w, 960 / sh.s),
    y: keep(sh.y, WIN.y, WIN.h, 540 / sh.s),
    z: Math.log(sh.s),
  }));
  const d = (i: number) => shots[i].dur ?? 32;
  // The eased path, followed by a critically damped "operator": every start,
  // stop and hand-over between shots is rounded off, with no overshoot and
  // no change of direction.
  const W = 0.3;
  const STEP = 0.5;
  let x = fitted[0].x;
  let y = fitted[0].y;
  let z = fitted[0].z;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  for (let f = 0; f <= frame; f += STEP) {
    const tx = through(f, fitted, "x", d);
    const ty = through(f, fitted, "y", d);
    const tz = through(f, fitted, "z", d);
    vx += (W * W * (tx - x) - 2 * W * vx) * STEP;
    vy += (W * W * (ty - y) - 2 * W * vy) * STEP;
    vz += (W * W * (tz - z) - 2 * W * vz) * STEP;
    x += vx * STEP;
    y += vy * STEP;
    z += vz * STEP;
  }
  const s = Math.exp(z);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: "0 0", translate: `${960 - x * s}px ${540 - y * s}px`, scale: String(s) }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// --- Cursor -------------------------------------------------------------------

/** A cursor stop: be at (x, y) at frame `at`, travelling `dur` frames (default 18). */
export type Stop = { at: number; x: number; y: number; dur?: number };

/**
 * A pointer that glides between stops on a slight arc and dips when it
 * clicks (a ring spreads from the tip, with a click sound).
 */
export function Cursor({ stops, clicks = [], appear = 0, hideAt, volume = 0.32 }: { stops: Stop[]; clicks?: number[]; appear?: number; hideAt?: number; volume?: number }) {
  const { frame } = useLocal();
  const d = (i: number) => stops[i].dur ?? 18;
  let x = through(frame, stops, "x", d);
  let y = through(frame, stops, "y", d);
  // A gentle arc: push sideways mid-move, like a wrist turning.
  for (let i = 1; i < stops.length; i++) {
    const start = stops[i].at - d(i);
    if (frame > start && frame < stops[i].at) {
      const p = (frame - start) / d(i);
      const dx = stops[i].x - stops[i - 1].x;
      const dy = stops[i].y - stops[i - 1].y;
      const len = Math.hypot(dx, dy) || 1;
      const bow = Math.sin(Math.PI * p) * Math.min(40, len * 0.12);
      x += (-dy / len) * bow;
      y += (dx / len) * bow;
    }
  }
  const press = clicks.reduce((m, c) => Math.max(m, frame >= c - 3 && frame <= c + 5 ? 1 - Math.abs(frame - c) / 5 : 0), 0);
  const shown = io(frame, appear, appear + 8) * (hideAt == null ? 1 : 1 - io(frame, hideAt, hideAt + 8));
  return (
    <>
      {clicks.map((c) => {
        const p = io(frame, c, c + 16, 0, 1, Easing.out(Easing.cubic));
        if (frame < c || frame > c + 18) return null;
        const at = { x: through(c, stops, "x", d), y: through(c, stops, "y", d) };
        return (
          <div data-round
            key={c}
            style={{
              position: "absolute",
              left: at.x - 26,
              top: at.y - 26,
              width: 52,
              height: 52,
              borderRadius: 99,
              border: `2.5px solid ${alpha(T.ink, 0.5)}`,
              scale: String(0.3 + p * 0.9),
              opacity: 1 - p,
            }}
          />
        );
      })}
      <svg
        width={34}
        height={34}
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          left: x - 6,
          top: y - 3,
          opacity: shown,
          scale: String(1 - press * 0.16),
          transformOrigin: "6px 3px",
          filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.28))",
          zIndex: 50,
        }}
      >
        <path d="M5.5 3.2 L19 13.6 L12.6 14.4 L16 21 L13 22.4 L9.7 15.8 L5.5 20 Z" fill={T.ink} stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
      {clicks.map((c) => (
        <Sfx key={`s${c}`} at={c} name="mouse-click" volume={volume} />
      ))}
    </>
  );
}

// --- Text -------------------------------------------------------------------

/** `text` typed from frame `at`, `per` frames a character, with a caret while typing. */
export function Typed({ text, at, per = 1.6, caret = true, style }: { text: string; at: number; per?: number; caret?: boolean; style?: CSSProperties }) {
  const { frame } = useLocal();
  const n = Math.max(0, Math.min(text.length, Math.floor((frame - at) / per)));
  const typing = frame >= at - 10 && n < text.length + 4;
  const blink = Math.floor(frame / 8) % 2 === 0;
  return (
    <span style={style}>
      {text.slice(0, n)}
      {caret && typing && (
        <span style={{ display: "inline-block", width: 2, height: "1.1em", background: T.ink, marginLeft: 1, verticalAlign: "-0.18em", opacity: blink || n < text.length ? 1 : 0 }} />
      )}
    </span>
  );
}

/** Words fading in one by one, as text streams from the AI. */
export function Stream({ text, at, per = 2, style }: { text: string; at: number; per?: number; style?: CSSProperties }) {
  const { frame } = useLocal();
  const words = text.split(" ");
  return (
    <span style={style}>
      {words.map((w, i) => {
        const o = io(frame, at + i * per, at + i * per + 8);
        return (
          <span key={i} style={{ opacity: o, filter: o < 1 ? `blur(${(1 - o) * 4}px)` : undefined }}>
            {w}{" "}
          </span>
        );
      })}
    </span>
  );
}

// --- Scene frame ----------------------------------------------------------------

/** Step number and name, top-left, above the app window. */
export function Chapter({ n, title }: { n: number; title: string }) {
  const { frame } = useLocal();
  // In with the scene, then out of the way before dialogs open.
  const p = io(frame, 4, 26) * (1 - io(frame, 92, 110));
  return (
    <div
      style={{
        position: "absolute",
        left: 160,
        top: 34,
        display: "flex",
        alignItems: "center",
        gap: 16,
        opacity: p,
        translate: `${(1 - p) * -24}px 0`,
        fontFamily,
        zIndex: 60,
        background: "rgba(255,255,255,0.94)",
        border: `1px solid ${T.border}`,
        padding: "6px 22px 6px 6px",
        boxShadow: "0 12px 30px -16px rgba(22,22,20,0.25)",
      }}
    >
      <div style={{ height: 40, minWidth: 40, padding: "0 10px", background: T.red, color: "#fff", fontSize: 20, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: "0.02em" }}>
        {String(n).padStart(2, "0")}
      </div>
      <div style={{ fontSize: 30, fontWeight: 650, color: T.ink, letterSpacing: "-0.02em" }}>{title}</div>
    </div>
  );
}

/** Every UI scene: paper backdrop, chapter label, then the camera's view. */
export function HowtoScene({ chapter, children, overlay, glow = C.red }: { chapter?: { n: number; title: string }; children: ReactNode; overlay?: ReactNode; glow?: string }) {
  return (
    <SceneShell exit={8}>
      <Backdrop glow={glow} glowAt="50% 45%" />
      {children}
      {chapter && <Chapter {...chapter} />}
      {overlay}
    </SceneShell>
  );
}

// --- Controls (shadcn base-nova, square) ------------------------------------------

export function Btn({
  children,
  icon: Icon,
  variant = "outline",
  h = 40,
  style,
  pressed = 0,
}: {
  children?: ReactNode;
  icon?: LucideIcon;
  variant?: "outline" | "primary" | "dark" | "ghost";
  h?: number;
  style?: CSSProperties;
  pressed?: number;
}) {
  const look: Record<string, CSSProperties> = {
    outline: { background: T.card, border: `1px solid ${T.border}`, color: T.ink },
    primary: { background: T.red, color: "#fff", border: `1px solid ${T.red}` },
    dark: { background: T.ink, color: "#fff", border: `1px solid ${T.ink}` },
    ghost: { background: "transparent", color: T.sub, border: "1px solid transparent" },
  };
  return (
    <div
      style={{
        height: h,
        padding: children ? `0 ${h * 0.4}px` : 0,
        width: children ? undefined : h,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: h * 0.2,
        fontSize: h * 0.36,
        fontWeight: 550,
        whiteSpace: "nowrap",
        scale: String(1 - pressed * 0.05),
        boxShadow: variant === "outline" ? "0 1px 2px rgba(22,22,20,0.05)" : undefined,
        ...look[variant],
        ...style,
      }}
    >
      {Icon && <Icon size={h * 0.42} strokeWidth={2} />}
      {children}
    </div>
  );
}

/** A segmented toggle (ToggleGroup): the selected item is dark. `pick` is 0..1 between items a and b. */
export function Segmented({ items, pick, h = 40, style }: { items: { label: string; icon?: LucideIcon }[]; pick: number; h?: number; style?: CSSProperties }) {
  return (
    <div style={{ display: "inline-flex", border: `1px solid ${T.border}`, background: T.card, padding: 3, position: "relative", ...style }}>
      {items.map((it, i) => {
        const on = 1 - Math.min(1, Math.abs(pick - i));
        const Icon = it.icon;
        return (
          <div
            key={it.label}
            style={{
              height: h - 8,
              padding: `0 ${h * 0.34}px`,
              display: "flex",
              alignItems: "center",
              gap: 7,
              fontSize: h * 0.36,
              fontWeight: 550,
              background: alpha(T.ink, on),
              color: on > 0.5 ? "#fff" : T.sub,
            }}
          >
            {Icon && <Icon size={h * 0.4} strokeWidth={2} />}
            {it.label}
          </div>
        );
      })}
    </div>
  );
}

/** A labelled text input with typed content. */
export function Field({ label, children, h = 46, focus = 0, style }: { label?: string; children?: ReactNode; h?: number; focus?: number; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, ...style }}>
      {label && <div style={{ fontSize: 17, fontWeight: 600, color: T.ink }}>{label}</div>}
      <div
        style={{
          height: h,
          border: `1px solid ${focus > 0 ? alpha(T.ink, 0.25 + focus * 0.35) : T.border}`,
          boxShadow: focus > 0 ? `0 0 0 ${3 * focus}px ${alpha(T.ink, 0.08)}` : undefined,
          background: T.card,
          display: "flex",
          alignItems: "center",
          padding: "0 14px",
          fontSize: 18,
          color: T.ink,
          overflow: "hidden",
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Spinner({ size = 18, color = T.faint }: { size?: number; color?: string }) {
  const { frame } = useLocal();
  return <Loader2Icon size={size} color={color} style={{ rotate: `${frame * 14}deg` }} />;
}

/** A spinner that becomes a check at `done`. */
export function Progress({ done, color, size = 22 }: { done: number; color: string; size?: number }) {
  const { frame } = useLocal();
  if (frame < done) return <Spinner size={size} />;
  const s = pop(frame, done, 12);
  return (
    <div style={{ width: size, height: size, background: color, display: "flex", alignItems: "center", justifyContent: "center", scale: String(0.4 + 0.6 * s) }}>
      <CheckIcon size={size * 0.7} color="#fff" strokeWidth={3} />
    </div>
  );
}

/** A modal over a dimmed page, popping in at `at` and out at `out`. Its content starts 120px below `top` (92 without a description). */
export function Dialog({ at, out, width, title, description, children, x = 960, top }: { at: number; out?: number; width: number; title: string; description?: string; children: ReactNode; x?: number; top: number }) {
  const { frame } = useLocal();
  const p = io(frame, at, at + 14) * (out == null ? 1 : 1 - io(frame, out, out + 10));
  if (p <= 0) return null;
  return (
    <>
      <div style={{ position: "absolute", left: 160, top: 130, width: 1600, height: 880, background: alpha(T.ink, 0.22 * p) }} />
      <div
        style={{
          position: "absolute",
          left: x - width / 2,
          top,
          width,
          scale: String(0.96 + p * 0.04),
          opacity: p,
          background: T.card,
          border: `1px solid ${T.border}`,
          boxShadow: "0 50px 100px -30px rgba(22,22,20,0.35)",
          padding: 34,
          fontFamily,
        }}
      >
        <div style={{ fontSize: 26, lineHeight: "32px", fontWeight: 650, letterSpacing: "-0.02em", color: T.ink }}>{title}</div>
        {description && <div style={{ marginTop: 6, fontSize: 17, lineHeight: "22px", color: T.sub }}>{description}</div>}
        <div style={{ marginTop: 26, position: "relative" }}>{children}</div>
      </div>
    </>
  );
}

/** A sonner-style toast, bottom-right of the app window. */
export function Toast({ at, title, description, out }: { at: number; title: string; description?: string; out?: number }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 15);
  const o = out == null ? 1 : 1 - io(frame, out, out + 10);
  if (frame < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        right: 160 + 28,
        bottom: 1080 - 1010 + 28,
        width: 380,
        padding: "16px 18px",
        background: T.card,
        border: `1px solid ${T.border}`,
        boxShadow: "0 24px 50px -20px rgba(22,22,20,0.3)",
        display: "flex",
        gap: 12,
        opacity: Math.min(1, s * 1.5) * o,
        translate: `0 ${(1 - s) * 40}px`,
        fontFamily,
        zIndex: 40,
      }}
    >
      <div data-round style={{ width: 22, height: 22, borderRadius: 99, background: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1, flexShrink: 0 }}>
        <CheckIcon size={14} color="#fff" strokeWidth={3} />
      </div>
      <div>
        <div style={{ fontSize: 17, fontWeight: 600, color: T.ink }}>{title}</div>
        {description && <div style={{ fontSize: 15, color: T.sub, marginTop: 2 }}>{description}</div>}
      </div>
    </div>
  );
}

/** The red square submit button of the address search. */
export function SubmitButton({ size = 56, pressed = 0 }: { size?: number; pressed?: number }) {
  return (
    <div style={{ width: size, height: size, background: T.red, display: "flex", alignItems: "center", justifyContent: "center", scale: String(1 - pressed * 0.08), flexShrink: 0 }}>
      <ArrowUpIcon size={size * 0.42} color="#fff" strokeWidth={2.4} />
    </div>
  );
}

/** 1 for a few frames around `at` (a button being pressed). */
export const pressAt = (frame: number, at: number) => (frame >= at - 2 && frame <= at + 6 ? 1 - Math.abs(frame - at - 1) / 5 : 0);
