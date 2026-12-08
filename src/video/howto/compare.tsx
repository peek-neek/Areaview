import { ArrowUpDownIcon, CrownIcon, GitCompareArrowsIcon } from "lucide-react";
import { ADDRESS, AddressRow, AppWindow, COMPARE_TAB, DashboardSearch, In, OTHER, SEARCH, Sidebar, TOP, WIN } from "./app";
import { wordFrame } from "./timeline";
import { alpha, Camera, Cursor, HowtoScene, io, pressAt, Sfx, SubmitButton, T, Typed, useLocal } from "./ui";
import { ACCENT } from "../launch/kit";

// --- 09 · Compare ---------------------------------------------------------------------------

const ROWS: { tab: number; label: string; a: string; b: string; win: "a" | "b" }[] = [
  { tab: 0, label: "Sell / rent / buy", a: "Easy, 4 of 5", b: "Fair, 3 of 5", win: "a" },
  { tab: 0, label: "List price", a: "$1,349,000", b: "$1,289,000", win: "b" },
  { tab: 0, label: "Groceries", a: "6 min walk", b: "14 min walk", win: "a" },
  { tab: 0, label: "Nearest GO train", a: "5 min drive", b: "9 min drive", win: "a" },
  { tab: 0, label: "Crime severity", a: "32.4", b: "41.0", win: "a" },
  { tab: 1, label: "Grocery stores", a: "4 within 15 min", b: "2 within 15 min", win: "a" },
  { tab: 1, label: "Parks", a: "Harbour Green Park, 2 min", b: "Juniper Park, 1 min", win: "b" },
  { tab: 1, label: "Cafés", a: "9 within 15 min", b: "3 within 15 min", win: "a" },
  { tab: 1, label: "Gyms", a: "11 min walk", b: "7 min walk", win: "b" },
  { tab: 1, label: "Pharmacies", a: "8 min walk", b: "3 min walk", win: "b" },
  { tab: 2, label: "Downtown, rush hour", a: "38 min by car", b: "44 min by car", win: "a" },
  { tab: 2, label: "Pearson airport", a: "29 min by car", b: "27 min by car", win: "b" },
  { tab: 2, label: "Bus stops", a: "3 within 5 min", b: "1 within 5 min", win: "a" },
  { tab: 2, label: "GO station", a: "Maple Cove GO", b: "Juniper Hill GO", win: "a" },
  { tab: 2, label: "Walk to transit", a: "2 min", b: "6 min", win: "a" },
];
const CMP_TABS = [
  { label: "Overview", color: T.red },
  { label: "Amenities", color: ACCENT.amenities },
  { label: "Commute", color: ACCENT.commute },
  { label: "Schools", color: ACCENT.schools },
  { label: "Safety", color: ACCENT.safety },
  { label: "Neighbourhood", color: ACCENT.neighbourhood },
  { label: "Upside", color: ACCENT.upside },
];
const CT_W = 150;

