import {
  CheckIcon,
  CircleHelpIcon,
  ConstructionIcon,
  CopyIcon,
  ThumbsUpIcon,
  GraduationCapIcon,
  CameraIcon,
  LanguagesIcon,
  BriefcaseBusinessIcon,
  MegaphoneIcon,
  PresentationIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StoreIcon,
  ChevronDownIcon,
  WandSparklesIcon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { ACCENT } from "../launch/kit";
import {
  ADDRESS,
  AppWindow,
  accentOf,
  In,
  Lines,
  Meter,
  Panel,
  REPORT,
  ReportHeader,
  Shortcuts,
  TabsBar,
  tabCenter,
  type TabId,
  TOP,
  VIEW_SWITCH,
  WIN,
} from "./app";
import { wordFrame } from "./timeline";
import { alpha, Btn, Camera, Cursor, HowtoScene, io, pop, pressAt, Sfx, Stream, T, Toast, useLocal } from "./ui";

// --- The report page -------------------------------------------------------------------

/**
 * The report page: header, shortcuts, tabs and the active tab's content.
 * `scroll` moves the page up (px), `body` replaces the tab content.
 */
export function ReportPage({
  car = 0,
  steps = [[0, "overview"]],
  scroll = 0,
  body,
  viewPick = 0,
  sharePressed = 0,
  pdfPressed = 0,
  children,
}: {
  car?: number;
  steps?: [number, TabId][];
  scroll?: number;
  body?: ReactNode;
  viewPick?: number;
  sharePressed?: number;
  pdfPressed?: number;
  children?: ReactNode;
}) {
  return (
    <AppWindow url="areaview.co/reports/42-willow-harbour-ln" view="report" viewPick={viewPick}>
      <div style={{ position: "absolute", inset: 0, translate: `0 ${-scroll}px` }}>
        <ReportHeader sharePressed={sharePressed} pdfPressed={pdfPressed} />
        <Shortcuts car={car} />
        <TabsBar steps={steps} />
        <div style={{ position: "absolute", left: 48, right: 48, top: REPORT.contentTop }}>{body ?? <TabSwitcher steps={steps} />}</div>
      </div>
      {children}
    </AppWindow>
  );
}

/** Cross-fades the tab content as the tabs change. */
function TabSwitcher({ steps }: { steps: [number, TabId][] }) {
  const { frame } = useLocal();
  return (
    <div style={{ position: "relative" }}>
      {steps.map(([at, id], i) => {
        const next = steps[i + 1]?.[0];
        const o = (i === 0 ? 1 : io(frame, at + 2, at + 12)) * (next == null ? 1 : 1 - io(frame, next, next + 6));
        if (o <= 0) return null;
        return (
          <div key={`${id}-${at}`} style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: o, translate: `0 ${(1 - o) * 14}px` }}>
            <TabContent tab={id} at={at + 4} />
          </div>
        );
      })}
    </div>
  );
}

const grid3 = { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 18 } as const;

function Row({ icon: Icon = CheckIcon, color, children }: { icon?: LucideIcon; color: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 16, lineHeight: 1.35 }}>
      <Icon size={17} color={color} style={{ marginTop: 2, flexShrink: 0 }} />
      <span>{children}</span>
    </div>
  );
}

