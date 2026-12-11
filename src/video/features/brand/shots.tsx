import { ArrowLeftRightIcon, ArrowUpIcon, CheckIcon, GlobeIcon, HouseIcon, LinkIcon, ListIcon, LockIcon, LockOpenIcon, type LucideIcon, MapPinIcon, MapPinnedIcon, MessageCircleIcon, PlusIcon, SearchIcon, Share2Icon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { REPORT } from "../../howto/app";
import { Cursor, Toast } from "../../howto/ui";
import { ReportPage, TabContent } from "../../howto/report";
import { ACCENT, alpha, BrandMark, C, fontFamily } from "../../launch/kit";
import { AGENT_TABS as LAUNCH_TABS } from "../../launch/tabs";
import { BuyerCalculators, CALC } from "../share/calc";
import { LeadsBody } from "../share/leads";
import { AgentHero, BuyerTabs, SHARE_DIALOG, SHARE_URL, ShareDialog, SharedReportHeader, ShareWindow } from "../share/parts";
import { BEAT } from "./timeline";
import { Cam, clamp01, Focus, GLIDE, INK, land, LINE, OUT, Pill, RED, ramp, RUSH, SUB, Typed, useStage, Void, WASH, Wheel } from "./ui";

// Each shot is its own Sequence, so frame 0 is the shot's first frame. Times
// are written in beats (15 frames) wherever they meet the music.
//
// Every shot lays itself out for the frame it's rendered into (useStage):
// 1920×1080, or 1080×1920 for phones. Type, chips and cards re-flow; the
// desktop app mock-ups stay 1920×1080 and the camera frames a column of them.

const b = (beats: number) => Math.round(beats * BEAT);
const PAST = -100;
const NEVER = 99_999;
const ADDRESS = "42 Willow Harbour Ln, Maple Cove, ON";
const tab = (id: (typeof LAUNCH_TABS)[number]["id"]) => LAUNCH_TABS.find((t) => t.id === id)!;
const accent = (id: string) => (ACCENT as Record<string, string>)[id] ?? RED;

function Tile({ icon: Icon, color, size = 44 }: { icon: LucideIcon; color: string; size?: number }) {
  return (
    <div style={{ width: size, height: size, background: alpha(color, 0.12), color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <Icon size={size * 0.52} strokeWidth={2} />
    </div>
  );
}

// --- 1 · "Introducing Areaview" -----------------------------------------------------------------

export function IntroShot() {
  const { CX, CY, portrait } = useStage();
  // On a phone the two words stack (same length, so the key clicks still match).
  const size = portrait ? 132 : 96;
  const lh = size * 1.2;
  return (
    <Void>
      <Cam
        keys={[
          { at: 0, x: CX, y: CY, s: 1 },
          { at: b(6.4), x: CX, y: CY, s: 1.07 },
          { at: b(8), x: CX + (portrait ? 520 : 540), y: CY, s: 1.14, ease: RUSH },
        ]}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: CY - (portrait ? lh : lh / 2), textAlign: "center", fontSize: size, fontWeight: 500, letterSpacing: "-0.045em", lineHeight: `${lh}px` }}>
          <Typed text={portrait ? "Introducing\nAreaview" : "Introducing Areaview"} at={14} per={2} caretUntil={b(7)} />
        </div>
      </Cam>
    </Void>
  );
}

// --- 2 · The address, typed into the composer ---------------------------------------------------

/** Where the composer sits in this frame, and its send button. */
function useComposer() {
  const { CX, CY, portrait } = useStage();
  const w = portrait ? 980 : 1180;
  const h = portrait ? 116 : 104;
  const PILL = { w, h, x: CX - w / 2, y: CY - h / 2, font: portrait ? 36 : 38 };
  const SEND = { x: PILL.x + PILL.w - 34 - 32, y: PILL.y + PILL.h / 2 };
  return { PILL, SEND };
}

/** The dashboard's composer: Single | Compare above, the address, the red send button. */
function Composer({ typedAt = PAST, per = 1.5, pressed = 0, modes = 1, caretUntil }: { typedAt?: number; per?: number; pressed?: number; modes?: number; caretUntil?: number }) {
  const { PILL } = useComposer();
  return (
    <>
      <div style={{ position: "absolute", left: PILL.x + 28, top: PILL.y - 70, display: "flex", gap: 28, fontSize: 24, fontWeight: 550, opacity: modes }}>
        <span style={{ color: INK, borderBottom: `3px solid ${RED}`, paddingBottom: 8 }}>Single</span>
        <span style={{ color: SUB }}>Compare</span>
      </div>
      <Pill style={{ position: "absolute", left: PILL.x, top: PILL.y, width: PILL.w, height: PILL.h, padding: "0 34px", gap: 22 }}>
        <PlusIcon size={34} color={SUB} strokeWidth={1.8} />
        <div style={{ flex: 1, fontSize: PILL.font, fontWeight: 450, letterSpacing: "-0.02em" }}>
          <Typed text={ADDRESS} at={typedAt} per={per} caretUntil={caretUntil} caretColor={RED} />
        </div>
        <div style={{ width: 64, height: 64, background: RED, display: "flex", alignItems: "center", justifyContent: "center", scale: String(1 - pressed * 0.12), boxShadow: `0 10px 24px -10px ${alpha(RED, 0.7)}` }}>
          <ArrowUpIcon size={32} color="#fff" strokeWidth={2.4} />
        </div>
      </Pill>
    </>
  );
}

export function AddressShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const { PILL, SEND } = useComposer();
  const typeAt = 16;
  const typed = typeAt + ADDRESS.length * 1.5;
  const wide = ramp(f, b(8), b(9.4));
  const sug = ramp(f, b(9), b(10));
  return (
    <Void>
      <Cam
        keys={[
          { at: 0, x: PILL.x + 120, y: CY, s: 2.7 },
          { at: typeAt, x: PILL.x + 120, y: CY, s: 2.7 },
          { at: typed, x: PILL.x + 700, y: CY, s: 2.7, ease: (t) => t },
          { at: b(6.5), x: SEND.x - 140, y: CY, s: 2.3 },
          { at: b(9.5), x: CX, y: CY + 40, s: portrait ? 1.02 : 1.04, ease: OUT },
          { at: b(16), x: CX, y: CY + 40, s: 1 },
        ]}
      >
        <Composer typedAt={typeAt} modes={wide} />
        {/* The address, found */}
        <div style={{ position: "absolute", left: PILL.x + 20, top: PILL.y + PILL.h + 18, width: PILL.w - 40, opacity: sug, translate: `0 ${(1 - sug) * -12}px` }}>
          <div style={{ background: C.card, border: `1px solid ${LINE}`, boxShadow: "0 24px 60px -30px rgba(22,22,20,0.25)", padding: 10 }}>
            <div style={{ background: WASH, padding: "16px 20px", display: "flex", alignItems: "center", gap: 16 }}>
              <MapPinIcon size={26} color={RED} />
              <div>
                <div style={{ fontSize: 26, fontWeight: 600 }}>42 Willow Harbour Ln</div>
                <div style={{ fontSize: 20, color: SUB }}>Maple Cove, ON, Canada</div>
              </div>
            </div>
          </div>
        </div>
        <Focus inAt={b(11)} dur={16} drift={0}>
          <div style={{ position: "absolute", left: 0, right: 0, top: CY + (portrait ? 300 : 280), textAlign: "center", fontSize: 44, fontWeight: 500, letterSpacing: "-0.03em", color: SUB }}>Type any Canadian address.</div>
        </Focus>
      </Cam>
    </Void>
  );
}

