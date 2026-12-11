import {
  ArrowRightIcon,
  BotIcon,
  CheckIcon,
  CopyIcon,
  DatabaseIcon,
  FileTextIcon,
  GitCompareArrowsIcon,
  GlobeIcon,
  LinkIcon,
  MapIcon,
  MessageCircleIcon,
  PlugIcon,
  SendIcon,
  Share2Icon,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AbsoluteFill, Easing, Img, staticFile } from "remotion";
import { ACCENT, alpha, Backdrop, BrandMark, C, Card, Chip, IconTile, io, pop, SceneShell, Sfx, useLocal, Words } from "../kit";
import { AGENT_TABS } from "../tabs";
import { wordFrame } from "../timeline";

/** Header for the non-tab chapters: an icon chip and a big headline. */
function Chapter({
  icon,
  label,
  accent,
  title,
  accentWords = [],
  dark = false,
  children,
}: {
  icon: LucideIcon;
  label: string;
  accent: string;
  title: string;
  accentWords?: string[];
  dark?: boolean;
  children: ReactNode;
}) {
  const { frame } = useLocal();
  return (
    <SceneShell>
      <Backdrop dark={dark} glow={accent} glowAt="50% 70%" />
      <AbsoluteFill style={{ alignItems: "center", top: 90 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: io(frame, 0, 12), translate: `0 ${(1 - io(frame, 0, 16)) * -20}px` }}>
          <IconTile icon={icon} accent={accent} size={52} solid />
          <div style={{ fontSize: 30, fontWeight: 700, color: accent }}>{label}</div>
        </div>
        <Words
          text={title}
          at={4}
          accentWords={accentWords}
          accent={accent}
          color={dark ? "#fff" : C.ink}
          style={{ marginTop: 22, fontSize: 84, fontWeight: 780, letterSpacing: "-0.05em", justifyContent: "center", textAlign: "center", maxWidth: 1600 }}
        />
      </AbsoluteFill>
      {children}
    </SceneShell>
  );
}

// --- Share --------------------------------------------------------------------------

const SHARE_ON = new Set(["overview", "amenities", "commute", "schools", "safety", "neighbourhood", "upside", "calculators"]);

export function ShareScene() {
  const { frame } = useLocal();
  const accent = "#155dfc";
  const send = wordFrame("share", "Send", 53);
  const choose = wordFrame("share", "choose", 98);
  const tabs = AGENT_TABS.filter((t) => t.id !== "leads");
  return (
    <Chapter icon={Share2Icon} label="Share" accent={accent} title="Share a live, view-only link." accentWords={["view-only"]}>
      <AbsoluteFill style={{ top: 350, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 30 }}>
          <div style={{ opacity: io(frame, send - 8, send + 6), translate: `0 ${(1 - io(frame, send - 8, send + 14)) * 50}px` }}>
            <Card style={{ width: 640, padding: 32 }}>
              <div style={{ fontSize: 26, fontWeight: 750 }}>Share analysis</div>
              <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 12, border: `1px solid ${C.border}`, borderRadius: 16, padding: "14px 16px" }}>
                <LinkIcon size={24} color={C.muted} />
                <div style={{ flex: 1, fontSize: 22, color: C.ink, fontWeight: 500 }}>areaview.co/share/k7Qm2x…</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: accent, color: "#fff", borderRadius: 12, padding: "10px 16px", fontSize: 20, fontWeight: 700, scale: String(1 - 0.08 * io(frame, send + 16, send + 20) + 0.08 * io(frame, send + 20, send + 28)) }}>
                  {frame > send + 20 ? <CheckIcon size={20} color="#fff" strokeWidth={3} /> : <CopyIcon size={20} color="#fff" />}
                  {frame > send + 20 ? "Copied" : "Copy link"}
                </div>
              </div>
              <div style={{ marginTop: 22, fontSize: 20, fontWeight: 650, color: C.muted }}>Who can open it</div>
              <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
                <Chip accent={accent} filled size={20}>Anyone with the link</Chip>
                <Chip accent={C.muted} size={20}>Only these emails</Chip>
              </div>
            </Card>
          </div>
          <div style={{ opacity: io(frame, choose - 10, choose + 4), translate: `0 ${(1 - io(frame, choose - 10, choose + 12)) * 50}px` }}>
            <Card style={{ width: 520, padding: 28 }}>
              <div style={{ fontSize: 24, fontWeight: 750, marginBottom: 10 }}>Tabs your client sees</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 20 }}>
                {tabs.map((t, i) => {
                  const on = SHARE_ON.has(t.id) && frame > choose + i * 3;
                  return (
                    <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", fontSize: 19, fontWeight: 600 }}>
                      <div style={{ width: 44, height: 26, borderRadius: 999, background: on ? ACCENT[t.id] : alpha(C.ink, 0.12), position: "relative" }}>
                        <div style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: 999, background: "#fff" }} />
                      </div>
                      <span style={{ color: on ? C.ink : C.muted }}>{t.label}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      </AbsoluteFill>
      <Sfx at={send + 18} name="mouse-click" volume={0.3} />
      {tabs.map((t, i) => (SHARE_ON.has(t.id) ? <Sfx key={t.id} at={choose + i * 3} name="switch" volume={0.09} /> : null))}
    </Chapter>
  );
}

