import { GitCompareArrowsIcon, GraduationCapIcon, HeartIcon, HomeIcon, RulerIcon, ShieldCheckIcon, ShoppingBasketIcon, SparklesIcon, TrainFrontIcon, TrendingUpIcon, UsersIcon, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { AbsoluteFill, Easing, Img, staticFile } from "remotion";
import { AppWindow, In, Sidebar, TOP, WIN } from "../../howto/app";
import { alpha, Camera, Cursor, io, pop, pressAt, Sfx, T, useLocal } from "../../howto/ui";
import { ACCENT, Backdrop, BrandMark, C, Counter, fontFamily, SceneShell, Words } from "../../launch/kit";
import { AIM, ANALYSES, BLUE, CARD, CompareSearch, Crown, CrownedChip, Promise, SIDE_COLOR, SideChip, type Side } from "./parts";
import { wordFrame } from "./timeline";

const A_ADDR = "42 Willow Harbour Ln";
const B_ADDR = "17 Juniper Hollow Cres";

/** Words that land on given frames (the narration's), each rising in. */
function Beat({ words, style }: { words: { w: string; at: number; color?: string; pop?: boolean }[]; style?: CSSProperties }) {
  const { frame } = useLocal();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.24em", ...style }}>
      {words.map(({ w, at, color, pop: big }, i) => {
        const p = io(frame, at - 2, at + 10);
        const s = big ? pop(frame, at - 2, 9) : 1;
        return (
          <span key={i} style={{ display: "inline-block", opacity: p, translate: `0 ${(1 - p) * 0.4}em`, filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined, color, scale: big ? String(0.5 + 0.5 * s) : undefined }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

// --- 1 · Hook: two homes, one buyer -------------------------------------------------------

const HOMES = {
  a: { addr: A_ADDR, price: "$1,349,000", specs: "4 bd · 3 ba · 2,180 sq ft", img: { objectPosition: "30% 50%" } as CSSProperties },
  b: { addr: B_ADDR, price: "$1,289,000", specs: "4 bd · 2 ba · 1,960 sq ft", img: { objectPosition: "75% 40%", transform: "scaleX(-1)", filter: "hue-rotate(-18deg) saturate(1.15) brightness(1.04)" } as CSSProperties },
};

function HomeCard({ side, glow, heartAt }: { side: Side; glow: number; heartAt: number }) {
  const { frame } = useLocal();
  const h = HOMES[side];
  const heart = pop(frame, heartAt, 9);
  return (
    <div style={{ width: 500, background: T.card, color: T.ink, boxShadow: `0 50px 100px -30px rgba(0,0,0,0.7), 0 0 0 ${4 * glow}px ${alpha(side === "a" ? "#ffffff" : BLUE, 0.9 * glow)}`, position: "relative" }}>
      <div style={{ height: 330, overflow: "hidden", position: "relative" }}>
        <Img src={staticFile("images/report-cover-home.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", ...h.img }} />
        <SideChip side={side} size={44} style={{ position: "absolute", left: 18, top: 18, fontSize: 22 }} />
        {frame >= heartAt && (
          <div data-round style={{ position: "absolute", right: 18, top: 18, width: 52, height: 52, borderRadius: 99, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", scale: String(heart * (1 + 0.08 * Math.sin((frame - heartAt) / 4))), boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
            <HeartIcon size={26} fill={T.red} color={T.red} />
          </div>
        )}
      </div>
      <div style={{ padding: "22px 26px 26px" }}>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em" }}>{h.addr}</div>
        <div style={{ fontSize: 19, color: T.sub, marginTop: 2 }}>Maple Cove, ON</div>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 18 }}>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-0.03em" }}>{h.price}</div>
          <div style={{ fontSize: 17, color: T.sub }}>{h.specs}</div>
        </div>
      </div>
    </div>
  );
}

export function HookScene() {
  const id = "hook";
  const { frame } = useLocal();
  const buyer = wordFrame(id, "buyer", 16);
  const loves = wordFrame(id, "loves", 22);
  const two = wordFrame(id, "two", 37);
  const homes = wordFrame(id, "homes", 49);
  const which = wordFrame(id, "which", 79);
  const one = wordFrame(id, "one", 85);
  const actually = wordFrame(id, "actually", 92);
  const wins = wordFrame(id, "wins", 110);

  // The cards slam in from the sides on the opening boom.
  const sa = pop(frame, 0, 15);
  const sb = pop(frame, 4, 15);
  const shake = frame >= 8 && frame < 20 ? Math.sin(frame * 2.3) * (20 - frame) * 0.9 : 0;
  // Indecision: the highlight flips between the homes, faster and faster.
  const flips = [which, which + 10, which + 18, which + 24, which + 29, which + 33];
  const flip = flips.filter((f) => frame >= f).length;
  const deciding = frame >= which && frame < wins;
  const glowA = deciding ? (flip % 2 === 1 ? 1 : 0) : frame >= wins ? 0.6 + 0.4 * Math.sin((frame - wins) / 3) : 0;
  const glowB = deciding ? (flip % 2 === 0 && flip > 0 ? 1 : 0) : frame >= wins ? 0.6 + 0.4 * Math.cos((frame - wins) / 3) : 0;
  const vs = pop(frame, which - 2, 8);
  const line1 = 1 - io(frame, which - 8, which + 2);
  const drift = frame * 0.12;
  return (
    <SceneShell exit={8}>
      <Backdrop dark glow={C.red} glowAt="50% 60%" />
      <AbsoluteFill style={{ translate: `${shake}px ${shake * 0.4}px` }}>
        <div style={{ position: "absolute", top: 92, left: 0, right: 0, height: 110, fontSize: 84, fontWeight: 750, letterSpacing: "-0.045em", color: "#fff" }}>
          <div style={{ position: "absolute", inset: 0, opacity: line1, translate: `0 ${(1 - line1) * -40}px` }}>
            <Beat
              words={[
                { w: "Your", at: 4 },
                { w: "buyer", at: buyer },
                { w: "loves", at: loves, color: "#ff5a4f" },
                { w: "two", at: two },
                { w: "homes.", at: homes },
              ]}
            />
          </div>
          {frame >= which - 4 && (
            <Beat
              style={{ position: "absolute", inset: 0 }}
              words={[
                { w: "Which", at: which },
                { w: "one", at: one },
                { w: "actually", at: actually },
                { w: "wins?", at: wins, color: "#ff5a4f", pop: true },
              ]}
            />
          )}
        </div>
        <div style={{ position: "absolute", left: 960 - 350 - 250 + (1 - sa) * -900, top: 290, rotate: `${-4 + Math.sin(drift / 8) * 0.6}deg`, opacity: Math.min(1, sa * 2) }}>
          <HomeCard side="a" glow={glowA} heartAt={loves} />
        </div>
        <div style={{ position: "absolute", left: 960 + 350 - 250 + (1 - sb) * 900, top: 290, rotate: `${4 - Math.sin(drift / 8) * 0.6}deg`, opacity: Math.min(1, sb * 2) }}>
          <HomeCard side="b" glow={glowB} heartAt={loves + 4} />
        </div>
        {frame >= which - 2 && (
          <div style={{ position: "absolute", left: 960 - 75, top: 560, width: 150, height: 150, borderRadius: 99, background: T.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, fontWeight: 800, letterSpacing: "-0.04em", scale: String(vs), rotate: `${(1 - vs) * -40}deg`, boxShadow: `0 0 0 10px ${alpha("#0c0c0b", 0.9)}, 0 20px 60px ${alpha(T.red, 0.6)}` }}>
            VS
          </div>
        )}
      </AbsoluteFill>
      <Sfx at={0} name="whip" volume={0.35} />
      <Sfx at={4} name="whoosh" volume={0.25} />
      <Sfx at={loves} name="snapchat-notification" volume={0.18} />
      <Sfx at={which - 2} name="whip" volume={0.4} />
      {flips.slice(1).map((f) => (
        <Sfx key={f} at={f} name="switch" volume={0.12} />
      ))}
    </SceneShell>
  );
}

// --- 2 · Pick two analyses you already have --------------------------------------------------

export function PickScene() {
  const id = "pick";
  const { frame } = useLocal();
  const compare = wordFrame(id, "compare", 23);
  const type = wordFrame(id, "type", 59);
  const existing = wordFrame(id, "existing", 115);
  const pick = wordFrame(id, "pick", 149);
  const or2 = wordFrame(id, "or", 214, 1);
  const mix = wordFrame(id, "mix", 223);
  const one = wordFrame(id, "one", 235);
  const existing2 = wordFrame(id, "existing", 276, 1);
  const free = wordFrame(id, "free", 295);

  // Side A: a new address typed (its suggestions show), then Existing
  // instead, so both sides open at once in the next scene.
  const tabClick = compare;
  const fieldA = tabClick + 16;
  const typeAt = Math.max(type, fieldA + 8);
  const TYPED = "42 Willow Harbour";
  const typed = TYPED.slice(0, Math.max(0, Math.min(TYPED.length, Math.floor((frame - typeAt) / 1.0) + 1)));
  const srcA = existing - 2;
  const pickA = Math.max(pick - 6, srcA + 24);
  const fieldB = pickA + 14;
  const srcB = fieldB + 12;
  const pickB = srcB + 14;
  const submit = Math.min(or2 - 10, pickB + 16);

  const mode = io(frame, tabClick + 1, tabClick + 12, 0, 1, Easing.bezier(0.22, 1, 0.36, 1));
  const openA = io(frame, fieldA + 1, fieldA + 8) * (1 - io(frame, pickA + 1, pickA + 6));
  const openB = io(frame, fieldB + 1, fieldB + 8) * (1 - io(frame, pickB + 1, pickB + 6));
  const onB = frame >= pickA + 3;
  const popup = onB
    ? { open: openB, source: io(frame, srcB + 1, srcB + 7), highlight: frame >= pickB - 10 ? 0 : undefined, items: ANALYSES.filter((_, i) => i !== 0) }
    : { open: openA, source: io(frame, srcA + 1, srcA + 7), highlight: frame >= pickA - 14 ? 0 : undefined, items: ANALYSES, query: frame >= typeAt ? typed : undefined };
  const aValue = frame > pickA ? A_ADDR : frame >= typeAt && frame < srcA + 4 ? (
    <span>
      {typed}
      <span style={{ display: "inline-block", width: 2, height: "1em", marginLeft: 1, verticalAlign: "-0.12em", background: T.ink, opacity: Math.floor(frame / 8) % 2 ? 0.2 : 1 }} />
    </span>
  ) : undefined;

  const back = submit + 8;
  const dim = io(frame, or2 - 10, or2);
  const freeLine = io(frame, existing2 - 2, existing2 + 10);
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 560, s: 1.0 },
          { at: tabClick + 30, x: CARD.x + CARD.w / 2, y: 700, s: 1.42, dur: 40 },
          { at: back + 26, x: 960, y: 540, s: 1.0, dur: 30 },
        ]}
      >
        <AppWindow url="areaview.co/dashboard">
          <Sidebar />
          <CompareSearch
            mode={mode}
            a={{ placeholder: "First property address", value: aValue, badge: frame > pickA ? pickA + 2 : undefined }}
            b={{ placeholder: "Second property address", value: frame > pickB ? B_ADDR : undefined, badge: frame > pickB ? pickB + 2 : undefined }}
            popup={frame >= fieldA ? popup : undefined}
            pressed={pressAt(frame, submit)}
          />
          {/* Navigation progress after submit. */}
          {frame >= submit && <div style={{ position: "absolute", left: 0, top: 0, height: 3, width: `${io(frame, submit, submit + 40) * 100}%`, background: T.red }} />}
        </AppWindow>
        <Cursor
          appear={2}
          hideAt={submit + 14}
          stops={[
            { at: 2, x: 1300, y: 860 },
            { at: tabClick - 1, x: AIM.compareTab.x, y: AIM.compareTab.y, dur: 20 },
            { at: fieldA - 1, x: AIM.field("a").x, y: AIM.field("a").y, dur: 14 },
            { at: srcA - 1, x: AIM.existing.x, y: AIM.existing.y, dur: 16 },
            { at: pickA - 16, x: AIM.item(0).x + 40, y: AIM.item(0).y + 4, dur: 12 },
            { at: pickA - 1, x: AIM.item(0).x, y: AIM.item(0).y, dur: 10 },
            { at: fieldB - 1, x: AIM.field("b").x, y: AIM.field("b").y, dur: 12 },
            { at: srcB - 1, x: AIM.existing.x, y: AIM.existing.y, dur: 10 },
            { at: pickB - 1, x: AIM.item(0).x, y: AIM.item(0).y, dur: 10 },
            { at: submit - 1, x: AIM.submit.x, y: AIM.submit.y, dur: 12 },
          ]}
          clicks={[tabClick, fieldA, srcA, pickA, fieldB, srcB, pickB, submit]}
        />
      </Camera>
      {/* Every way to pick the two homes, over a soft dark fade. */}
      <AbsoluteFill style={{ background: `linear-gradient(to top, ${alpha("#0c0c0b", 0.6 * dim)}, transparent 55%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center", gap: 22, fontFamily }}>
        <Promise at={or2 - 8}>Two new addresses</Promise>
        <Promise at={mix}>Two existing</Promise>
        <Promise at={one}>One of each</Promise>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 920, display: "flex", justifyContent: "center", fontFamily, fontSize: 40, fontWeight: 650, letterSpacing: "-0.02em", color: "#fff", opacity: freeLine, translate: `0 ${(1 - freeLine) * 16}px` }}>
        <span>
          Existing analyses: <span style={{ color: "#4ade80" }}>free and instant</span>
        </span>
      </div>
      <Sfx at={tabClick + 2} name="switch" volume={0.2} />
      <Sfx at={or2 - 8} name="page-turn" volume={0.25} />
      <Sfx at={mix} name="page-turn" volume={0.25} />
      <Sfx at={one} name="page-turn" volume={0.25} />
      <Sfx at={free} name="ding" volume={0.28} />
    </SceneShell>
  );
}

// --- 3 · Side by side, with crowns -------------------------------------------------------

type Duel = { label: string; icon: LucideIcon; color: string; a: number; b: number; win: Side };
const DUELS: Duel[] = [
  { label: "Amenities", icon: ShoppingBasketIcon, color: ACCENT.amenities, a: 4.6, b: 3.8, win: "a" },
  { label: "Commute", icon: TrainFrontIcon, color: ACCENT.commute, a: 4.1, b: 3.5, win: "a" },
  { label: "Schools", icon: GraduationCapIcon, color: ACCENT.schools, a: 3.9, b: 4.4, win: "b" },
  { label: "Safety", icon: ShieldCheckIcon, color: ACCENT.safety, a: 4.2, b: 3.6, win: "a" },
  { label: "Neighbourhood", icon: UsersIcon, color: ACCENT.neighbourhood, a: 3.7, b: 4.0, win: "b" },
  { label: "Upside", icon: TrendingUpIcon, color: ACCENT.upside, a: 4.3, b: 3.9, win: "a" },
];

type Row = { label: string; a: string; b: string; win?: Side };
const TABS: { label: string; color: string; icon: LucideIcon; rows: Row[] }[] = [
  {
    label: "Overview",
    color: T.red,
    icon: RulerIcon,
    rows: [
      { label: "List price", a: "$1,349,000", b: "$1,289,000", win: "b" },
      { label: "Groceries", a: "6 min walk", b: "14 min walk", win: "a" },
      { label: "Nearest GO train", a: "5 min drive", b: "9 min drive", win: "a" },
      { label: "Downtown, rush hour", a: "38 min", b: "44 min", win: "a" },
    ],
  },
  {
    label: "Amenities",
    color: ACCENT.amenities,
    icon: ShoppingBasketIcon,
    rows: [
      { label: "Grocery stores", a: "4 within 15 min", b: "2 within 15 min", win: "a" },
      { label: "Parks", a: "Harbour Green, 2 min", b: "Juniper Park, 1 min", win: "b" },
      { label: "Cafés", a: "9 within 15 min", b: "3 within 15 min", win: "a" },
      { label: "Gyms", a: "11 min walk", b: "7 min walk", win: "b" },
      { label: "Pharmacies", a: "4 min walk", b: "9 min walk", win: "a" },
    ],
  },
  {
    label: "Commute",
    color: ACCENT.commute,
    icon: TrainFrontIcon,
    rows: [
      { label: "Downtown, rush hour", a: "38 min by car", b: "44 min by car", win: "a" },
      { label: "Pearson airport", a: "29 min by car", b: "27 min by car", win: "b" },
      { label: "Bus stops", a: "3 within 5 min", b: "1 within 5 min", win: "a" },
      { label: "GO station", a: "Maple Cove GO, 5 min", b: "Juniper Hill GO, 9 min", win: "a" },
      { label: "Walk to transit", a: "2 min", b: "6 min", win: "a" },
    ],
  },
  {
    label: "Schools",
    color: ACCENT.schools,
    icon: GraduationCapIcon,
    rows: [
      { label: "Elementary", a: "Harbour PS, 7 min", b: "Juniper Hill PS, 4 min", win: "b" },
      { label: "Reading (EQAO)", a: "78% at standard", b: "84% at standard", win: "b" },
      { label: "Secondary", a: "Maple Cove SS, 12 min", b: "Juniper SS, 10 min", win: "b" },
      { label: "Catholic elementary", a: "St. Mark, 9 min", b: "St. Anne, 11 min", win: "a" },
      { label: "French immersion", a: "Yes", b: "Yes" },
    ],
  },
  {
    label: "Safety",
    color: ACCENT.safety,
    icon: ShieldCheckIcon,
    rows: [
      { label: "Crime severity", a: "32.4", b: "41.0", win: "a" },
      { label: "Lower crime than", a: "71% of Ontario", b: "58% of Ontario", win: "a" },
      { label: "Flood risk", a: "Clear", b: "Nearby", win: "a" },
      { label: "Break-ins per 1,000", a: "2.1", b: "3.4", win: "a" },
    ],
  },
  {
    label: "Neighbourhood",
    color: ACCENT.neighbourhood,
    icon: UsersIcon,
    rows: [
      { label: "Median income", a: "$118,000", b: "$124,000", win: "b" },
      { label: "Homeowners", a: "78%", b: "82%", win: "b" },
      { label: "Families with kids", a: "41%", b: "46%", win: "b" },
      { label: "Median age", a: "39", b: "37" },
    ],
  },
  { label: "Upside", color: ACCENT.upside, icon: TrendingUpIcon, rows: [] },
];
const TAB_W = 172;
const tabAim = (i: number) => ({ x: WIN.x + 48 + i * TAB_W + TAB_W / 2, y: TOP + 92 + 25 });

/** Five segments filled to `score` (1–5), coloured like the section. */
function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: 3, flex: 1 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ flex: 1, height: 7, background: alpha(color, 0.15), overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.max(0, Math.min(1, score - i)) * 100}%`, background: color }} />
        </div>
      ))}
    </div>
  );
}

