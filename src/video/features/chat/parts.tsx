import { ArrowUpIcon, CheckIcon, CopyIcon, FileTextIcon, GlobeIcon, LinkIcon, Loader2Icon, MapPinIcon, PenLineIcon, RouteIcon, SparklesIcon, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ADDRESS } from "../../howto/app";
import { alpha, io, pop, T, Typed, useLocal } from "../../howto/ui";
import { fontFamily } from "../../launch/kit";

// The Chat film's pieces: the property chat (thread, tool traces, sources,
// Copy, composer) as in src/components/globals/chat/property-chat.tsx, and
// a plain phone for the client's texts.

export const CLIENT = "Jordan";

// --- Streaming text ---------------------------------------------------------------

/**
 * Words fading in from `at`, `per` frames apart. `**bold**` spans are bold;
 * a line break starts a new line (and "• " lines indent like a list).
 */
export function Rich({ text, at, per = 1.2, style }: { text: string; at: number; per?: number; style?: CSSProperties }) {
  const { frame } = useLocal();
  let n = 0;
  return (
    <div style={style}>
      {text.split("\n").map((line, li) => (
        <div key={li} style={{ paddingLeft: line.startsWith("• ") ? 4 : 0, minHeight: "1em" }}>
          {line.split(/(\*\*[^*]+\*\*)/).map((chunk, ci) => {
            const bold = chunk.startsWith("**");
            const words = (bold ? chunk.slice(2, -2) : chunk).split(" ").filter(Boolean);
            return words.map((w, wi) => {
              const o = io(frame, at + n * per, at + n++ * per + 6);
              return (
                <span key={`${ci}-${wi}`} style={{ fontWeight: bold ? 700 : undefined, opacity: o, filter: o < 1 ? `blur(${(1 - o) * 4}px)` : undefined }}>
                  {w}{" "}
                </span>
              );
            });
          })}
        </div>
      ))}
    </div>
  );
}

/** Frames `Rich` takes to finish streaming `text`. */
export const streamFrames = (text: string, per: number) => text.replace(/\*\*/g, "").split(/\s+/).filter(Boolean).length * per + 6;

// --- Chat thread -------------------------------------------------------------------

export type Trace = { icon: LucideIcon; running: string; done: string; doneAt: number };
export type Turn = {
  /** Frame the question is sent. */
  at: number;
  question: string;
  traces?: Trace[];
  answer: string;
  answerAt: number;
  per?: number;
  source?: { label: string; at: number };
  /** Frame Copy is pressed. */
  copiedAt?: number;
  /** Highlight (0–1) on the trace and the source: where the answer came from. */
  glow?: number;
  /** Reserved height of the answer text, px. */
  answerH: number;
};

const Q_H = 58;
const GAP = 30;
const TRACE_H = 34;

/** Height a turn takes in the thread. */
export function turnHeight(t: Turn) {
  const traces = t.traces?.length ? t.traces.length * TRACE_H + 14 : 0;
  return Q_H + 22 + traces + t.answerH + (t.source ? 46 : 0) + 46 + GAP;
}

function TraceLine({ trace, start, glow = 0 }: { trace: Trace; start: number; glow?: number }) {
  const { frame } = useLocal();
  const running = frame < trace.doneAt;
  const Icon = trace.icon;
  return (
    <div style={{ height: TRACE_H, display: "flex", alignItems: "center", gap: 10, fontSize: 17, color: running ? T.faint : T.sub, opacity: io(frame, start, start + 6), position: "relative" }}>
      {glow > 0 && <div style={{ position: "absolute", inset: "-2px -12px", border: `2px solid ${alpha(T.red, glow)}`, background: alpha(T.red, 0.06 * glow) }} />}
      {running ? <Loader2Icon size={17} style={{ rotate: `${frame * 14}deg` }} /> : <Icon size={17} />}
      <span style={{ position: "relative" }}>{running ? trace.running : trace.done}</span>
    </div>
  );
}

function TurnView({ t }: { t: Turn }) {
  const { frame } = useLocal();
  const sent = io(frame, t.at, t.at + 8);
  const done = t.answerAt + streamFrames(t.answer, t.per ?? 1.2);
  const copied = t.copiedAt != null && frame >= t.copiedAt;
  const traceStart = t.at + 6;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ alignSelf: "flex-end", height: Q_H, display: "flex", alignItems: "center", padding: "0 20px", background: "#e4e4e7", fontSize: 20, opacity: sent, translate: `0 ${(1 - sent) * 16}px` }}>{t.question}</div>
      <div style={{ height: 22 }} />
      {t.traces?.length ? (
        <div style={{ marginBottom: 14 }}>
          {t.traces.map((tr, i) => (
            <TraceLine key={i} trace={tr} start={traceStart + i * 4} glow={t.glow} />
          ))}
        </div>
      ) : null}
      {/* Typing dots until the first words arrive. */}
      <div style={{ height: t.answerH, fontSize: 21, lineHeight: "35px", position: "relative" }}>
        {frame >= traceStart && frame < t.answerAt && !t.traces?.length && <Dots />}
        <Rich text={t.answer} at={t.answerAt} per={t.per} />
      </div>
      {t.source && (
        <div style={{ height: 46, display: "flex", alignItems: "center" }}>
          <SourceChip label={t.source.label} at={t.source.at} glow={t.glow} />
        </div>
      )}
      <div style={{ height: 46, display: "flex", alignItems: "center", opacity: io(frame, done, done + 8) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, height: 32, padding: "0 10px", marginLeft: -10, fontSize: 15, fontWeight: 500, color: copied ? T.ink : T.sub, background: copied ? T.muted : undefined }}>
          {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />} {copied ? "Copied" : "Copy"}
        </div>
      </div>
      <div style={{ height: GAP }} />
    </div>
  );
}