/** A mock of each tab's first screen. */
export function TabContent({ tab, at = 0 }: { tab: TabId; at?: number }) {
  const { frame } = useLocal();
  const a = accentOf(tab);
  switch (tab) {
    case "marketing":
      return (
        <div style={grid3}>
          <Panel title="Headline options" icon={MegaphoneIcon} accent={a}>
            {["Lakeside living, four bedrooms, steps to the water", "Walk to cafés, parks and the lake", "Detached, renovated, and 2 min to groceries"].map((h, i) => (
              <In key={h} at={at + i * 3}>
                <div style={{ fontSize: 16, padding: "10px 12px", background: alpha(a, 0.06), borderLeft: `3px solid ${a}` }}>{h}</div>
              </In>
            ))}
          </Panel>
          <Panel title="Listing description" icon={MegaphoneIcon} accent={a}>
            <Lines n={6} widths={[100, 96, 99, 90, 97, 60]} />
          </Panel>
          <Panel title="Social posts" icon={MegaphoneIcon} accent={a}>
            {[CameraIcon, ThumbsUpIcon, BriefcaseBusinessIcon].map((I, i) => (
              <In key={i} at={at + 3 + i * 3} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <I size={22} color={a} />
                <div style={{ flex: 1 }}>
                  <Lines n={2} widths={[95, 70]} />
                </div>
              </In>
            ))}
          </Panel>
        </div>
      );
    case "playbook":
      return (
        <div style={grid3}>
          {[
            ["Young family", "Schools and parks, a quiet street"],
            ["Downsizers", "Lake walks, cafés, low upkeep"],
            ["Commuters", "GO train and highway access"],
          ].map(([n, d], i) => (
            <In key={n} at={at + i * 3}>
              <Panel title={n} icon={PresentationIcon} accent={a}>
                <div style={{ fontSize: 16, color: T.sub }}>{d}</div>
                <Lines n={3} />
              </Panel>
            </In>
          ))}
        </div>
      );
    case "amenities":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18 }}>
          <MiniMap at={at} accent={a} />
          <Panel title="Closest places" icon={StoreIcon} accent={a}>
            {[
              ["Cove Fresh Market", "6 min"],
              ["Little Harbour Coffee", "3 min"],
              ["Harbour Green Park", "2 min"],
              ["Cove Pharmacy", "8 min"],
            ].map(([n, t], i) => (
              <In key={n} at={at + i * 3} style={{ display: "flex", justifyContent: "space-between", fontSize: 16, borderBottom: `1px solid ${T.border}`, paddingBottom: 9 }}>
                <span>{n}</span>
                <span style={{ fontWeight: 650 }}>{t}</span>
              </In>
            ))}
          </Panel>
        </div>
      );
    case "schools":
      return (
        <div style={grid3}>
          {[
            ["Willow Harbour Public School", "Public · JK–8", 0.82],
            ["St. Brigid Catholic", "Catholic · JK–8", 0.76],
            ["Maple Cove Secondary", "Public · 9–12", 0.88],
          ].map(([n, d, v], i) => (
            <In key={n as string} at={at + i * 3}>
              <Panel title={n as string} icon={GraduationCapIcon} accent={a}>
                <div style={{ fontSize: 15, color: T.sub }}>{d as string}</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14, color: T.sub }}>
                  EQAO
                  <Meter value={v as number} color={a} p={io(frame, at + 4 + i * 3, at + 30 + i * 3)} />
                  <span style={{ fontWeight: 650, color: T.ink }}>{Math.round((v as number) * 100)}%</span>
                </div>
              </Panel>
            </In>
          ))}
        </div>
      );
    case "safety":
      return (
        <div style={grid3}>
          <Panel title="Crime severity" icon={ShieldCheckIcon} accent={a}>
            <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: "-0.04em", color: a }}>32.4</div>
            <div style={{ fontSize: 15, color: T.sub }}>vs 58.7 across Ontario</div>
          </Panel>
          <Panel title="Environment" icon={ShieldCheckIcon} accent={a}>
            <Row color={a}>Outside flood-regulated areas</Row>
            <Row color={a}>Highway noise: low</Row>
            <Row color={a}>Air quality: good</Row>
          </Panel>
          <Panel title="Nine crime types" icon={ShieldCheckIcon} accent={a}>
            {[0.3, 0.18, 0.45].map((v, i) => (
              <Meter key={i} value={v} color={a} p={io(frame, at + 4 + i * 3, at + 30)} />
            ))}
          </Panel>
        </div>
      );
    default:
      return (
        <div style={grid3}>
          <Panel title="Selling points" icon={SparklesIcon} accent={T.red}>
            <Row color={T.red}>2 min walk to a waterfront park</Row>
            <Row color={T.red}>Groceries and cafés within 6 min</Row>
            <Row color={T.red}>Top-rated schools nearby</Row>
          </Panel>
          <Panel title="Buyers may ask" icon={CircleHelpIcon} accent={T.red}>
            <Row icon={CircleHelpIcon} color={T.sub}>How busy is the street at rush hour?</Row>
            <Row icon={CircleHelpIcon} color={T.sub}>Which schools is it zoned for?</Row>
          </Panel>
          <Panel title="Coming soon" icon={ConstructionIcon} accent={ACCENT.upside}>
            <Row icon={ConstructionIcon} color={ACCENT.upside}>New GO station platform, 2027</Row>
            <Row icon={ConstructionIcon} color={ACCENT.upside}>3 development applications nearby</Row>
          </Panel>
        </div>
      );
  }
}