function DuelTile({ d, at, crownAt }: { d: Duel; at: number; crownAt: number }) {
  const Icon = d.icon;
  return (
    <In at={at} style={{ flex: 1, minWidth: 0 }}>
      <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 16, fontWeight: 550, color: d.color }}>
          <Icon size={17} /> {d.label}
        </div>
        {(["a", "b"] as const).map((s) => (
          <div key={s} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <CrownedChip side={s} size={24} at={d.win === s ? crownAt : undefined} />
            <div style={{ fontSize: 26, fontWeight: 700, width: 46, letterSpacing: "-0.02em", color: d.win === s ? T.ink : T.sub }}>{d[s].toFixed(1)}</div>
            <ScoreBar score={d[s]} color={d.color} />
          </div>
        ))}
      </div>
    </In>
  );
}

function Table({ tab, at, crownAt, stagger = 3, big = false }: { tab: (typeof TABS)[number]; at: number; crownAt?: number; stagger?: number; big?: boolean }) {
  const Icon = tab.icon;
  const rowH = big ? 80 : 58;
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 22px", fontSize: 19, fontWeight: 650, borderBottom: `1px solid ${T.border}` }}>
        <Icon size={19} color={tab.color} /> {tab.label === "Overview" ? "Key numbers" : tab.label}
        <div style={{ flex: 1 }} />
        {(["a", "b"] as const).map((s) => (
          <div key={s} style={{ width: 470, display: "flex", alignItems: "center", gap: 10, fontSize: 17, fontWeight: 600 }}>
            <SideChip side={s} size={22} /> {s === "a" ? A_ADDR : B_ADDR}
          </div>
        ))}
      </div>
      {tab.rows.map((r, i) => (
        <In key={r.label} at={at + i * stagger} y={10}>
          <div style={{ display: "flex", alignItems: "center", height: rowH, padding: "0 22px", borderTop: i ? `1px solid ${T.border}` : undefined, fontSize: big ? 22 : 19 }}>
            <div style={{ flex: 1, color: T.sub, fontWeight: 500 }}>{r.label}</div>
            {(["a", "b"] as const).map((s) => (
              <div key={s} style={{ width: 470, display: "flex", alignItems: "center", gap: 10, fontWeight: r.win === s ? 650 : 450, color: r.win === s ? T.ink : T.sub, background: r.win === s ? alpha(SIDE_COLOR[s], s === "a" ? 0.04 : 0.07) : undefined, height: rowH, paddingLeft: 12, marginLeft: -12 }}>
                {r[s]}
                {r.win === s && <Crown at={(crownAt ?? at) + i * stagger + 4} size={big ? 20 : 17} />}
              </div>
            ))}
          </div>
        </In>
      ))}
    </div>
  );
}