// --- 3 · Everything that comes with it, one per eighth note --------------------------------------

const SECTION_CHIPS = ["amenities", "schools", "commute", "safety", "neighbourhood", "upside", "marketing", "calculators"] as const;

export function SectionsShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const { SEND } = useComposer();
  const rise = ramp(f, 0, 24);
  const fade = 1 - ramp(f, 0, 10);
  const press = b(7);
  const pressed = f >= press - 2 && f <= press + 6 ? 1 - Math.abs(f - press - 1) / 5 : 0;
  const LIFT = portrait ? -440 : -230;
  const lift = LIFT * rise;
  // Phones: two columns of four under the composer; desktop: four by two.
  const grid = portrait ? { w: 980, cols: 2, top: CY - 220 } : { w: 1360, cols: 4, top: 450 };
  const look = portrait ? CY - 160 : CY + 20;
  return (
    <Void>
      <Cam
        keys={[
          { at: 0, x: CX, y: CY + 40, s: 1 },
          { at: 30, x: CX, y: look + 20, s: 1, ease: OUT },
          { at: b(6.6), x: CX, y: look, s: 1.04 },
          { at: b(8), x: SEND.x, y: SEND.y + LIFT, s: 3.6, ease: RUSH },
        ]}
      >
        <div style={{ position: "absolute", inset: 0, translate: `0 ${lift}px` }}>
          <Composer pressed={pressed} caretUntil={0} />
          <div style={{ position: "absolute", left: 0, right: 0, top: CY + (portrait ? 300 : 280), textAlign: "center", fontSize: 44, fontWeight: 500, letterSpacing: "-0.03em", color: SUB, opacity: fade }}>Type any Canadian address.</div>
        </div>
        <div style={{ position: "absolute", left: CX - grid.w / 2, top: grid.top, width: grid.w, display: "grid", gridTemplateColumns: `repeat(${grid.cols}, 1fr)`, gap: 22 }}>
          {SECTION_CHIPS.map((id, i) => {
            const at = b(2 + i * 0.5);
            const p = land(f, at);
            const t = tab(id);
            return (
              <Pill key={id} style={{ height: 92, padding: "0 26px 0 20px", gap: 16, fontSize: 30, fontWeight: 550, letterSpacing: "-0.02em", opacity: clamp01(p * 1.5), scale: String(0.8 + 0.2 * p), filter: p < 0.95 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined }}>
                <Tile icon={t.icon} color={accent(id)} />
                {t.label}
              </Pill>
            );
          })}
        </div>
      </Cam>
    </Void>
  );
}

// --- 4 · The drop: the analysis opens -----------------------------------------------------------