// --- PDF ------------------------------------------------------------------------------

export function PdfScene() {
  const { frame } = useLocal();
  const accent = C.red;
  const branded = wordFrame("pdf", "branded", 43);
  const logo = wordFrame("pdf", "logo", 78);
  const pages = [
    { title: "Cover", r: -14, x: -520 },
    { title: "Snapshot", r: -5, x: -175 },
    { title: "Amenities", r: 5, x: 175 },
    { title: "Safety", r: 14, x: 520 },
  ];
  return (
    <Chapter icon={FileTextIcon} label="PDF" accent={accent} title="A branded PDF, with your name on it." accentWords={["branded"]}>
      <AbsoluteFill style={{ top: 360, alignItems: "center" }}>
        <div style={{ position: "relative", width: 10, height: 600 }}>
          {pages.map((p, i) => {
            const fan = io(frame, branded - 10 + i * 4, branded + 20 + i * 4, 0, 1, Easing.out(Easing.back(1.2)));
            return (
              <div key={p.title} style={{ position: "absolute", left: -170, top: 0, translate: `${p.x * fan}px ${Math.abs(p.r) * fan * 2.4}px`, rotate: `${p.r * fan}deg`, zIndex: i === 0 ? 4 : 4 - i }}>
                <div style={{ width: 340, height: 460, background: "#fff", borderRadius: 14, boxShadow: "0 40px 80px -30px rgba(22,22,20,0.35)", border: `1px solid ${C.border}`, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                  {i === 0 ? (
                    <>
                      <Img src={staticFile("images/report-cover-home.jpg")} style={{ width: "100%", height: 230, objectFit: "cover" }} />
                      <div style={{ padding: 18 }}>
                        <div style={{ fontSize: 13, color: C.muted, fontWeight: 600 }}>PROPERTY ANALYSIS</div>
                        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 4 }}>42 Willow Harbour Ln</div>
                        <div style={{ fontSize: 15, color: C.muted }}>Maple Cove, ON</div>
                      </div>
                    </>
                  ) : (
                    <div style={{ padding: 20, flex: 1 }}>
                      <div style={{ fontSize: 20, fontWeight: 800 }}>{p.title}</div>
                      <div style={{ marginTop: 14, height: 120, borderRadius: 10, background: alpha(i === 2 ? "#155dfc" : i === 3 ? "#16a34a" : C.red, 0.12) }} />
                      {[1, 0.8, 0.9, 0.6, 0.85].map((x, j) => (
                        <div key={j} style={{ marginTop: 12, height: 9, width: `${x * 100}%`, borderRadius: 5, background: alpha(C.ink, 0.1) }} />
                      ))}
                    </div>
                  )}
                  <div style={{ marginTop: "auto", borderTop: `1px solid ${C.border}`, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, background: alpha(accent, 0.04 + 0.06 * io(frame, logo, logo + 10)) }}>
                    <div style={{ width: 30, height: 30, borderRadius: 999, background: io(frame, logo, logo + 10) > 0.5 ? C.ink : alpha(C.ink, 0.1), color: "#fff", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>JD</div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>Jordan Diaz · Northcove Realty</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {pages.map((_, i) => (
        <Sfx key={i} at={branded - 10 + i * 4} name="page-turn" volume={0.25} />
      ))}
    </Chapter>
  );
}

// --- Compare ---------------------------------------------------------------------------

const ROWS = [
  { label: "Groceries", a: "4 min walk", b: "11 min walk", win: "a" },
  { label: "Commute downtown", a: "34 min", b: "41 min", win: "a" },
  { label: "Best school (EQAO)", a: "82%", b: "86%", win: "b" },
  { label: "Crime vs province", a: "41% lower", b: "18% lower", win: "a" },
  { label: "Sell / rent / buy", a: "4 · Easy", b: "3 · Moderate", win: "a" },
];

export function CompareScene() {
  const { frame } = useLocal();
  const accent = "#0f766e";
  const two = wordFrame("compare", "two", 41);
  const tab = wordFrame("compare", "tab", 111);
  return (
    <Chapter icon={GitCompareArrowsIcon} label="Compare" accent={accent} title="Any two properties, side by side." accentWords={["side", "by"]}>
      <AbsoluteFill style={{ top: 340, alignItems: "center" }}>
        <Card style={{ width: 1300, padding: 0, opacity: io(frame, two - 14, two), translate: `0 ${(1 - io(frame, two - 14, two + 8)) * 50}px` }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr", borderBottom: `1px solid ${C.border}` }}>
            <div style={{ padding: "22px 30px", fontSize: 22, color: C.muted, fontWeight: 600 }}>Tab by tab</div>
            {["42 Willow Harbour Ln", "17 Juniper Hollow Cres"].map((t, i) => (
              <div key={t} style={{ padding: "22px 30px", fontSize: 26, fontWeight: 750, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: i === 0 ? C.red : C.ink, color: "#fff", fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{i === 0 ? "A" : "B"}</div>
                {t}
              </div>
            ))}
          </div>
          {ROWS.map((r, i) => {
            const at = two + 6 + i * 8;
            const p = io(frame, at, at + 12);
            return (
              <div key={r.label} style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr", borderBottom: i < ROWS.length - 1 ? `1px solid ${C.border}` : undefined, opacity: p, translate: `${(1 - p) * 30}px 0` }}>
                <div style={{ padding: "18px 30px", fontSize: 23, fontWeight: 650 }}>{r.label}</div>
                {(["a", "b"] as const).map((k) => {
                  const win = r.win === k && frame > tab - 6;
                  return (
                    <div key={k} style={{ padding: "18px 30px", fontSize: 24, fontWeight: win ? 800 : 600, color: win ? accent : C.ink, display: "flex", alignItems: "center", gap: 10, background: win ? alpha(accent, 0.07) : undefined }}>
                      {r[k]} {win && <CheckIcon size={22} color={accent} strokeWidth={3} />}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </Card>
      </AbsoluteFill>
      <Sfx at={tab - 6} name="ding" volume={0.2} />
    </Chapter>
  );
}

// --- Chat --------------------------------------------------------------------------------

const QUESTION = "Is there an off-leash dog park within walking distance?";
const ANSWER = "Yes. Coronation Park’s off-leash area is a 9-minute walk (750 m) south, by the lake. Two more dog parks are under 2 km away.";

export function ChatScene() {
  const { frame } = useLocal();
  const accent = "#c026d3";
  const ask = wordFrame("chat", "asks", 28);
  const aiChat = wordFrame("chat", "AI", 119);
  const works = wordFrame("chat", "works", 180);
  const qTyped = Math.floor(io(frame, ask, ask + 40, 0, QUESTION.length, (t) => t));
  const aTyped = Math.floor(io(frame, aiChat - 6, aiChat + 40, 0, ANSWER.length, (t) => t));
  return (
    <Chapter icon={MessageCircleIcon} label="AI chat" accent={accent} title="Ask anything the analysis doesn’t cover." accentWords={["anything"]}>
      <AbsoluteFill style={{ top: 340, alignItems: "center" }}>
        <Card style={{ width: 1100, padding: 34, opacity: io(frame, ask - 14, ask) }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <div style={{ maxWidth: 720, background: C.ink, color: "#fff", borderRadius: 24, borderBottomRightRadius: 6, padding: "18px 24px", fontSize: 26, fontWeight: 550, lineHeight: 1.35 }}>
              {QUESTION.slice(0, qTyped)}
              {qTyped < QUESTION.length && <span style={{ opacity: 0.6 }}>|</span>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 24, opacity: io(frame, aiChat - 12, aiChat - 4) }}>
            <IconTile icon={BotIcon} accent={accent} size={52} solid />
            <div style={{ maxWidth: 820, background: alpha(accent, 0.08), borderRadius: 24, borderTopLeftRadius: 6, padding: "18px 24px", fontSize: 26, lineHeight: 1.4, color: C.ink }}>
              {aTyped === 0 ? <span style={{ color: C.muted }}>• • •</span> : ANSWER.slice(0, aTyped)}
            </div>
          </div>
          <div style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 12, border: `1px solid ${C.border}`, borderRadius: 999, padding: "12px 14px 12px 24px", fontSize: 22, color: C.muted }}>
            <span style={{ flex: 1 }}>Ask about this property…</span>
            <div style={{ width: 46, height: 46, borderRadius: 999, background: accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <SendIcon size={22} color="#fff" />
            </div>
          </div>
        </Card>
        <div style={{ marginTop: 34, display: "flex", gap: 16, alignItems: "center" }}>
          {["Works in ChatGPT", "Works in Claude", "Any MCP client"].map((t, i) => {
            const s = pop(frame, works + i * 8);
            return (
              <div key={t} style={{ opacity: Math.min(1, s * 1.5), scale: String(0.6 + 0.4 * s) }}>
                <Chip accent={i < 2 ? C.ink : accent} filled={i < 2} size={26}>
                  <PlugIcon size={24} /> {t}
                </Chip>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {Array.from({ length: 8 }, (_, i) => (
        <Sfx key={i} at={ask + i * 5} name="mouse-click" volume={0.1} />
      ))}
      <Sfx at={aiChat - 8} name="switch" volume={0.2} />
    </Chapter>
  );
}

// --- Coverage ------------------------------------------------------------------------------

const PROVINCES = ["BC", "AB", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL", "YT", "NT", "NU"];
const SOURCES = [
  "Statistics Canada",
  "Google Maps Platform",
  "EQAO",
  "Ontario Builds",
  "Infrastructure Canada",
  "Transport Canada",
  "Conservation authorities",
  "Municipal open data",
  "Toronto Police open data",
  "BC Major Projects",
  "Alberta Major Projects",
];

export function CoverageScene() {
  const { frame } = useLocal();
  const accent = C.red;
  const province = wordFrame("coverage", "province", 40);
  const sources = wordFrame("coverage", "sources", 117);
  const traceable = wordFrame("coverage", "traceable", 170);
  return (
    <Chapter icon={GlobeIcon} label="Coverage" accent={accent} title="Built for every province and territory." accentWords={["every"]}>
      <AbsoluteFill style={{ top: 360, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 14 }}>
          {PROVINCES.map((p, i) => {
            const s = pop(frame, province - 10 + i * 3);
            return (
              <div key={p} style={{ width: 96, height: 96, borderRadius: 24, background: i === 4 ? C.red : "#fff", color: i === 4 ? "#fff" : C.ink, border: `1px solid ${C.border}`, boxShadow: "0 20px 40px -24px rgba(22,22,20,0.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 800, scale: String(0.4 + 0.6 * s), opacity: Math.min(1, s * 1.5) }}>
                {p}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 60, width: 1920, overflow: "hidden", opacity: io(frame, sources - 30, sources - 10) }}>
          {[0, 1].map((row) => (
            <div key={row} style={{ display: "flex", gap: 16, marginTop: row ? 16 : 0, translate: `${(row ? -1 : 1) * (frame * 2.2) - (row ? 0 : 600)}px 0`, width: "max-content" }}>
              {[...SOURCES, ...SOURCES].slice(row * 5, row * 5 + 16).map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 999, padding: "14px 24px", fontSize: 24, fontWeight: 650, whiteSpace: "nowrap" }}>
                  <DatabaseIcon size={22} color={C.muted} /> {s}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 50, display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 700, opacity: io(frame, traceable - 14, traceable) }}>
          <MapIcon size={34} color={accent} /> Every figure shows its source.
        </div>
      </AbsoluteFill>
    </Chapter>
  );
}

// --- Closing card -------------------------------------------------------------------------

export function CtaScene() {
  const { frame } = useLocal();
  const know = wordFrame("cta", "Know", 41);
  const free = wordFrame("cta", "first", 111);
  const url = wordFrame("cta", "areaview", 163);
  const flash = 1 - io(frame, 0, 14);
  const glow = 0.5 + 0.5 * Math.sin(frame / 18);
  return (
    <SceneShell exit={20}>
      <Backdrop dark glow={C.red} glowAt="50% 45%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, scale: String(0.85 + 0.15 * pop(frame, 0, 14)) }}>
          <BrandMark size={150} at={0} dark />
          <Words text="Areaview" at={6} stagger={0} color="#fff" style={{ fontSize: 150, fontWeight: 780, letterSpacing: "-0.055em" }} />
        </div>
        <Words
          text="Know if a property is worth your time."
          at={know - 4}
          stagger={2}
          color="rgba(255,255,255,0.85)"
          accentWords={["worth", "your", "time"]}
          style={{ marginTop: 26, fontSize: 56, fontWeight: 650, letterSpacing: "-0.03em" }}
        />
        <div style={{ marginTop: 64, display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ scale: String(0.6 + 0.4 * pop(frame, free - 4)), opacity: io(frame, free - 4, free + 4) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, background: C.red, color: "#fff", borderRadius: 999, padding: "26px 44px", fontSize: 38, fontWeight: 750, boxShadow: `0 20px ${50 + glow * 30}px -10px ${alpha(C.red, 0.7)}` }}>
              Get your first analysis free <ArrowRightIcon size={36} color="#fff" strokeWidth={2.6} />
            </div>
          </div>
        </div>
        <div style={{ marginTop: 34, fontSize: 46, fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", opacity: io(frame, url - 6, url + 6), translate: `0 ${(1 - io(frame, url - 6, url + 12)) * 20}px` }}>
          areaview.co
        </div>
        <div style={{ marginTop: 18, fontSize: 24, color: "rgba(255,255,255,0.5)", fontWeight: 500, opacity: io(frame, url + 10, url + 24) }}>
          No card needed · Built for Canadian real estate agents
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.9 }} />
      <Sfx at={free - 2} name="ding" volume={0.2} />
    </SceneShell>
  );
}