export function RevealScene() {
  const id = "reveal";
  const { frame } = useLocal();
  const side = wordFrame(id, "side", 43);
  const crowns = wordFrame(id, "crowns", 103);
  const amenities = wordFrame(id, "amenities", 173);
  const commute = wordFrame(id, "commute", 185);
  const tab = wordFrame(id, "tab", 220);
  const clicks = [amenities - 2, Math.max(commute + 2, amenities + 16), tab, tab + 12, tab + 24];
  const steps = [1, 2, 3, 4, 5];
  const active = clicks.reduce((t, f, i) => (frame >= f ? steps[i] : t), 0);
  const slide = clicks.reduce((x, f, i) => x + io(frame, f, f + 10) * (steps[i] - (i ? steps[i - 1] : 0)), 0);
  const enter = io(frame, 0, 14);
  const t = TABS[active];
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 560, s: 1.0 },
          { at: crowns - 4, x: 960, y: 470, s: 1.2, dur: 34 },
          { at: clicks[0] - 2, x: 960, y: 560, s: 1.06, dur: 24 },
        ]}
      >
        <AppWindow url="areaview.co/compare/42-willow-harbour-vs-17-juniper-hollow" style={{ scale: String(1.04 - 0.04 * enter), filter: enter < 1 ? `blur(${(1 - enter) * 12}px)` : undefined, opacity: enter }}>
          <div style={{ position: "absolute", left: 48, top: 26, display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 700, letterSpacing: "-0.035em" }}>
            <GitCompareArrowsIcon size={28} color={T.red} />
            <CrownedChip side="a" size={30} at={crowns + 30} /> {A_ADDR}
            <span style={{ color: T.faint, fontWeight: 500, margin: "0 4px" }}>vs</span>
            <CrownedChip side="b" size={30} /> {B_ADDR}
          </div>
          <div style={{ position: "absolute", left: 48, right: 48, top: 92, height: 50, display: "flex", borderBottom: `1px solid ${T.border}` }}>
            {TABS.map((tb, i) => (
              <div key={tb.label} style={{ width: TAB_W, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: i === active ? 650 : 500, color: i === active ? tb.color : T.sub }}>
                {tb.label}
              </div>
            ))}
            <div style={{ position: "absolute", bottom: -2, height: 3, left: slide * TAB_W + 14, width: TAB_W - 28, background: TABS[Math.round(slide)].color }} />
          </div>
          <div style={{ position: "absolute", left: 48, right: 48, top: 168 }}>
            {active === 0 ? (
              <>
                <div style={{ display: "flex", gap: 14 }}>
                  {DUELS.map((d, i) => (
                    <DuelTile key={d.label} d={d} at={side + i * 3} crownAt={crowns + i * 4} />
                  ))}
                </div>
                <div style={{ marginTop: 18 }}>
                  <Table tab={TABS[0]} at={side + 14} crownAt={crowns + 24} stagger={4} />
                </div>
              </>
            ) : (
              <Table key={t.label} tab={t} at={clicks[active - 1] + 3} stagger={2} big />
            )}
          </div>
        </AppWindow>
        <Cursor
          appear={clicks[0] - 30}
          stops={[
            { at: clicks[0] - 30, x: 1100, y: 640 },
            ...clicks.map((c, i) => ({ at: c - 1, ...tabAim(steps[i]), dur: i ? 10 : 22 })),
          ]}
          clicks={clicks}
        />
      </Camera>
      {DUELS.map((_, i) => (
        <Sfx key={i} at={crowns + i * 4} name="switch" volume={0.13} />
      ))}
      <Sfx at={crowns + 30} name="ding" volume={0.22} />
      {clicks.slice(2).map((c) => (
        <Sfx key={c} at={c} name="whoosh" volume={0.08} />
      ))}
    </SceneShell>
  );
}