export function RevealShot() {
  const { portrait } = useStage();
  // Phones: the whole window arrives at full width, then a full-height column
  // of it dollies across.
  const keys = portrait
    ? [
        { at: 0, x: 960, y: 820, s: 0.42, rx: 34 },
        { at: 30, x: 960, y: 540, s: 0.55, rx: 0, ease: OUT },
        { at: b(4.4), x: 640, y: 520, s: 1.7 },
        { at: b(8), x: 1300, y: 520, s: 1.7 },
      ]
    : [
        { at: 0, x: 960, y: 820, s: 0.5, rx: 34 },
        { at: 30, x: 960, y: 570, s: 0.76, rx: 0, ease: OUT },
        { at: b(4.4), x: 600, y: 300, s: 1.4 },
        { at: b(8), x: 1330, y: 310, s: 1.4 },
      ];
  return (
    <Void>
      <Focus inAt={0} dur={10} depth={26}>
        <Cam keys={keys}>
          <ReportPage />
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 5 · Every section, its own page ---------------------------------------------------------------

const TAB_RUN: { id: (typeof LAUNCH_TABS)[number]["id"]; at: number }[] = [
  { id: "overview", at: 0 },
  { id: "amenities", at: b(2) },
  { id: "schools", at: b(4) },
  { id: "safety", at: b(6) },
  { id: "marketing", at: b(8) },
  { id: "playbook", at: b(12) },
];

export function TabsShot() {
  const { CX, CY, portrait } = useStage();
  // Phones: the card is narrower and its columns stack (.av-stack).
  const card = portrait ? { left: CX - 490, width: 980, mid: CY + 140, pad: "36px 36px", zoom: 1.42, max: 1240, wheel: 330 } : { left: 160, width: 1600, mid: 640, pad: "44px 48px", zoom: 1.32, max: 640, wheel: 190 };
  return (
    <Void>
      <Cam
        keys={[
          { at: 0, x: CX, y: CY + 20, s: 0.97 },
          { at: b(16), x: CX, y: CY + 40, s: 1.04 },
        ]}
      >
        <Wheel
          items={TAB_RUN.map(({ id }) => {
            const t = tab(id);
            return { label: t.label, color: accent(id), icon: <Tile icon={t.icon} color={accent(id)} size={64} /> };
          })}
          steps={TAB_RUN.map((r, i) => [r.at, i])}
          size={70}
          gap={90}
          y={card.wheel}
        />
        {TAB_RUN.map((r, i) => {
          const next = TAB_RUN[i + 1]?.at;
          return (
            <Focus key={r.id} inAt={i === 0 ? PAST : r.at - 2} outAt={next == null ? undefined : next - 6} dur={10} drift={i === 0 ? 0 : 60}>
              {/* `zoom` (not a transform) so the card hugs its content at the larger size. */}
              <div style={{ position: "absolute", left: card.left, top: card.mid, transform: "translateY(-50%)", width: card.width, maxHeight: card.max, boxSizing: "border-box", padding: card.pad, background: C.card, border: `1px solid ${LINE}`, boxShadow: "0 40px 100px -40px rgba(22,22,20,0.25)", overflow: "hidden" }}>
                <div className={portrait ? "av-stack" : undefined} style={{ zoom: card.zoom }}>
                  <TabContent tab={r.id} at={r.at + 2} />
                </div>
              </div>
            </Focus>
          );
        })}
      </Cam>
    </Void>
  );
}

// --- 6 · Analyze · Compare · Ask · Share ---------------------------------------------------------

const VERBS: { label: string; icon: LucideIcon }[] = [
  { label: "Analyze", icon: MapPinnedIcon },
  { label: "Compare", icon: ArrowLeftRightIcon },
  { label: "Ask", icon: MessageCircleIcon },
  { label: "Share", icon: Share2Icon },
];

export function VerbsShot() {
  const { CX, CY } = useStage();
  return (
    <Void>
      <Cam
        keys={[
          { at: 0, x: CX, y: CY, s: 1.08 },
          { at: b(6), x: CX, y: CY, s: 1.0, ease: OUT },
          { at: b(8), x: CX, y: CY, s: 2.8, ease: RUSH },
        ]}
      >
        <Wheel
          items={VERBS.map((v) => ({ label: v.label, icon: <v.icon size={104} strokeWidth={1.8} /> }))}
          steps={[
            [0, 0],
            [b(3), 1],
          ]}
          size={130}
          gap={110}
          weight={500}
        />
      </Cam>
    </Void>
  );
}

// --- 7 · Compare two homes --------------------------------------------------------------------------

const DUELS = [
  { label: "Amenities", a: 4.6, b: 3.8 },
  { label: "Commute", a: 4.1, b: 3.5 },
  { label: "Schools", a: 3.9, b: 4.4 },
  { label: "Safety", a: 4.2, b: 3.6 },
  { label: "Neighbourhood", a: 3.7, b: 4.0 },
  { label: "Upside", a: 4.3, b: 3.9 },
];
/** The site's compare B colour (--compare-b); A is the ink. */
const BLUE = "#155dfc";

function HomeCard({ photo, address, price, color, side, width = 560, photoH = 320, size = 30 }: { photo: string; address: string; price: string; color: string; side: string; width?: number; photoH?: number; size?: number }) {
  return (
    <div style={{ width, background: C.card, overflow: "hidden", boxShadow: "0 40px 100px -40px rgba(22,22,20,0.35)", border: `1px solid ${LINE}` }}>
      <div style={{ height: photoH, position: "relative" }}>
        <Img src={staticFile(photo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 18, top: 18, width: 46, height: 46, background: color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700 }}>{side}</div>
      </div>
      <div style={{ padding: "22px 26px" }}>
        <div style={{ fontSize: size, fontWeight: 650, letterSpacing: "-0.02em" }}>{address}</div>
        <div style={{ fontSize: size * 0.73, color: SUB, marginTop: 4 }}>Maple Cove, ON · {price}</div>
      </div>
    </div>
  );
}

/** The two homes' scores, row by row; each row lands on an eighth note from `at`. */
function Duel({ at, style }: { at: number; style?: CSSProperties }) {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, ...style }}>
      {DUELS.map((d, i) => {
        const p = ramp(f, at + b(i * 0.5), at + b(i * 0.5) + 16);
        const win = d.a >= d.b ? "a" : "b";
        return (
          <div key={d.label} style={{ display: "grid", gridTemplateColumns: "240px 1fr 64px", alignItems: "center", gap: 20, opacity: clamp01(p * 2), translate: `${(1 - p) * 30}px 0` }}>
            <div style={{ fontSize: 26, fontWeight: 550 }}>{d.label}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <div style={{ height: 12, background: WASH }}>
                <div style={{ height: "100%", width: `${(d.a / 5) * 100 * p}%`, background: INK }} />
              </div>
              <div style={{ height: 12, background: WASH }}>
                <div style={{ height: "100%", width: `${(d.b / 5) * 100 * p}%`, background: BLUE }} />
              </div>
            </div>
            <div style={{ fontSize: 24, lineHeight: "26px", fontVariantNumeric: "tabular-nums", textAlign: "right" }}>
              <div style={{ fontWeight: win === "a" ? 750 : 400, color: win === "a" ? INK : SUB }}>{d.a.toFixed(1)}</div>
              <div style={{ fontWeight: win === "b" ? 750 : 400, color: win === "b" ? BLUE : SUB }}>{d.b.toFixed(1)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CompareShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const inA = ramp(f, 0, 22);
  const inB = ramp(f, 4, 26);
  const up = ramp(f, b(3), b(4.4));
  const vs = land(f, 20);
  // Phones: smaller cards side by side; they rise less and the rows sit below.
  const L = portrait
    ? { card: 470, photo: 300, size: 26, gap: 20, top: CY - 205, rise: 300, shrink: 0.18, duel: { left: CX - 480, top: CY - 100, width: 762, zoom: 1.26 }, look: [CY, CY - 130] }
    : { card: 560, photo: 320, size: 30, gap: 20, top: 210, rise: 120, shrink: 0.42, duel: { left: CX - 520, top: 470, width: 1040, zoom: 1 }, look: [CY, CY + 20] };
  const top = L.top - up * L.rise;
  const k = 1 - up * L.shrink;
  return (
    <Void>
      <Focus inAt={0} dur={10} depth={22}>
        <Cam
          keys={[
            { at: 0, x: CX, y: L.look[0], s: 1.06 },
            { at: b(3), x: CX, y: L.look[0], s: 1.03 },
            { at: b(4.6), x: CX, y: L.look[1], s: 1.01, ease: OUT },
            { at: b(8), x: CX, y: L.look[1], s: 1.0 },
          ]}
        >
          <div style={{ position: "absolute", left: CX - L.gap - L.card - (portrait ? 0 : 40), top, translate: `${(1 - inA) * -500}px 0`, opacity: inA, filter: inA < 0.98 ? `blur(${((1 - inA) * 16).toFixed(1)}px)` : undefined, scale: String(k), transformOrigin: "100% 0" }}>
            <HomeCard photo="images/hero-home.jpg" address="42 Willow Harbour Ln" price="$1,349,000" color={INK} side="A" width={L.card} photoH={L.photo} size={L.size} />
          </div>
          <div style={{ position: "absolute", left: CX + L.gap + (portrait ? 0 : 40), top, translate: `${(1 - inB) * 500}px 0`, opacity: inB, filter: inB < 0.98 ? `blur(${((1 - inB) * 16).toFixed(1)}px)` : undefined, scale: String(k), transformOrigin: "0 0" }}>
            <HomeCard photo="images/report-cover-home.jpg" address="17 Juniper Hollow Cres" price="$1,289,000" color={BLUE} side="B" width={L.card} photoH={L.photo} size={L.size} />
          </div>
          <div style={{ position: "absolute", left: CX, top: top + (L.photo / 2) * k, translate: "-50% -50%", width: 76, height: 76, background: C.card, border: `1px solid ${LINE}`, boxShadow: "0 12px 30px -12px rgba(22,22,20,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, scale: String(vs * (1 - up * 0.3)) }}>vs</div>
          {/* Phones: the rows are zoomed up so they read at phone size. */}
          {f >= b(3.6) && (
            <div style={{ position: "absolute", left: L.duel.left, top: L.duel.top }}>
              <Duel at={b(3.8)} style={{ width: L.duel.width, zoom: L.duel.zoom }} />
            </div>
          )}
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 8 · Ask anything about the home -----------------------------------------------------------------

const QUESTION = "Is it a good street for kids?";
const ANSWER = "Yes. It's a quiet crescent. Willow Harbour Public School is a six-minute walk, and two parks are within 500 m.";

function Answer({ at, per = 1.5, style }: { at: number; per?: number; style?: CSSProperties }) {
  const f = useCurrentFrame();
  const words = ANSWER.split(" ");
  const n = Math.max(0, Math.floor((f - at) / per) + 1);
  return (
    <div style={{ fontSize: 40, lineHeight: 1.38, fontWeight: 450, letterSpacing: "-0.02em", ...style }}>
      {words.map((w, i) => (
        <span key={i} style={{ opacity: i < n ? 1 : 0, filter: i === n - 1 ? "blur(1.5px)" : undefined }}>
          {w}{" "}
        </span>
      ))}
    </div>
  );
}

function Trace({ icon: Icon, label, at }: { icon: LucideIcon; label: string; at: number }) {
  const f = useCurrentFrame();
  const p = land(f, at);
  return (
    <Pill style={{ height: 52, padding: "0 20px 0 14px", gap: 10, fontSize: 22, fontWeight: 500, color: SUB, opacity: clamp01(p * 1.5), scale: String(0.85 + 0.15 * p), boxShadow: "0 1px 2px rgba(0,0,0,0.04)" }}>
      <Icon size={22} color={INK} /> {label}
      <CheckIcon size={18} color="#16a34a" />
    </Pill>
  );
}

export function AskShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const L = portrait ? { w: 960, h: 96, font: 34, rise: 420, thread: CY - 300, answer: 44, s0: 1.08, look: CY - 120 } : { w: 900, h: 84, font: 32, rise: 260, thread: 400, answer: 40, s0: 1.5, look: CY - 20 };
  const typeAt = 8;
  const sent = b(3.4);
  const move = ramp(f, sent, sent + 18);
  const pressed = f >= sent - 2 && f <= sent + 6 ? 1 - Math.abs(f - sent - 1) / 5 : 0;
  return (
    <Void>
      <Focus inAt={0} dur={10} depth={22} outAt={b(7.4)}>
        <Cam
          keys={[
            { at: 0, x: CX, y: CY, s: L.s0 },
            { at: sent, x: CX, y: CY, s: L.s0 },
            { at: sent + 24, x: CX, y: L.look, s: 1.0, ease: OUT },
            { at: b(8), x: CX, y: L.look, s: 1.05 },
          ]}
        >
          {/* The question: typed into the composer, then sent up the thread */}
          <div style={{ position: "absolute", left: CX - L.w / 2, top: CY - L.h / 2 - move * L.rise, width: L.w }}>
            {move < 1 && (
              <Pill style={{ position: "absolute", inset: 0, height: L.h, padding: "0 14px 0 30px", gap: 16, opacity: 1 - move }}>
                <div style={{ flex: 1, fontSize: L.font, fontWeight: 450 }}>{f >= typeAt ? <Typed text={QUESTION} at={typeAt} per={1.3} caretUntil={sent} /> : <span style={{ color: SUB }}>Ask anything about this home</span>}</div>
                <div style={{ width: 56, height: 56, background: INK, display: "flex", alignItems: "center", justifyContent: "center", scale: String(1 - pressed * 0.12) }}>
                  <ArrowUpIcon size={28} color="#fff" />
                </div>
              </Pill>
            )}
            {move > 0 && (
              <div style={{ position: "absolute", right: 0, top: 0, padding: "18px 28px", background: WASH, border: `1px solid ${LINE}`, fontSize: L.font, fontWeight: 500, opacity: move }}>{QUESTION}</div>
            )}
          </div>
          {f >= sent + 6 && (
            <div style={{ position: "absolute", left: CX - L.w / 2, top: L.thread, width: L.w }}>
              <div style={{ display: "flex", gap: 12, zoom: portrait ? 1.35 : 1 }}>
                <Trace icon={MapPinIcon} label="Checked the map" at={sent + 8} />
                <Trace icon={SearchIcon} label="Searched the web" at={sent + 14} />
              </div>
              <Answer at={sent + 22} style={{ marginTop: 26, fontSize: L.answer }} />
            </div>
          )}
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 9 · Drop two: one link -----------------------------------------------------------------------

const PLACES: { icon: LucideIcon; label: string }[] = [
  { icon: GlobeIcon, label: "Your website" },
  { icon: ListIcon, label: "Your MLS listing" },
  { icon: HouseIcon, label: "realtor.ca" },
];

/**
 * Three bars. The cursor presses Create & copy link; the link appears,
 * already copied, with the app's toast; the cursor presses Copy and the
 * button turns to Copied. Then the link on its own, and where it goes.
 */
export function ShareShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const D = SHARE_DIALOG;
  const press = 28;
  const created = 40;
  const copyAt = 92;
  const cut = b(7.5);
  return (
    <Void>
      <Focus inAt={PAST} outAt={cut - 6} dur={10}>
        <Cam
          keys={[
            { at: 0, x: D.create.x - 60, y: D.create.y - 20, s: 2.3 },
            { at: created - 4, x: D.create.x - 60, y: D.create.y - 20, s: 2.3 },
            { at: 72, x: D.link.x + 20, y: D.link.y + 95, s: 2.0 },
            { at: cut, x: D.link.x + 20, y: D.link.y + 95, s: 2.06 },
          ]}
        >
          <ReportPage />
          <ShareDialog at={PAST} pressAt={press} createdAt={created} copyAt={copyAt} />
          {/* Toasts sit in the app window's corner (1920×1080), not the frame's;
              on phones, nudged in so the camera's narrow column holds them. */}
          <div style={{ position: "absolute", left: portrait ? -230 : 0, top: 0, width: 1920, height: 1080 }}>
            <Toast at={created + 2} out={copyAt - 8} title="Share link created" description="Copied to your clipboard." />
            <Toast at={copyAt + 2} title="Link copied" />
          </div>
          <Cursor
            stops={[
              { at: 0, x: D.create.x + 150, y: D.create.y + 130 },
              { at: press - 2, x: D.create.x + 70, y: D.create.y + 10, dur: 24 },
              { at: copyAt - 2, x: D.copy.x + 34, y: D.copy.y + 14, dur: 30 },
            ]}
            clicks={[press, copyAt]}
            volume={0.2}
          />
        </Cam>
      </Focus>
      <Focus inAt={cut - 4} dur={14}>
        <Cam
          keys={[
            { at: cut - 4, x: CX, y: CY, s: 1.1 },
            { at: b(12), x: CX, y: CY, s: 1.0, ease: OUT },
          ]}
        >
          <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? CY - 300 : 380, display: "flex", justifyContent: "center" }}>
            <Pill style={{ height: 116, padding: "0 46px 0 26px", gap: 22, fontSize: portrait ? 42 : 52, fontWeight: 550, letterSpacing: "-0.03em" }}>
              <div style={{ width: 70, height: 70, background: alpha(RED, 0.1), display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LinkIcon size={36} color={RED} />
              </div>
              {SHARE_URL}
            </Pill>
          </div>
          {/* Phones: the three places stack. */}
          <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? CY - 110 : 560, display: "flex", flexDirection: portrait ? "column" : "row", alignItems: "center", justifyContent: "center", gap: 18 }}>
            {PLACES.map((p, i) => {
              const k = land(f, b(8.5 + i));
              return (
                <Pill key={p.label} style={{ height: portrait ? 92 : 82, padding: "0 30px 0 18px", gap: 14, fontSize: portrait ? 36 : 32, fontWeight: 550, opacity: clamp01(k * 1.5), scale: String(0.8 + 0.2 * k), filter: k < 0.95 ? `blur(${((1 - k) * 8).toFixed(1)}px)` : undefined }}>
                  <Tile icon={p.icon} color={INK} size={50} />
                  {p.label}
                </Pill>
              );
            })}
          </div>
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 10 · The buyer confirms with a code; every section unlocks ---------------------------------------

const CODE = "482916";
const LOCKED = ["amenities", "neighbourhood", "schools", "commute", "safety", "upside"] as const;

export function UnlockShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const done = b(4);
  const ok = ramp(f, done, done + 10);
  const BOX = portrait ? 136 : 128;
  const GAP = portrait ? 18 : 20;
  const left = CX - (BOX * 6 + GAP * 5) / 2;
  // Phones: everything shifts to the middle third and the chips wrap.
  const L = portrait ? { title: CY - 330, boxes: CY - 170, chips: CY + 60, look: [CY - 100, CY - 60], s0: 1.12, head: 44 } : { title: 250, boxes: 400, chips: 640, look: [500, 560], s0: 1.2, head: 48 };
  return (
    <Void>
      <Focus inAt={0} dur={8} depth={20}>
        <Cam
          keys={[
            { at: 0, x: CX, y: L.look[0], s: L.s0 },
            { at: done, x: CX, y: L.look[0], s: L.s0 - 0.08 },
            { at: b(6), x: CX, y: L.look[1], s: 1.0, ease: OUT },
            { at: b(8), x: CX, y: L.look[1], s: 0.98 },
          ]}
        >
          <div style={{ position: "absolute", left: 0, right: 0, top: L.title, textAlign: "center" }}>
            <div style={{ position: "relative", height: 60 }}>
              <div style={{ position: "absolute", left: 0, right: 0, fontSize: L.head, fontWeight: 650, letterSpacing: "-0.03em", opacity: 1 - ok }}>Check your phone</div>
              <div style={{ position: "absolute", left: 0, right: 0, fontSize: L.head, fontWeight: 650, letterSpacing: "-0.03em", opacity: ok, color: "#15803d" }}>You&apos;re in. The full analysis is open.</div>
            </div>
            <div style={{ marginTop: 10, fontSize: 26, color: SUB, opacity: 1 - ok }}>Enter the 6-digit code sent to •••-•••-0199</div>
          </div>
          {CODE.split("").map((d, i) => {
            const at = 8 + Math.round(i * BEAT * 0.5);
            const p = land(f, at, 9);
            const filled = f >= at;
            return (
              <div key={i} style={{ position: "absolute", left: left + i * (BOX + GAP), top: L.boxes, width: BOX, height: 156, background: C.card, border: `2px solid ${ok > 0.5 ? "#16a34a" : filled ? INK : LINE}`, boxShadow: "0 20px 50px -30px rgba(22,22,20,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                <span style={{ scale: String(p), display: "inline-block" }}>{filled ? d : ""}</span>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: CX - (portrait ? 490 : 960), width: portrait ? 980 : 1920, top: L.chips, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
            {LOCKED.map((id, i) => {
              const show = land(f, done + 4 + i * 2);
              const open = f >= b(5) + Math.round(i * BEAT * 0.25);
              const t = tab(id);
              const c = accent(id);
              return (
                <Pill key={id} style={{ height: 70, padding: "0 20px 0 12px", gap: 12, fontSize: 24, fontWeight: 550, opacity: clamp01(show * 1.5), scale: String(0.85 + 0.15 * show), background: open ? alpha(c, 0.1) : C.card, borderColor: open ? alpha(c, 0.4) : LINE }}>
                  <Tile icon={t.icon} color={c} size={44} />
                  {t.label}
                  {open ? <LockOpenIcon size={20} color={c} /> : <LockIcon size={20} color={SUB} />}
                </Pill>
              );
            })}
          </div>
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 11 · A verified lead, in your inbox and your Leads tab ---------------------------------------------

function LeadNote({ style }: { style?: CSSProperties }) {
  return (
    <div style={{ width: 760, padding: "22px 26px", background: alpha("#ffffff", 0.96), border: `1px solid ${LINE}`, boxShadow: "0 30px 80px -30px rgba(22,22,20,0.35)", display: "flex", gap: 18, alignItems: "center", fontFamily, ...style }}>
      <div style={{ width: 64, height: 64, background: C.card, border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <BrandMark size={44} draw={false} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18, color: SUB }}>
          <span>Areaview</span>
          <span>now</span>
        </div>
        <div style={{ fontSize: 24, fontWeight: 650, marginTop: 2 }}>New lead for 42 Willow Harbour Ln: Priya Shah</div>
        <div style={{ fontSize: 20, color: SUB, marginTop: 2 }}>Asked for your analysis and verified by text.</div>
      </div>
    </div>
  );
}

export function LeadsShot() {
  const f = useCurrentFrame();
  const { portrait } = useStage();
  const drop = ramp(f, 2, 22);
  // Phones: the note fills the width, then a column of the Leads table.
  const keys = portrait
    ? [
        { at: 0, x: 960, y: 210, s: 1.32 },
        { at: b(2.6), x: 960, y: 210, s: 1.28 },
        { at: b(4.6), x: 820, y: 560, s: 1.25 },
        { at: b(8), x: 820, y: 580, s: 1.5 },
      ]
    : [
        { at: 0, x: 960, y: 200, s: 1.7 },
        { at: b(2.6), x: 960, y: 200, s: 1.62 },
        { at: b(4.6), x: 960, y: 560, s: 1.0 },
        { at: b(8), x: 760, y: 600, s: 1.32 },
      ];
  return (
    <Void>
      <Focus inAt={0} dur={8} depth={20}>
        <Cam keys={keys}>
          <ReportPage steps={[[0, "leads"]]} scroll={300} body={<LeadsBody arriveAt={b(3)} menuAt={NEVER} hover={0} pickAt={NEVER} />} />
          <div style={{ position: "absolute", left: 960 - 380, top: 140 + (1 - drop) * -220, opacity: drop }}>
            <LeadNote />
          </div>
        </Cam>
      </Focus>
    </Void>
  );
}

// --- 12 · The montage: one cut a beat ---------------------------------------------------------------------

type Cut = { label: string; x: number; y: number; s: number; node: ReactNode };

/** The montage's cuts, for this frame (the type-only cuts re-flow on phones). */
function cutsFor({ CX, CY, portrait }: ReturnType<typeof useStage>): Cut[] {
  if (!portrait) return CUTS;
  return CUTS.map((c) => {
    if (c.label === "Compare")
      return {
        ...c,
        x: CX,
        y: CY,
        s: 1.05,
        node: (
          <div style={{ position: "absolute", left: CX - 480, top: CY - 220 }}>
            <Duel at={PAST} style={{ width: 762, zoom: 1.26 }} />
          </div>
        ),
      };
    if (c.label === "Ask") return { ...c, x: CX, y: CY, s: 1.05, node: <Answer at={PAST} style={{ position: "absolute", left: CX - 480, top: CY - 200, width: 960, fontSize: 46 }} /> };
    if (c.label === "Leads") return { ...c, x: 820, y: 580, s: 1.5 };
    if (c.label === "Schools") return { ...c, x: 600, y: 760, s: 1.5 };
    return { ...c, s: c.s * 1.1 };
  });
}

const CUTS: Cut[] = [
  {
    label: "Calculators",
    x: CALC.result.x - 40,
    y: CALC.result.y + 10,
    s: 1.9,
    node: (
      <ShareWindow>
        <AgentHero />
        <SharedReportHeader />
        <BuyerTabs active="calculators" />
        <BuyerCalculators typeAt={PAST} />
      </ShareWindow>
    ),
  },
  { label: "Branded PDF", x: REPORT.pdf.x - 60, y: REPORT.pdf.y, s: 3, node: <ReportPage pdfPressed={0.6} /> },
  { label: "MLS copy", x: 700, y: 760, s: 1.55, node: <ReportPage steps={[[PAST, "marketing"]]} /> },
  { label: "Showing prep", x: 700, y: 760, s: 1.55, node: <ReportPage steps={[[PAST, "playbook"]]} /> },
  { label: "Schools", x: 760, y: 700, s: 1.9, node: <ReportPage steps={[[PAST, "schools"]]} /> },
  { label: "Compare", x: 960, y: 560, s: 1.25, node: <Duel at={PAST} style={{ position: "absolute", left: 960 - 520, top: 300, width: 1040 }} /> },
  { label: "Ask", x: 960, y: 500, s: 1.3, node: <Answer at={PAST} style={{ position: "absolute", left: 960 - 450, top: 380, width: 900 }} /> },
  { label: "Leads", x: 760, y: 600, s: 1.45, node: <ReportPage steps={[[0, "leads"]]} scroll={300} body={<LeadsBody arriveAt={PAST} menuAt={NEVER} hover={0} pickAt={NEVER} />} /> },
];

export function MontageShot() {
  const cuts = cutsFor(useStage());
  return (
    <Void>
      {cuts.map((c, i) => (
        <Sequence key={c.label} from={b(i)} durationInFrames={b(1)} layout="none">
          <MontageCut cut={c} />
        </Sequence>
      ))}
    </Void>
  );
}

function MontageCut({ cut }: { cut: Cut }) {
  const f = useCurrentFrame();
  const { portrait } = useStage();
  const flash = 1 - ramp(f, 0, 5);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, filter: flash > 0.05 ? `blur(${(flash * 8).toFixed(1)}px)` : undefined }}>
        <Cam
          keys={[
            { at: 0, x: cut.x, y: cut.y, s: cut.s * 0.93 },
            { at: b(1), x: cut.x, y: cut.y, s: cut.s, ease: OUT },
          ]}
          blur={0}
        >
          {cut.node}
        </Cam>
      </div>
      {/* Phones: above the app's own captions and buttons. */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? 300 : 70, display: "flex", justifyContent: "center" }}>
        <Pill style={{ height: portrait ? 84 : 70, padding: "0 32px", fontSize: portrait ? 38 : 30, fontWeight: 600, letterSpacing: "-0.02em", background: INK, color: "#fff", border: "none" }}>{cut.label}</Pill>
      </div>
    </>
  );
}

// --- 13 · Silence: the question -------------------------------------------------------------------------

export function StopShot() {
  const { CY } = useStage();
  return (
    <Void>
      <div style={{ position: "absolute", left: 0, right: 0, top: CY - 120, textAlign: "center", fontSize: 104, fontWeight: 600, letterSpacing: "-0.05em", lineHeight: "120px" }}>
        <div>
          <Typed text="Is this property" at={2} per={1.1} caretUntil={22} />
        </div>
        <div style={{ color: RED }}>
          <Typed text="worth your time?" at={22} per={1.1} caretColor={RED} />
        </div>
      </div>
    </Void>
  );
}

// --- 14 · The logo ------------------------------------------------------------------------------------------

export function LogoShot() {
  const f = useCurrentFrame();
  const { CX, CY, portrait } = useStage();
  const open = ramp(f, 10, 34, GLIDE);
  const k = portrait ? 0.86 : 1;
  const word = 720 * k;
  const mark = 150 * k;
  const gap = 34 * k;
  const total = mark + gap + word;
  const fadeOut = 1 - ramp(f, b(12) - 24, b(12) - 2, GLIDE);
  const tag = ramp(f, b(3.5), b(4.6));
  const url = land(f, b(5));
  return (
    <Void>
      <div style={{ position: "absolute", inset: 0, opacity: fadeOut }}>
        <div style={{ position: "absolute", top: CY - 140, left: CX - mark / 2 - open * (total / 2 - mark / 2), width: total, height: mark, display: "flex", alignItems: "center", gap }}>
          <div style={{ scale: String(0.8 + 0.2 * ramp(f, 0, 16)) }}>
            <BrandMark size={mark} at={0} />
          </div>
          <div style={{ width: word * open, overflow: "hidden" }}>
            <div style={{ width: word, fontSize: 150 * k, fontWeight: 700, letterSpacing: "-0.055em", lineHeight: 1, translate: `${(1 - open) * -80}px 0`, filter: open < 0.98 ? `blur(${((1 - open) * 10).toFixed(1)}px)` : undefined }}>Areaview</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: CY + 60, textAlign: "center", fontSize: 36, fontWeight: 500, letterSpacing: "-0.02em", color: SUB, opacity: tag, filter: tag < 0.98 ? `blur(${((1 - tag) * 10).toFixed(1)}px)` : undefined }}>
          Neighbourhood analysis for Canadian realtors
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: CY + 150, display: "flex", justifyContent: "center", opacity: clamp01(url * 1.5) }}>
          <Pill style={{ height: 72, padding: "0 34px", fontSize: 32, fontWeight: 600, scale: String(0.85 + 0.15 * url) }}>areaview.co</Pill>
        </div>
      </div>
    </Void>
  );
}