function Dots() {
  const { frame } = useLocal();
  return (
    <div style={{ display: "flex", gap: 6, paddingTop: 12 }}>
      {[0, 1, 2].map((i) => (
        <div data-round key={i} style={{ width: 8, height: 8, borderRadius: 99, background: T.faint, opacity: 0.4 + 0.6 * Math.max(0, Math.sin((frame - i * 4) / 4)) }} />
      ))}
    </div>
  );
}

function SourceChip({ label, at, glow = 0 }: { label: string; at: number; glow?: number }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 13);
  if (frame < at) return null;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 10px", border: `1px solid ${glow > 0 ? alpha(T.red, glow) : T.border}`, outline: glow > 0 ? `2px solid ${alpha(T.red, glow)}` : undefined, background: T.card, fontSize: 14, color: T.sub, scale: String(0.8 + 0.2 * s), opacity: Math.min(1, s * 1.4) }}>
      <LinkIcon size={13} /> {label}
    </div>
  );
}

// --- Chat view --------------------------------------------------------------------

/** Where the chat column and composer sit on the stage. */
export const CHAT = { x: 460, w: 1000, composerY: 900, composerH: 64, threadTop: 24, threadH: 630 };
export const SEND = { x: CHAT.x + CHAT.w - 32, y: CHAT.composerY + CHAT.composerH / 2 };

const SUGGESTIONS: [LucideIcon, string][] = [
  [FileTextIcon, "What are the 3 strongest selling points for this home?"],
  [GlobeIcon, "Is there a Costco or big-box store nearby?"],
  [PenLineIcon, "Write an Instagram caption for an open house this Saturday."],
];

/**
 * The chat view inside the app window: the empty state until the first
 * turn, the thread (scrolled by `scroll` px), and the composer, typing
 * `draft` from `draftAt` until it's sent at `sendAt`.
 */