// --- 4 · Five of seven --------------------------------------------------------------------

const TALLY: { label: string; icon: LucideIcon; color: string; win: Side }[] = [
  { label: "Market ease", icon: HomeIcon, color: T.red, win: "a" },
  ...DUELS.map((d) => ({ label: d.label, icon: d.icon, color: d.color, win: d.win })),
];

export function TallyScene() {
  const id = "tally";
  const { frame } = useLocal();
  const leads = wordFrame(id, "leads", 33);
  const five = wordFrame(id, "five", 64);
  const seven = wordFrame(id, "seven", 83);
  const now = wordFrame(id, "now", 115);
  const advice = wordFrame(id, "advice", 133);
  const proof = wordFrame(id, "proof", 166);
  const lift = io(frame, now - 6, now + 14);
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 40%" />
      <div style={{ position: "absolute", left: 960 - 640, top: 150 - lift * 70, width: 1280, display: "flex", gap: 28, scale: String(1 - lift * 0.1), fontFamily }}>
        <div style={{ flex: 1, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 40px 80px -40px rgba(22,22,20,0.3)" }}>
          <div style={{ padding: "20px 26px", fontSize: 22, fontWeight: 650, borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 10 }}>
            <SparklesIcon size={20} color={T.red} /> Head to head
          </div>
          {TALLY.map((r, i) => {
            const at = leads - 6 + i * 4;
            const Icon = r.icon;
            return (
              <In key={r.label} at={at} y={12}>
                <div style={{ display: "flex", alignItems: "center", height: 62, padding: "0 26px", borderTop: i ? `1px solid ${T.border}` : undefined }}>
                  <Icon size={20} color={r.color} />
                  <div style={{ flex: 1, marginLeft: 12, fontSize: 21, fontWeight: 550 }}>{r.label}</div>
                  <CrownedChip side={r.win} size={30} at={at + 6} />
                </div>
              </In>
            );
          })}
        </div>
        <div style={{ width: 500, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 40px 80px -40px rgba(22,22,20,0.3)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, opacity: io(frame, leads, leads + 12) }}>
          <CrownedChip side="a" size={64} at={five + 2} />
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 16 }}>
            <div style={{ fontSize: 190, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 }}>
              <Counter to={5} at={five - 8} dur={10} />
            </div>
            <div style={{ fontSize: 54, fontWeight: 650, color: T.sub, opacity: io(frame, seven - 4, seven + 6), letterSpacing: "-0.03em" }}>of 7</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 600, textAlign: "center" }}>{A_ADDR}</div>
          <div style={{ fontSize: 19, color: T.sub }}>leads the comparison</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, fontSize: 96, fontWeight: 750, letterSpacing: "-0.045em", fontFamily }}>
        <Beat
          words={[
            { w: "Advice,", at: advice },
            { w: "with", at: advice + 10 },
            { w: "proof.", at: proof, color: T.red, pop: true },
          ]}
        />
      </div>
      {TALLY.map((r, i) => (
        <Sfx key={r.label} at={leads + i * 4} name="switch" volume={0.11} />
      ))}
      <Sfx at={five + 2} name="ding" volume={0.25} />
      <Sfx at={proof} name="whip" volume={0.25} />
    </SceneShell>
  );
}

