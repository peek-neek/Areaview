import { MapPinIcon, SearchIcon } from "lucide-react";
import { AbsoluteFill } from "remotion";
import { Backdrop, BrandMark, SceneShell, Words } from "../launch/kit";
import { ADDRESS, AddressRow, AGENT_TABS, AppWindow, accentOf, DashboardSearch, FULL_ADDRESS, In, SEARCH, Sidebar, TOP, WIN } from "./app";
import { wordFrame } from "./timeline";
import { alpha, Camera, Cursor, fontFamily, HowtoScene, io, pop, pressAt, Progress, Sfx, SubmitButton, T, Typed, useLocal } from "./ui";

// --- Hook ----------------------------------------------------------------------------------

export function HookScene() {
  const id = "hook";
  const few = wordFrame(id, "few", 49);
  const every = wordFrame(id, "everything", 87);
  const how = wordFrame(id, "here's", 155);
  const { frame, dur } = useLocal();
  // Headline beats cross-fade in place.
  const beat = (a: number, b: number) => io(frame, a - 4, a + 8) * (1 - io(frame, b - 6, b + 2));
  const outro = io(frame, how - 4, how + 14);
  const timer = io(frame, few, every - 6, 0, 192);
  const mm = Math.floor(timer / 60);
  const ss = String(Math.floor(timer % 60)).padStart(2, "0");
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 40%" />
      <AbsoluteFill style={{ fontFamily, alignItems: "center" }}>
        <div style={{ position: "absolute", top: 230, width: 1600, height: 130 }}>
          {[
            { t: "One address.", a: 0, b: few, accent: ["address"] },
            { t: "A few minutes.", a: few, b: every, accent: ["minutes"] },
            { t: "Everything you need to win the listing.", a: every, b: how, accent: ["listing"] },
            { t: "Here's how it works.", a: how, b: dur + 20, accent: ["works"] },
          ].map((h) => {
            const o = beat(h.a, h.b);
            if (o <= 0) return null;
            return (
              <div key={h.t} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", opacity: o }}>
                <Words text={h.t} at={h.a} stagger={2} accentWords={h.accent} accent={T.red} style={{ fontSize: h.t.length > 24 ? 84 : 110, fontWeight: 700, letterSpacing: "-0.05em", color: T.ink, justifyContent: "center" }} />
              </div>
            );
          })}
        </div>
        {/* The search pill: typed, sent, and the clock running. */}
        <div
          style={{
            position: "absolute",
            top: 470,
            width: 900,
            height: 92,
            background: T.card,
            border: `1px solid ${T.border}`,
            boxShadow: "0 40px 80px -36px rgba(22,22,20,0.35)",
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "0 14px 0 26px",
            opacity: io(frame, 6, 18) * (1 - outro),
            translate: `0 ${(1 - io(frame, 6, 22)) * 30 + outro * -20}px`,
            scale: String(1 - outro * 0.06),
          }}
        >
          <MapPinIcon size={32} color={T.red} />
          <div style={{ flex: 1, fontSize: 32, color: T.ink }}>
            <Typed text={FULL_ADDRESS} at={14} per={1} />
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, color: T.sub, fontVariantNumeric: "tabular-nums", opacity: io(frame, few, few + 8) }}>
            {mm}:{ss}
          </div>
          <SubmitButton size={66} pressed={pressAt(frame, few - 2)} />
        </div>
        <div style={{ position: "absolute", top: 562, width: 900, height: 4, background: alpha(T.red, 0.12), opacity: io(frame, few, few + 6) * (1 - outro) }}>
          <div style={{ height: "100%", width: `${io(frame, few, every - 6) * 100}%`, background: T.red }} />
        </div>
        {/* Every tab, landing around the search. */}
        <div style={{ position: "absolute", top: 640, width: 1500, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14, opacity: 1 - outro }}>
          {AGENT_TABS.map((t, i) => {
            const s = pop(frame, every + 6 + i * 2.5, 13);
            const Icon = t.icon;
            const a = accentOf(t.id);
            return (
              <div key={t.id} style={{ opacity: Math.min(1, s * 1.5), scale: String(0.5 + 0.5 * s), translate: `0 ${(1 - s) * 40}px`, display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", background: T.card, border: `1px solid ${T.border}`, fontSize: 22, fontWeight: 600, color: T.ink }}>
                <div style={{ width: 34, height: 34, background: alpha(a, 0.12), display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon size={19} color={a} />
                </div>
                {t.label}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <Sfx at={few - 2} name="mouse-click" volume={0.3} />
      {AGENT_TABS.map((t, i) => (i % 3 === 0 ? <Sfx key={t.id} at={every + 6 + i * 2.5} name="snapchat-notification" volume={0.07} /> : null))}
      <Sfx at={how - 6} name="whoosh" volume={0.25} />
    </SceneShell>
  );
}

// --- 01 · Create a report ---------------------------------------------------------------------

const SUGGEST = [FULL_ADDRESS, "42 Willow Harbour Ct, Maple Cove, ON", "420 Willow Harbour Ln, Maple Cove, ON"];
/** What gets typed before the suggestion is picked. */
const PARTIAL = "42 Willow Harb";
const BUILD = [
  ["amenities", "Amenities"],
  ["commute", "Commute"],
  ["schools", "Schools"],
  ["safety", "Safety"],
  ["neighbourhood", "Neighbourhood"],
  ["upside", "Upside"],
  ["marketing", "Marketing & Playbook"],
] as const;

export function CreateScene() {
  const id = "create";
  const type = wordFrame(id, "type", 81);
  const list = wordFrame(id, "list", 133);
  const enter = wordFrame(id, "enter", 159);
  const builds = wordFrame(id, "builds", 197);
  const { frame } = useLocal();
  const clickInput = type - 6;
  const typedEnd = type + 2 + PARTIAL.length * 2;
  const suggO = io(frame, typedEnd - 6, typedEnd + 4) * (1 - io(frame, list + 2, list + 8));
  const picked = frame >= list + 1;
  const building = io(frame, enter + 10, enter + 24);
  const inputY = SEARCH.y + 32;
  const submit = { x: SEARCH.x + 716, y: inputY };
  const sugg0 = { x: SEARCH.x + 220, y: SEARCH.y + 76 + 8 + 26 };
  return (
    <HowtoScene chapter={{ n: 1, title: "Create an analysis" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: 570, s: 1.0 },
          { at: clickInput, x: SEARCH.x + 380, y: SEARCH.y + 40, s: 1.55, dur: 50 },
          { at: list - 10, x: SEARCH.x + 380, y: SEARCH.y + 90, s: 1.5, dur: 24 },
          { at: builds + 4, x: 1100, y: 570, s: 1.1, dur: 40 },
        ]}
      >
        <AppWindow url="areaview.co/dashboard">
          <Sidebar />
          <div style={{ position: "absolute", left: 280, right: 0, top: 0, bottom: 0, opacity: 1 - building }}>
            <div style={{ position: "absolute", left: -280, top: 0 }}>
              <DashboardSearch>
                <AddressRow submit={<SubmitButton size={56} pressed={pressAt(frame, enter)} />}>
                  {picked ? FULL_ADDRESS : frame >= clickInput ? <Typed text={PARTIAL} at={type + 2} per={2} /> : null}
                </AddressRow>
              </DashboardSearch>
              {suggO > 0 && (
                <div style={{ position: "absolute", left: SEARCH.x - WIN.x, top: SEARCH.y - TOP + 76, width: SEARCH.w, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 30px 60px -24px rgba(22,22,20,0.3)", padding: 8, opacity: suggO, translate: `0 ${(1 - suggO) * -8}px` }}>
                  {SUGGEST.map((s, i) => (
                    <div key={s} style={{ height: 52, display: "flex", alignItems: "center", gap: 12, padding: "0 14px", fontSize: 19, background: i === 0 && frame > list - 12 ? alpha(T.ink, 0.06) : undefined }}>
                      <MapPinIcon size={18} color={T.sub} />
                      <span>
                        <b style={{ fontWeight: 650 }}>{s.split(",")[0]}</b>
                        <span style={{ color: T.sub }}>,{s.split(",").slice(1).join(",")}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {building > 0 && <BuildCard at={enter + 14} />}
        </AppWindow>
        <Cursor
          appear={clickInput - 30}
          stops={[
            { at: clickInput - 30, x: SEARCH.x + 500, y: SEARCH.y + 220 },
            { at: clickInput, x: SEARCH.x + 300, y: inputY, dur: 26 },
            { at: list - 1, x: sugg0.x, y: sugg0.y, dur: 20 },
            { at: enter - 1, x: submit.x, y: submit.y, dur: 18 },
            { at: enter + 40, x: submit.x + 120, y: submit.y + 260, dur: 30 },
          ]}
          clicks={[clickInput, list, enter]}
          hideAt={enter + 30}
        />
      </Camera>
      <Sfx at={enter + 12} name="whoosh" volume={0.2} />
    </HowtoScene>
  );
}

/** "Building your report": each section ticks off as it lands. */
function BuildCard({ at }: { at: number }) {
  const { frame } = useLocal();
  const step = 13;
  const done = BUILD.map((_, i) => at + 24 + i * step);
  const progress = io(frame, at, done[done.length - 1], 0.08, 1);
  return (
    <div style={{ position: "absolute", left: 280, right: 0, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: io(frame, at - 4, at + 10) }}>
      <div style={{ width: 700, background: T.card, border: `1px solid ${T.border}`, padding: 34, boxShadow: "0 40px 80px -40px rgba(22,22,20,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: 600, color: T.red, letterSpacing: "0.06em" }}>
          <SearchIcon size={16} /> BUILDING YOUR ANALYSIS
        </div>
        <div style={{ marginTop: 8, fontSize: 32, fontWeight: 650, letterSpacing: "-0.03em" }}>{ADDRESS}</div>
        <div style={{ marginTop: 18, height: 6, background: alpha(T.red, 0.1) }}>
          <div style={{ height: "100%", width: `${progress * 100}%`, background: T.red }} />
        </div>
        <div style={{ marginTop: 22, display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 16, columnGap: 30 }}>
          {BUILD.map(([key, label], i) => (
            <In key={key} at={at + 4 + i * 2} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 19 }}>
              <Progress done={done[i]} color={accentOf(key)} />
              <span style={{ color: frame >= done[i] ? T.ink : T.sub }}>{label}</span>
            </In>
          ))}
        </div>
      </div>
      {done.map((d) => (
        <Sfx key={d} at={d} name="mouse-click" volume={0.1} />
      ))}
    </div>
  );
}

// --- Closing card -----------------------------------------------------------------------------

export function CtaScene() {
  const id = "cta";
  const area = wordFrame(id, "areaview", 29);
  const free = wordFrame(id, "free", 84);
  const url = wordFrame(id, "areaview", 110, 1);
  const { frame } = useLocal();
  return (
    <SceneShell exit={14}>
      <Backdrop glowAt="50% 45%" />
      <AbsoluteFill style={{ fontFamily, alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, translate: `0 ${(1 - io(frame, 0, 30)) * 20}px` }}>
          <BrandMark size={150} at={4} />
          <div style={{ opacity: io(frame, area - 6, area + 10), fontSize: 150, fontWeight: 700, letterSpacing: "-0.06em", color: T.ink }}>Areaview</div>
        </div>
        <Words text="Know if a property is worth your time." at={area + 12} stagger={2} accentWords={["time"]} accent={T.red} style={{ marginTop: 26, fontSize: 52, fontWeight: 600, letterSpacing: "-0.035em", color: T.ink, justifyContent: "center" }} />
        <div style={{ marginTop: 60, display: "flex", alignItems: "center", gap: 18 }}>
          <In at={free - 10}>
            <div style={{ height: 76, padding: "0 30px", border: `1px solid ${T.border}`, background: T.card, display: "flex", alignItems: "center", fontSize: 30, fontWeight: 600, color: T.ink }}>Your first analysis is free</div>
          </In>
          <In at={url - 4}>
            <div style={{ height: 76, padding: "0 34px", background: T.red, display: "flex", alignItems: "center", fontSize: 32, fontWeight: 700, color: "#fff", letterSpacing: "-0.01em" }}>areaview.co</div>
          </In>
        </div>
      </AbsoluteFill>
      <Sfx at={url - 2} name="ding" volume={0.25} />
    </SceneShell>
  );
}