function Comparison({ at, tabSteps }: { at: number; tabSteps: number[] }) {
  const { frame } = useLocal();
  const tab = tabSteps.reduce((t, f, i) => (frame >= f ? i + 1 : t), 0);
  const slide = tabSteps.reduce((x, f) => x + io(frame, f, f + 12), 0);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: io(frame, at, at + 12) }}>
      <div style={{ position: "absolute", left: 48, top: 30, display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 650, letterSpacing: "-0.035em" }}>
        <GitCompareArrowsIcon size={30} color={T.red} />
        {ADDRESS} <span style={{ color: T.faint, fontWeight: 500 }}>vs</span> {OTHER}
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 100, height: 52, display: "flex", borderBottom: `1px solid ${T.border}` }}>
        {CMP_TABS.map((t, i) => (
          <div key={t.label} style={{ width: CT_W, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: i === tab ? 650 : 500, color: i === tab ? t.color : T.sub }}>
            {t.label}
          </div>
        ))}
        <div style={{ position: "absolute", bottom: -2, height: 3, left: slide * CT_W + 12, width: CT_W - 24, background: CMP_TABS[Math.round(slide)].color }} />
      </div>
      {/* Column heads */}
      <div style={{ position: "absolute", left: 48, right: 48, top: 180, display: "grid", gridTemplateColumns: "320px 1fr 1fr", gap: 14 }}>
        <div />
        {[
          ["A", ADDRESS, T.red],
          ["B", OTHER, "#2563eb"],
        ].map(([k, n, c], i) => (
          <In key={k} at={at + 6 + i * 4}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", background: T.card, border: `1px solid ${T.border}`, borderTop: `3px solid ${c}` }}>
              <div style={{ width: 30, height: 30, background: c, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16 }}>{k}</div>
              <div style={{ fontSize: 21, fontWeight: 650 }}>{n}</div>
            </div>
          </In>
        ))}
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 260 }}>
        {ROWS.filter((r) => r.tab === tab).map((r, i) => {
          const start = tab === 0 ? at + 14 + i * 6 : tabSteps[tab - 1] + 4 + i * 2;
          return (
            <In key={`${tab}-${r.label}`} at={start}>
              <div style={{ display: "grid", gridTemplateColumns: "320px 1fr 1fr", gap: 14, borderBottom: `1px solid ${T.border}`, height: 62, alignItems: "center", fontSize: 19 }}>
                <div style={{ color: T.sub, fontWeight: 550 }}>{r.label}</div>
                {(["a", "b"] as const).map((k) => {
                  const win = r.win === k;
                  return (
                    <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 18px", fontWeight: win ? 650 : 450, color: win ? T.ink : T.sub }}>
                      {r[k]}
                      {win && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, fontWeight: 650, padding: "3px 8px", background: alpha("#16a34a", 0.12), color: "#15803d" }}>
                          <CrownIcon size={13} /> Better
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </In>
          );
        })}
      </div>
    </div>
  );
}

export function CompareScene() {
  const id = "compare";
  const sw = wordFrame(id, "compare", 106);
  const enter = wordFrame(id, "enter", 130);
  const see = wordFrame(id, "see", 163);
  const tab1 = wordFrame(id, "tab", 218);
  const tab2 = wordFrame(id, "tab", 226, 1);
  const { frame } = useLocal();
  const modePick = io(frame, sw + 1, sw + 10);
  const typeA = enter;
  const typeB = enter + 14;
  const submitAt = see - 12;
  const result = see - 4;
  const dash = 1 - io(frame, result - 6, result + 4);
  const rowsOpen = io(frame, sw + 2, sw + 14);
  const submit = { x: SEARCH.x + 716, y: SEARCH.y + 32 + 33 };
  const t1 = tab1 + 4;
  const t2 = Math.max(tab2 + 4, t1 + 22);
  return (
    <HowtoScene chapter={{ n: 9, title: "Compare two homes" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: 570, s: 1.0 },
          { at: sw - 4, x: SEARCH.x + 330, y: SEARCH.y + 10, s: 1.55, dur: 46 },
          { at: result + 20, x: 960, y: 520, s: 1.12, dur: 36 },
        ]}
      >
        <AppWindow url={frame < result ? "areaview.co/dashboard" : "areaview.co/compare/42-willow-harbour-vs-17-juniper-hollow"}>
          {dash > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: dash }}>
              <Sidebar />
              <DashboardSearch
                modePick={modePick}
                compareFields={
                  <div style={{ position: "relative" }}>
                    <AddressRow placeholder="First property address" h={64 - 0 * rowsOpen}>
                      {frame >= typeA - 6 && <Typed text={`${ADDRESS}, Maple Cove`} at={typeA} per={0.7} caret={frame < typeB - 4} />}
                    </AddressRow>
                    <div style={{ height: 66 * rowsOpen, overflow: "hidden", borderTop: rowsOpen > 0 ? `1px solid ${T.border}` : undefined, opacity: rowsOpen }}>
                      <AddressRow placeholder="Second property address" submit={<SubmitButton size={56} pressed={pressAt(frame, submitAt)} />}>
                        {frame >= typeB - 4 && <Typed text={`${OTHER}, Maple Cove`} at={typeB} per={0.7} />}
                      </AddressRow>
                    </div>
                    {rowsOpen > 0.5 && (
                      <div style={{ position: "absolute", right: 90, top: 50, width: 32, height: 32, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <ArrowUpDownIcon size={16} color={T.sub} />
                      </div>
                    )}
                  </div>
                }
              />
            </div>
          )}
          {frame >= result - 2 && <Comparison at={result} tabSteps={[t1, t2]} />}
        </AppWindow>
        <Cursor
          appear={sw - 40}
          stops={[
            { at: sw - 40, x: COMPARE_TAB.x + 200, y: COMPARE_TAB.y + 200 },
            { at: sw - 1, x: COMPARE_TAB.x, y: COMPARE_TAB.y, dur: 30 },
            { at: typeA - 4, x: SEARCH.x + 300, y: SEARCH.y + 32, dur: 18 },
            { at: submitAt - 1, x: submit.x, y: submit.y, dur: 18 },
            { at: t1 - 1, x: WIN.x + 48 + CT_W * 1.5, y: TOP + 126, dur: 30 },
            { at: t2 - 1, x: WIN.x + 48 + CT_W * 2.5, y: TOP + 126, dur: 14 },
          ]}
          clicks={[sw, typeA - 4, submitAt, t1, t2]}
        />
      </Camera>
      <Sfx at={result} name="whoosh" volume={0.2} />
    </HowtoScene>
  );
}