function MiniMap({ at, accent }: { at: number; accent: string }) {
  const { frame } = useLocal();
  const pins = [
    [120, 70, "#2563eb"],
    [260, 140, "#b45309"],
    [420, 60, "#16a34a"],
    [520, 170, "#db2777"],
    [330, 230, "#7c3aed"],
  ] as const;
  return (
    <div style={{ height: 300, background: "#eef0ea", border: `1px solid ${T.border}`, position: "relative", overflow: "hidden" }}>
      {[60, 150, 240].map((y) => (
        <div key={y} style={{ position: "absolute", left: 0, right: 0, top: y, height: 9, background: "#fff" }} />
      ))}
      {[90, 240, 400, 560].map((x) => (
        <div key={x} style={{ position: "absolute", top: 0, bottom: 0, left: x, width: 9, background: "#fff" }} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 44, background: "#cfe3ef" }} />
      <div style={{ position: "absolute", left: 300, top: 128, width: 34, height: 34, background: T.ink, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 16 }}>⌂</div>
      {pins.map(([x, y, c], i) => {
        const s = pop(frame, at + 4 + i * 3, 12);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 26, height: 26, background: c, border: "2px solid #fff", scale: String(s), boxShadow: "0 4px 10px rgba(0,0,0,0.2)" }} />;
      })}
      <div style={{ position: "absolute", left: 14, top: 12, fontSize: 13, fontWeight: 600, color: accent }}>36 categories</div>
    </div>
  );
}

// --- 02 · Walk / Car ------------------------------------------------------------------

export function TravelScene() {
  const id = "travel";
  const home = wordFrame(id, "home", 99);
  const every = wordFrame(id, "everything", 147);
  const sw = wordFrame(id, "switch", 235);
  const car = wordFrame(id, "car", 259);
  const { frame } = useLocal();
  const carP = io(frame, car + 2, car + 16);
  const toggle = REPORT.toggleCar;
  return (
    <HowtoScene chapter={{ n: 2, title: "Switch between walk and car" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: 590, s: 1.02 },
          { at: home + 6, x: 760, y: TOP + 110, s: 1.55, dur: 40 },
          { at: every + 10, x: 760, y: REPORT.tilesY, s: 1.6, dur: 36 },
          { at: sw + 8, x: 1000, y: REPORT.tilesY - 20, s: 1.28, dur: 34 },
        ]}
      >
        <ReportPage car={carP} />
        <Cursor
          appear={sw - 30}
          stops={[
            { at: sw - 30, x: 1400, y: TOP + 420 },
            { at: car - 2, x: toggle.x, y: toggle.y, dur: 26 },
            { at: car + 40, x: toggle.x - 30, y: toggle.y + 90, dur: 30 },
          ]}
          clicks={[car]}
        />
      </Camera>
      <Sfx at={car + 3} name="switch" volume={0.3} />
    </HowtoScene>
  );
}

// --- 03 · Tabs ------------------------------------------------------------------------------

export function TabsScene() {
  const id = "tabs";
  const order: [string, TabId][] = [
    ["marketing", "marketing"],
    ["playbook", "playbook"],
    ["amenities", "amenities"],
    ["schools", "schools"],
    ["safety", "safety"],
  ];
  const fallbacks = [98, 117, 138, 167, 190];
  const hits = order.map(([w, tab], i) => [wordFrame(id, w, fallbacks[i]), tab] as [number, TabId]);
  const steps: [number, TabId][] = [[0, "overview"], ...hits];
  const stops = [{ at: 30, x: 700, y: TOP + 560 }, ...hits.map(([f, tab]) => ({ at: f - 1, x: tabCenter(tab).x, y: tabCenter(tab).y + 4, dur: 16 }))];
  return (
    <HowtoScene chapter={{ n: 3, title: "Explore the tabs" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: 640, s: 1.05 },
          { at: 60, x: 840, y: REPORT.tabsY + 150, s: 1.35, dur: 50 },
          { at: hits[2][0] + 10, x: 1000, y: REPORT.tabsY + 160, s: 1.35, dur: 50 },
          { at: hits[4][0] + 20, x: 1080, y: REPORT.tabsY + 160, s: 1.3, dur: 40 },
        ]}
      >
        <ReportPage steps={steps} />
        <Cursor appear={24} stops={stops} clicks={hits.map(([f]) => f)} />
      </Camera>
    </HowtoScene>
  );
}

// --- 04 · Rewrite -----------------------------------------------------------------------------