export function ChatView({ turns, scroll = 0, draft, draftAt = 0, sendAt, per = 1, empty = 0 }: { turns: Turn[]; scroll?: number; draft?: string; draftAt?: number; sendAt?: number; per?: number; empty?: number }) {
  const { frame } = useLocal();
  const typing = draft && frame >= draftAt - 8 && (sendAt == null || frame < sendAt);
  const pressed = sendAt != null && frame >= sendAt - 2 && frame <= sendAt + 6 ? 1 - Math.abs(frame - sendAt - 1) / 5 : 0;
  const left = CHAT.x - 160;
  return (
    <div style={{ position: "absolute", inset: 0, background: T.bg }}>
      {empty > 0 && (
        <div style={{ position: "absolute", left, width: CHAT.w, top: 150, textAlign: "center", opacity: empty }}>
          <SparklesIcon size={34} color={T.red} />
          <div style={{ marginTop: 14, fontSize: 36, fontWeight: 650, letterSpacing: "-0.03em" }}>Ask anything about {ADDRESS}</div>
          <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            {SUGGESTIONS.map(([Icon, q]) => (
              <div key={q} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", background: T.card, border: `1px solid ${T.border}`, fontSize: 18 }}>
                <Icon size={17} color={T.sub} /> {q}
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left, width: CHAT.w, top: CHAT.threadTop, height: CHAT.threadH, overflow: "hidden", maskImage: "linear-gradient(to bottom, transparent, black 24px)" }}>
        <div style={{ translate: `0 ${24 - scroll}px` }}>
          {turns.filter((t) => frame >= t.at).map((t) => (
            <TurnView key={t.question} t={t} />
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", left, width: CHAT.w, top: CHAT.composerY - 234 }}>
        <div style={{ height: CHAT.composerH, background: T.card, border: `1px solid ${typing ? alpha(T.red, 0.5) : T.border}`, display: "flex", alignItems: "center", padding: "0 10px 0 20px", fontSize: 20, boxShadow: "0 20px 40px -24px rgba(22,22,20,0.25)" }}>
          <div style={{ flex: 1, color: typing ? T.ink : T.faint, whiteSpace: "nowrap", overflow: "hidden" }}>
            {typing ? <Typed text={draft} at={draftAt} per={per} /> : `Ask anything about ${ADDRESS.split(" ").slice(1).join(" ")}…`}
          </div>
          <div style={{ width: 44, height: 44, background: typing ? T.red : alpha(T.ink, 0.12), display: "flex", alignItems: "center", justifyContent: "center", scale: String(1 - pressed * 0.1) }}>
            <ArrowUpIcon size={20} color="#fff" strokeWidth={2.4} />
          </div>
        </div>
        <div style={{ marginTop: 10, textAlign: "center", fontSize: 14, color: T.faint }}>Uses the analysis, Google Maps and the web · check before sharing</div>
      </div>
    </div>
  );
}

// --- The client's phone -----------------------------------------------------------------

export type Text = { from: "client" | "me"; text: string; at: number; lines: number };

/** A plain phone showing the client's thread, newest at the bottom. */
export function Phone({ texts, delivered, style, width = 440 }: { texts: Text[]; delivered?: number; style?: CSSProperties; width?: number }) {
  const { frame } = useLocal();
  const h = (t: Text) => t.lines * 27 + 22 + 10;
  // Each new text grows in from the bottom, pushing the others up.
  const grow = (t: Text) => h(t) * io(frame, t.at, t.at + 7);
  const shown = texts.filter((t) => frame >= t.at);
  const deliveredH = delivered != null ? 26 * io(frame, delivered, delivered + 6) : 0;
  return (
    <div data-round style={{ width, height: width * 2, background: "#111", borderRadius: 64, padding: 14, boxShadow: "0 60px 120px -30px rgba(0,0,0,0.7), inset 0 0 0 2px #2b2b2b", fontFamily, ...style }}>
      <div data-round style={{ width: "100%", height: "100%", background: "#fff", borderRadius: 52, overflow: "hidden", position: "relative" }}>
        <div style={{ height: 50, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 36px", fontSize: 17, fontWeight: 650, color: T.ink }}>
          <span>9:04</span>
          <div data-round style={{ width: 110, height: 30, borderRadius: 99, background: "#111" }} />
          <span style={{ letterSpacing: 2 }}>•••</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, paddingBottom: 12, borderBottom: "1px solid #eee" }}>
          <div data-round style={{ width: 52, height: 52, borderRadius: 99, background: "linear-gradient(135deg,#a5b4fc,#6366f1)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 650 }}>J</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: T.ink }}>{CLIENT} · Buyer</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 130, bottom: 74, overflow: "hidden" }}>
          {shown.map((t, i) => {
            const below = shown.slice(i + 1).reduce((s, x) => s + grow(x), 0) + deliveredH;
            const p = io(frame, t.at, t.at + 7);
            const me = t.from === "me";
            return (
              <div data-round key={i} style={{ position: "absolute", bottom: 10 + below, [me ? "right" : "left"]: 18, maxWidth: width * 0.72, padding: "11px 16px", borderRadius: 22, background: me ? "#155dfc" : "#e9e9eb", color: me ? "#fff" : T.ink, fontSize: 19, lineHeight: "27px", whiteSpace: "pre-wrap", opacity: p, scale: String(0.85 + 0.15 * p), transformOrigin: me ? "right bottom" : "left bottom" }}>
                {t.text}
              </div>
            );
          })}
          {delivered != null && frame >= delivered && <div style={{ position: "absolute", right: 24, bottom: 6, fontSize: 13, color: T.faint, opacity: io(frame, delivered, delivered + 6) }}>Delivered</div>}
        </div>
        <div data-round style={{ position: "absolute", left: 16, right: 16, bottom: 22, height: 44, borderRadius: 99, border: "1px solid #ddd", display: "flex", alignItems: "center", padding: "0 18px", fontSize: 16, color: T.faint }}>Text message</div>
      </div>
    </div>
  );
}

/** The client's late-night texts (the hook), and the agent's reply. */
export const CLIENT_TEXTS: Omit<Text, "at">[] = [
  { from: "client", text: "Hi! We loved 42 Willow Harbour", lines: 2 },
  { from: "client", text: "How long's the drive to my office downtown?", lines: 2 },
  { from: "client", text: "Is there a Costco close by?", lines: 1 },
  { from: "client", text: "What are property taxes like there?", lines: 2 },
  { from: "client", text: "Are the schools any good?", lines: 1 },
  { from: "client", text: "Sorry, last one", lines: 1 },
  { from: "client", text: "Ok, one more", lines: 1 },
];

export const REPLY =
  "Hi Jordan! Quick answers on 42 Willow Harbour Ln:\n• Drive downtown at 8 a.m.: about 34 min\n• Costco: 9 min by car\n• Property taxes: roughly $7,100 a year\nWant to see it again on Saturday?";

export const ROUTE_ICON = RouteIcon;
export const MAPS_ICON = MapPinIcon;
export const WEB_ICON = GlobeIcon;

export function Center({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", ...style }}>{children}</div>;
}
