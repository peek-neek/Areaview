import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/Inter";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SECTION_ACCENT } from "../../components/globals/report/section-theme";
import { AREAVIEW } from "../../lib/branding";

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

/** The app's palette (globals.css light theme) plus a night tone. */
export const C = {
  paper: "#f6f5f4",
  card: "#ffffff",
  ink: "#161614",
  muted: "#74716d",
  border: "#e9e5e0",
  red: "#d10001",
  night: "#0c0c0b",
  nightCard: "#191917",
  nightBorder: "#2a2a27",
} as const;

/**
 * The site has no rounded corners (--radius: 0): neither do the app and
 * marketing UI in these films. Only things that really are round keep
 * theirs, marked data-round: status dots, phones and their apps, iOS
 * notifications, email apps, the cursor's click ring.
 */
export const SQUARE_CLASS = "av-square";
export function SquareCorners() {
  return <style>{`.${SQUARE_CLASS} *:not([data-round]), .${SQUARE_CLASS} *:not([data-round])::before, .${SQUARE_CLASS} *:not([data-round])::after { border-radius: 0 !important; }`}</style>;
}

/** Each report tab's colour, as in the app (overview = brand red). */
export const ACCENT = { ...SECTION_ACCENT, overview: C.red } as const;

/** Hex colour with an alpha (0–1). */
export const alpha = (hex: string, a: number) =>
  `${hex}${Math.round(a * 255)
    .toString(16)
    .padStart(2, "0")}`;

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 (or from→to) between frames a and b, eased out. */
export const io = (frame: number, a: number, b: number, from = 0, to = 1, easing = EASE) =>
  interpolate(frame, [a, b], [from, to], { ...clamp, easing });

/** A snappy spring starting at `start`. */
export const pop = (frame: number, start: number, damping = 13) =>
  spring({ frame: frame - start, fps: 30, config: { damping, stiffness: 170, mass: 0.75 } });

export function useLocal() {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return { frame, dur: durationInFrames };
}

// --- Motion wrappers ---------------------------------------------------------