// --- 5 · Call to action ----------------------------------------------------------------------

export function CtaScene() {
  const id = "cta";
  const { frame } = useLocal();
  const compare = wordFrame(id, "compare", 25);
  const free = wordFrame(id, "free", 67);
  const url = free + 44;
  const glyph = pop(frame, compare, 12);
  return (
    <SceneShell exit={10}>
      <Backdrop dark glow={C.red} glowAt="50% 50%" />
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, color: "#fff", fontFamily }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <BrandMark size={84} at={0} dark />
          <div style={{ fontSize: 64, fontWeight: 750, letterSpacing: "-0.04em", opacity: io(frame, 6, 18) }}>Areaview</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", gap: 10, scale: String(glyph), opacity: Math.min(1, glyph * 1.5) }}>
            <CrownedChip side="a" size={78} at={compare + 10} />
            <SideChip side="b" size={78} style={{ background: "#3b82f6" }} />
          </div>
          <Words text="Compare" at={compare} style={{ fontSize: 150, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 }} />
        </div>
        <Words text="Free with the analyses you already have." at={free} stagger={3} accentWords={["Free"]} accent="#ff5a4f" style={{ fontSize: 46, fontWeight: 600, letterSpacing: "-0.02em", color: alpha("#ffffff", 0.85), justifyContent: "center" }} />
        <div style={{ marginTop: 18, padding: "14px 30px", border: `1px solid ${alpha("#ffffff", 0.2)}`, background: alpha("#ffffff", 0.06), fontSize: 34, fontWeight: 600, letterSpacing: "-0.01em", opacity: io(frame, url, url + 12), translate: `0 ${(1 - io(frame, url, url + 12)) * 20}px` }}>
          areaview.co
        </div>
      </AbsoluteFill>
      <Sfx at={compare} name="whoosh" volume={0.25} />
      <Sfx at={compare + 10} name="ding" volume={0.22} />
    </SceneShell>
  );
}