const ORIGINAL =
  "Welcome to 42 Willow Harbour Lane, a bright four-bedroom detached home steps from the lake. Stroll to cafés, groceries and waterfront parks in minutes, with the GO train an easy drive away. A renovated kitchen opens to a sunny, south-facing backyard.";
const LUXURY =
  "Moments from the shores of Lake Ontario, 42 Willow Harbour Lane offers four bedrooms of quiet, light-filled refinement. A chef's kitchen flows to a private south-facing garden, while waterfront parks, boutique cafés and the GO line rest gracefully within reach.";
const MENU = ["Shorter", "Longer", "More luxurious", "More casual", "Translate"];

/** The listing description card, with its Rewrite menu and the new version underneath. */
function CopyCard({ open, hover, picked, rewriteAt, pulse }: { open: number; hover: number; picked: number; rewriteAt: number; pulse: number }) {
  const { frame } = useLocal();
  const a = ACCENT.marketing;
  const menuP = io(frame, open, open + 8) * (1 - io(frame, picked, picked + 6));
  const newP = io(frame, rewriteAt - 6, rewriteAt + 8);
  return (
    <div style={{ width: 980 }}>
      <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 28, boxShadow: pulse > 0 ? `0 0 0 ${pulse * 4}px ${alpha(a, 0.18)}` : undefined }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, background: alpha(a, 0.12), display: "flex", alignItems: "center", justifyContent: "center" }}>
            <MegaphoneIcon size={18} color={a} />
          </div>
          <div style={{ fontSize: 22, fontWeight: 650 }}>Listing description</div>
          <div style={{ marginLeft: 10, fontSize: 14, padding: "4px 10px", background: alpha(T.ink, 0.06), color: T.sub, fontWeight: 600 }}>MLS · Warm tone</div>
        </div>
        <div style={{ marginTop: 18, fontSize: 21, lineHeight: 1.55, color: T.ink }}>{ORIGINAL}</div>
        <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
          <span style={{ fontSize: 15, color: T.faint, marginRight: "auto" }}>264 / 2,000 characters</span>
          <Btn icon={WandSparklesIcon} h={44} pressed={pressAt(frame, open)}>
            Rewrite <ChevronDownIcon size={16} />
          </Btn>
          <Btn icon={CopyIcon} h={44}>
            Copy
          </Btn>
          {menuP > 0 && (
            <div
              style={{
                position: "absolute",
                right: 112,
                top: 52,
                width: 260,
                background: T.card,
                border: `1px solid ${T.border}`,
                boxShadow: "0 30px 60px -20px rgba(28,28,26,0.3)",
                padding: 6,
                opacity: menuP,
                translate: `0 ${(1 - menuP) * -8}px`,
                zIndex: 20,
              }}
            >
              {MENU.map((m, i) => (
                <div key={m} style={{ height: 44, display: "flex", alignItems: "center", gap: 10, padding: "0 12px", fontSize: 17, background: i === hover ? alpha(T.ink, 0.06) : undefined }}>
                  {m === "Translate" ? <LanguagesIcon size={17} color={T.sub} /> : <SparklesIcon size={17} color={T.sub} />}
                  {m}
                </div>
              ))}
              <div style={{ fontSize: 13, color: T.faint, padding: "8px 12px 4px" }}>Unlimited rewrites on Pro</div>
            </div>
          )}
        </div>
      </div>
      {newP > 0 && (
        <div style={{ marginTop: 16, background: alpha(a, 0.04), border: `1px solid ${alpha(a, 0.3)}`, padding: 28, opacity: newP, translate: `0 ${(1 - newP) * 20}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, fontWeight: 650, color: a }}>
            <SparklesIcon size={18} /> More luxurious
          </div>
          <div style={{ marginTop: 14, fontSize: 21, lineHeight: 1.55 }}>
            <Stream text={LUXURY} at={rewriteAt} per={1.2} />
          </div>
        </div>
      )}
    </div>
  );
}

export function RewriteScene() {
  const id = "rewrite";
  const want = wordFrame(id, "want", 110);
  const shorter = wordFrame(id, "shorter", 126);
  const lux = wordFrame(id, "luxurious", 150);
  const french = wordFrame(id, "french", 187);
  const click = wordFrame(id, "rewrite", 221);
  const newV = wordFrame(id, "new", 250);
  const orig = wordFrame(id, "original", 318);
  const { frame } = useLocal();
  const pick = newV - 4;
  // Hover the menu items as they're chosen: More luxurious.
  const hover = frame < click + 10 ? -1 : 2;
  // The page scrolls to the copy, then down to the new version.
  const scroll = io(frame, 0, 40, 0, 300) + io(frame, newV + 6, newV + 40, 0, 250);
  const cardX = WIN.x + 48;
  const cardTop = TOP + REPORT.contentTop - 300;
  const rewriteBtn = { x: cardX + 980 - 28 - 112 - 73, y: cardTop + 28 + 34 + 18 + 98 + 20 + 22 };
  const scrolled = (y: number) => y - io(frame, newV + 6, newV + 40, 0, 250);
  const pulse = frame >= orig && frame < orig + 30 ? Math.sin(((frame - orig) / 30) * Math.PI) : 0;
  return (
    <HowtoScene chapter={{ n: 4, title: "Rewrite any copy" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: 600, s: 1.0 },
          { at: 50, x: cardX + 520, y: cardTop + 170, s: 1.35, dur: 46 },
          { at: click - 6, x: rewriteBtn.x - 120, y: rewriteBtn.y + 20, s: 1.6, dur: 40 },
          { at: newV + 40, x: 960, y: 560, s: 1.18, dur: 46 },
        ]}
      >
        <ReportPage
          steps={[[0, "marketing"]]}
          scroll={scroll}
          body={<CopyCard open={click} hover={hover} picked={pick} rewriteAt={newV + 2} pulse={pulse} />}
        />
        <Cursor
          appear={want - 20}
          stops={[
            { at: want - 20, x: 1300, y: 700 },
            { at: click - 1, x: rewriteBtn.x, y: rewriteBtn.y, dur: 30 },
            { at: pick - 1, x: rewriteBtn.x - 50, y: rewriteBtn.y - 22 + 52 + 6 + 44 * 2 + 22, dur: 14 },
            { at: newV + 40, x: rewriteBtn.x + 120, y: scrolled(rewriteBtn.y + 400), dur: 30 },
          ]}
          clicks={[click, pick]}
        />
        <Toast at={newV + 70} out={newV + 150} title="Rewrite ready" description="Your original is kept above." />
      </Camera>
      <OptionPills at={[shorter, lux, french]} out={click - 6} />
      <Sfx at={newV + 70} name="ding" volume={0.25} />
    </HowtoScene>
  );
}

/** "Shorter · More luxurious · Français" popping up as the narration names them. */
function OptionPills({ at, out }: { at: number[]; out: number }) {
  const { frame } = useLocal();
  const labels = ["Shorter", "More luxurious", "Français"];
  const o = 1 - io(frame, out, out + 10);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "flex-end", paddingBottom: 90, opacity: o, flexDirection: "row", gap: 18, display: "flex" }}>
      {labels.map((l, i) => {
        const s = pop(frame, at[i], 12);
        return (
          <div key={l} style={{ alignSelf: "flex-end", opacity: Math.min(1, s * 1.5), scale: String(0.7 + 0.3 * s), translate: `0 ${(1 - s) * 20}px`, padding: "14px 26px", background: T.ink, color: "#fff", fontSize: 28, fontWeight: 600, display: "flex", alignItems: "center", gap: 10, boxShadow: "0 20px 40px -18px rgba(0,0,0,0.5)" }}>
            {i === 2 ? <LanguagesIcon size={26} /> : <SparklesIcon size={26} />}
            {l}
          </div>
        );
      })}
      {at.map((f) => (
        <Sfx key={f} at={f} name="snapchat-notification" volume={0.12} />
      ))}
    </AbsoluteFill>
  );
}

// --- 05 · Chat ------------------------------------------------------------------------------

const SUGGESTIONS = ["What are the 3 strongest selling points for this home?", "Is there a Costco or big-box store nearby?", "How long is the drive to Pearson airport at rush hour?"];
const ANSWER = "Yes. The nearest Costco is about 9 minutes by car, and there's a full-size supermarket a 6-minute walk away. Big-box stores along the QEW are 8 to 12 minutes' drive.";

function ChatBody({ sendAt, answerAt, sources }: { sendAt: number; answerAt: number; sources: number[] }) {
  const { frame } = useLocal();
  const sent = frame >= sendAt;
  const emptyO = 1 - io(frame, sendAt - 4, sendAt + 6);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, background: T.bg }}>
      {emptyO > 0 && (
        <div style={{ position: "absolute", left: 300, right: 300, top: 120, textAlign: "center", opacity: emptyO }}>
          <SparklesIcon size={34} color={T.red} />
          <div style={{ marginTop: 14, fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em" }}>Ask anything about {ADDRESS}</div>
          <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            {SUGGESTIONS.map((s, i) => (
              <In key={s} at={10 + i * 3}>
                <div style={{ padding: "12px 18px", background: T.card, border: `1px solid ${T.border}`, fontSize: 18, color: T.ink, outline: i === 1 && frame > sendAt - 14 ? `2px solid ${alpha(T.ink, 0.3)}` : undefined }}>{s}</div>
              </In>
            ))}
          </div>
        </div>
      )}
      {sent && (
        <div style={{ position: "absolute", left: 300, right: 300, top: 60, display: "flex", flexDirection: "column", gap: 26 }}>
          <In at={sendAt} style={{ alignSelf: "flex-end" }}>
            <div style={{ background: T.ink, color: "#fff", padding: "14px 20px", fontSize: 20, maxWidth: 620 }}>{SUGGESTIONS[1]}</div>
          </In>
          <In at={sendAt + 8}>
            <div style={{ display: "flex", gap: 14 }}>
              <div style={{ width: 36, height: 36, background: alpha(T.red, 0.1), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <SparklesIcon size={19} color={T.red} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {["Checked the analysis", "Searched Google Maps", "Searched the web"].map((l, i) => {
                    const s = pop(frame, sources[i], 14);
                    return (
                      <div key={l} style={{ opacity: Math.min(1, s * 1.4), scale: String(0.8 + 0.2 * s), padding: "6px 12px", fontSize: 15, border: `1px solid ${T.border}`, background: T.card, color: T.sub, display: "flex", alignItems: "center", gap: 6 }}>
                        <CheckIcon size={14} color="#16a34a" strokeWidth={3} /> {l}
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 16, fontSize: 21, lineHeight: 1.55 }}>
                  <Stream text={ANSWER} at={answerAt} per={1.6} />
                </div>
              </div>
            </div>
          </In>
        </div>
      )}
      <div style={{ position: "absolute", left: 300, right: 300, bottom: 40 }}>
        <div style={{ height: 64, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 20px", fontSize: 19, color: T.faint, boxShadow: "0 20px 40px -24px rgba(28,28,26,0.25)" }}>
          Ask anything about {ADDRESS}…
        </div>
        <div style={{ marginTop: 10, textAlign: "center", fontSize: 14, color: T.faint }}>Uses the analysis, Google Maps and the web · check before sharing</div>
      </div>
    </div>
  );
}

export function ChatScene() {
  const id = "chat";
  const sw = wordFrame(id, "chat", 100);
  const ask = wordFrame(id, "ask", 127);
  const report = wordFrame(id, "analysis", 175, 1);
  const maps = wordFrame(id, "google", 201);
  const web = wordFrame(id, "web", 235);
  const { frame } = useLocal();
  const view = io(frame, sw + 2, sw + 12);
  const chatO = io(frame, sw + 4, sw + 16);
  const sugg = { x: 960, y: TOP + 120 + 34 + 14 + 40 + 30 + 46 + 10 + 23 };
  return (
    <HowtoScene chapter={{ n: 5, title: "Ask the AI chat" }}>
      <Camera
        shots={[
          { at: 0, x: 1100, y: 420, s: 1.15 },
          { at: sw - 6, x: VIEW_SWITCH.chatX - 200, y: VIEW_SWITCH.y + 150, s: 1.7, dur: 40 },
          { at: ask, x: 960, y: 570, s: 1.22, dur: 38 },
        ]}
      >
        <ReportPage viewPick={view}>
          {chatO > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: chatO }}>
              <ChatBody sendAt={ask + 2} answerAt={report + 4} sources={[report, maps, web]} />
            </div>
          )}
        </ReportPage>
        <Cursor
          appear={sw - 36}
          stops={[
            { at: sw - 36, x: 1400, y: 380 },
            { at: sw - 1, x: VIEW_SWITCH.chatX, y: VIEW_SWITCH.y, dur: 26 },
            { at: ask - 1, x: sugg.x + 60, y: sugg.y, dur: 22 },
            { at: ask + 40, x: sugg.x + 360, y: sugg.y + 260, dur: 30 },
          ]}
          clicks={[sw, ask]}
          hideAt={ask + 60}
        />
      </Camera>
      <Sfx at={ask + 3} name="whoosh" volume={0.15} />
    </HowtoScene>
  );
}