/** Rises in from below, un-blurring. */
export function Rise({
  at,
  children,
  y = 36,
  dur = 22,
  style,
}: {
  at: number;
  children: ReactNode;
  y?: number;
  dur?: number;
  style?: CSSProperties;
}) {
  const { frame } = useLocal();
  const p = io(frame, at, at + dur);
  return (
    <div
      style={{
        opacity: p,
        translate: `0 ${(1 - p) * y}px`,
        filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Springs in from a smaller scale. */
export function Pop({
  at,
  children,
  from = 0.6,
  style,
  damping,
}: {
  at: number;
  children: ReactNode;
  from?: number;
  style?: CSSProperties;
  damping?: number;
}) {
  const { frame } = useLocal();
  const s = pop(frame, at, damping);
  return (
    <div style={{ opacity: Math.min(1, s * 1.6), scale: String(from + (1 - from) * s), ...style }}>
      {children}
    </div>
  );
}

/** A headline revealed word by word. Words in `accent` are coloured. */
export function Words({
  text,
  at,
  stagger = 3,
  color,
  accentWords = [],
  accent = C.red,
  style,
}: {
  text: string;
  at: number;
  stagger?: number;
  color?: string;
  accentWords?: string[];
  accent?: string;
  style?: CSSProperties;
}) {
  const { frame } = useLocal();
  const words = text.split(" ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.24em", color, ...style }}>
      {words.map((w, i) => {
        const p = io(frame, at + i * stagger, at + i * stagger + 20);
        const clean = w.replace(/[^\p{L}\p{N}]/gu, "");
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              translate: `0 ${(1 - p) * 0.45}em`,
              filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined,
              color: accentWords.includes(clean) ? accent : undefined,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
}

/** A number counting up from `from` to `to`. */
export function Counter({
  to,
  at,
  dur = 32,
  from = 0,
  format = (n: number) => Math.round(n).toLocaleString("en-CA"),
}: {
  to: number;
  at: number;
  dur?: number;
  from?: number;
  format?: (n: number) => string;
}) {
  const { frame } = useLocal();
  return <>{format(io(frame, at, at + dur, from, to, Easing.out(Easing.cubic)))}</>;
}

/** Fades the whole scene out over its last frames, so cuts feel soft. */
export function SceneShell({ children, exit = 7 }: { children: ReactNode; exit?: number }) {
  const { frame, dur } = useLocal();
  const p = io(frame, dur - exit, dur, 0, 1, Easing.in(Easing.cubic));
  return (
    <AbsoluteFill
      style={{
        fontFamily,
        color: C.ink,
        opacity: 1 - p,
        scale: String(1 - p * 0.03),
        filter: p > 0 ? `blur(${p * 10}px)` : undefined,
      }}
    >
      {children}
    </AbsoluteFill>
  );
}

// --- Surfaces -----------------------------------------------------------------

/** Paper (or night) background with a dot grid and a soft accent glow. */
export function Backdrop({ dark = false, glow = C.red, glowAt = "75% 30%" }: { dark?: boolean; glow?: string; glowAt?: string }) {
  const { frame } = useLocal();
  const drift = Math.sin(frame / 50) * 3;
  return (
    <AbsoluteFill style={{ background: dark ? C.night : C.paper }}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${dark ? "rgba(255,255,255,0.07)" : "rgba(22,22,20,0.075)"} 1.4px, transparent 1.6px)`,
          backgroundSize: "34px 34px",
          backgroundPosition: `${drift}px ${frame * 0.25}px`,
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 85%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 620px at ${glowAt}, ${alpha(glow, dark ? 0.28 : 0.12)}, transparent 70%)`,
        }}
      />
    </AbsoluteFill>
  );
}

export function Card({ children, style, dark = false }: { children?: ReactNode; style?: CSSProperties; dark?: boolean }) {
  return (
    <div
      style={{
        background: dark ? C.nightCard : C.card,
        border: `1px solid ${dark ? C.nightBorder : C.border}`,
        borderRadius: 28,
        boxShadow: dark
          ? "0 40px 90px -30px rgba(0,0,0,0.6)"
          : "0 40px 90px -36px rgba(22,22,20,0.28), 0 2px 8px rgba(22,22,20,0.04)",
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function IconTile({ icon: Icon, accent, size = 56, solid = false }: { icon: LucideIcon; accent: string; size?: number; solid?: boolean }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: solid ? accent : alpha(accent, 0.12),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon size={size * 0.52} color={solid ? "#fff" : accent} strokeWidth={2} />
    </div>
  );
}

export function Chip({
  children,
  accent = C.ink,
  filled = false,
  size = 24,
  style,
}: {
  children: ReactNode;
  accent?: string;
  filled?: boolean;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.4,
        padding: `${size * 0.36}px ${size * 0.7}px`,
        borderRadius: 999,
        fontSize: size,
        fontWeight: 600,
        background: filled ? accent : alpha(accent, 0.1),
        color: filled ? "#fff" : accent,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** A horizontal bar filling to `value` (0–1). */
export function Bar({ value, at, accent, height = 12, dur = 30 }: { value: number; at: number; accent: string; height?: number; dur?: number }) {
  const { frame } = useLocal();
  return (
    <div style={{ height, borderRadius: height, background: alpha(accent, 0.12), overflow: "hidden", width: "100%", minWidth: 0 }}>
      <div style={{ height: "100%", width: `${io(frame, at, at + dur) * value * 100}%`, background: accent, borderRadius: height }} />
    </div>
  );
}

/** Areaview's pin-and-house mark, drawn stroke by stroke from `at`. */
export function BrandMark({ size = 120, at = 0, dark = false, draw = true }: { size?: number; at?: number; dark?: boolean; draw?: boolean }) {
  const { frame } = useLocal();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
      {AREAVIEW.markPaths.map(({ d, tone }, i) => {
        const p = draw ? io(frame, at + i * 5, at + i * 5 + 26) : 1;
        return (
          <path
            key={d}
            d={d}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - p}
            stroke={tone === "pin" ? C.red : dark ? "#fff" : C.ink}
            strokeWidth={AREAVIEW.markStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

// --- Sound -------------------------------------------------------------------

export type SfxName =
  | "whoosh"
  | "whip"
  | "mouse-click"
  | "switch"
  | "ding"
  | "shutter-modern"
  | "page-turn"
  | "snapchat-notification";

/** A sound effect at a frame of the current scene. */
export function Sfx({ at, name, volume = 0.4 }: { at: number; name: SfxName; volume?: number }) {
  return (
    <Sequence from={Math.max(0, Math.round(at))} layout="none" name={`sfx ${name}`}>
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
    </Sequence>
  );
}
