import {
  ArrowLeftRightIcon,
  BadgePercentIcon,
  BanknoteIcon,
  BellRingIcon,
  BuildingIcon,
  CalculatorIcon,
  CheckIcon,
  CoinsIcon,
  HandCoinsIcon,
  HomeIcon,
  KeyRoundIcon,
  LandmarkIcon,
  LockOpenIcon,
  PiggyBankIcon,
  ReceiptIcon,
  RefreshCwIcon,
  ScaleIcon,
  TrendingUpIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import { FeatureScene } from "../feature";
import { ACCENT, alpha, C, Card, Chip, Counter, IconTile, io, pop, Sfx, useLocal } from "../kit";
import { StylizedMap } from "../map";
import { wordFrame } from "../timeline";

// --- Neighbourhood ------------------------------------------------------------------

const HOUSING = [
  { label: "Detached", v: 0.46, color: "#b45309" },
  { label: "Semi", v: 0.08, color: "#d97706" },
  { label: "Town", v: 0.17, color: "#f59e0b" },
  { label: "Low-rise", v: 0.16, color: "#fbbf24" },
  { label: "High-rise", v: 0.13, color: "#fde68a" },
];

export function NeighbourhoodScene() {
  const { frame } = useLocal();
  const accent = ACCENT.neighbourhood;
  const n21 = wordFrame("neighbourhood", "21", 55);
  const age = wordFrame("neighbourhood", "Age", 121);
  const households = wordFrame("neighbourhood", "households", 139);
  const income = wordFrame("neighbourhood", "income", 162);
  const owners = wordFrame("neighbourhood", "owners", 189);
  const housing = wordFrame("neighbourhood", "housing", 234);
  const own = io(frame, owners, owners + 30) * 0.71;
  const R = 110;
  const circ = 2 * Math.PI * R;
  const tiles = [
    { label: "Median age", v: 42, fmt: (n: number) => Math.round(n).toString(), at: age },
    { label: "Avg household", v: 2.9, fmt: (n: number) => n.toFixed(1), at: households },
    { label: "Median household income", v: 128, fmt: (n: number) => `$${Math.round(n)}k`, at: income },
  ];
  return (
    <FeatureScene
      tab="neighbourhood"
      title="Who lives here, from the census."
      accentWords={["census."]}
      points={[
        { label: "21 census figures", at: n21 },
        { label: "Age, households & income", at: age },
        { label: "Owners vs renters · housing mix", at: owners },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <div style={{ position: "absolute", left: 0, top: 10, width: 980, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {tiles.map((t) => {
              const s = pop(frame, t.at);
              return (
                <div key={t.label} style={{ opacity: Math.min(1, s * 1.5), translate: `0 ${(1 - s) * 40}px` }}>
                  <Card style={{ padding: 26, height: 170 }}>
                    <div style={{ fontSize: 20, fontWeight: 600, color: C.muted }}>{t.label}</div>
                    <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: "-0.05em", color: accent, marginTop: 8 }}>
                      <Counter to={t.v} at={t.at} dur={24} format={t.fmt} />
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
          <Card style={{ position: "absolute", left: 0, top: 210, width: 420, height: 400, padding: 28, display: "flex", flexDirection: "column", alignItems: "center", opacity: io(frame, owners - 8, owners + 6) }}>
            <div style={{ alignSelf: "flex-start", fontSize: 24, fontWeight: 750 }}>Owners vs renters</div>
            <div style={{ position: "relative", marginTop: 16 }}>
              <svg width={260} height={260} viewBox="0 0 260 260" style={{ rotate: "-90deg" }}>
                <circle cx={130} cy={130} r={R} fill="none" stroke={alpha(accent, 0.15)} strokeWidth={34} />
                <circle cx={130} cy={130} r={R} fill="none" stroke={accent} strokeWidth={34} strokeDasharray={`${own * circ} ${circ}`} strokeLinecap="round" />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontSize: 60, fontWeight: 800, letterSpacing: "-0.05em" }}>{Math.round(own * 100)}%</div>
                <div style={{ fontSize: 20, color: C.muted, fontWeight: 600 }}>own their home</div>
              </div>
            </div>
          </Card>
          <Card style={{ position: "absolute", left: 440, top: 210, width: 540, height: 400, padding: 28, opacity: io(frame, housing - 10, housing + 4) }}>
            <div style={{ fontSize: 24, fontWeight: 750 }}>Housing mix</div>
            <div style={{ display: "flex", height: 54, borderRadius: 14, overflow: "hidden", marginTop: 26 }}>
              {HOUSING.map((h, i) => (
                <div key={h.label} style={{ width: `${h.v * 100 * io(frame, housing + i * 4, housing + i * 4 + 16)}%`, background: h.color }} />
              ))}
            </div>
            <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 12 }}>
              {HOUSING.map((h, i) => (
                <div key={h.label} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 21, fontWeight: 600, opacity: io(frame, housing + i * 4, housing + i * 4 + 10) }}>
                  <div style={{ width: 16, height: 16, borderRadius: 5, background: h.color }} />
                  <span style={{ flex: 1 }}>{h.label}</span>
                  <span style={{ fontWeight: 800 }}>{Math.round(h.v * 100)}%</span>
                </div>
              ))}
            </div>
          </Card>
          <div style={{ position: "absolute", left: 0, top: 640, width: 980, display: "flex", flexWrap: "wrap", gap: 10, opacity: io(frame, n21 + 4, n21 + 18) }}>
            {["Population", "Density", "Children", "Seniors", "Couples with kids", "Living alone", "University degree", "Renters"].map((l, i) => (
              <div key={l} style={{ opacity: io(frame, n21 + 4 + i * 3, n21 + 14 + i * 3) }}>
                <Chip accent={accent} size={20}>{l}</Chip>
              </div>
            ))}
          </div>
        </div>
      }
    />
  );
}

// --- Upside ---------------------------------------------------------------------------

const PROJECTS = [
  { letter: "A", label: "Transit", name: "GO station expansion", color: "#155dfc", x: 360, y: 290, word: "transit", fb: 82 },
  { letter: "B", label: "Schools", name: "New elementary school", color: "#7c3aed", x: 640, y: 250, word: "schools", fb: 119 },
  { letter: "C", label: "Health care", name: "Hospital wing", color: "#0891b2", x: 660, y: 470, word: "hospitals", fb: 141 },
  { letter: "D", label: "Recreation", name: "Waterfront park", color: "#16a34a", x: 350, y: 560, word: "parks", fb: 156 },
];
const APPS = [
  { n: "1", name: "6-storey condo", status: "In review", color: "#155dfc", word: "review", fb: 264, x: 560, y: 340 },
  { n: "2", name: "12 townhomes", status: "Approved", color: "#16a34a", word: "approved", fb: 296, x: 430, y: 470 },
  { n: "3", name: "Lot rezoning", status: "Under appeal", color: "#d97706", word: "appeal", fb: 318, x: 590, y: 600 },
];

export function UpsideScene() {
  const { frame } = useLocal();
  const coming = wordFrame("upside", "coming", 51);
  const dev = wordFrame("upside", "development", 214);
  return (
    <FeatureScene
      tab="upside"
      title="What’s being built nearby."
      accentWords={["built"]}
      points={[
        { label: "Transit, schools, hospitals, parks", at: wordFrame("upside", "transit", 82) },
        { label: "Development applications", at: dev },
        { label: "In review · Approved · Under appeal", at: wordFrame("upside", "review", 264) },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 0, top: 10, width: 600, height: 760 }}>
            <StylizedMap
              homeAt={coming - 20}
              zoom={[1.15, 1.25]}
              overlay={
              <>
                {PROJECTS.map((p) => {
                  const s = pop(frame, wordFrame("upside", p.word, p.fb) - 4, 10);
                  return (
                    <g key={p.letter} transform={`translate(${p.x} ${p.y}) scale(${s})`}>
                      <rect x={-20} y={-20} width={40} height={40} rx={10} fill={p.color} stroke="#fff" strokeWidth={4} />
                      <text y={8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#fff" fontFamily="Inter, sans-serif">{p.letter}</text>
                    </g>
                  );
                })}
                {APPS.map((a) => {
                  const s = pop(frame, wordFrame("upside", a.word, a.fb) - 6, 10);
                  return (
                    <g key={a.n} transform={`translate(${a.x} ${a.y}) scale(${s})`}>
                      <circle r={19} fill={a.color} stroke="#fff" strokeWidth={4} />
                      <text y={7} textAnchor="middle" fontSize={20} fontWeight={800} fill="#fff" fontFamily="Inter, sans-serif">{a.n}</text>
                    </g>
                  );
                })}
              </>
              }
            />
          </Card>
          <div style={{ position: "absolute", left: 620, top: 10, width: 370, display: "flex", flexDirection: "column", gap: 10 }}>
            {PROJECTS.map((p) => {
              const s = pop(frame, wordFrame("upside", p.word, p.fb) - 4);
              return (
                <div key={p.letter} style={{ opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * 50}px 0` }}>
                  <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 14, borderRadius: 20 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: p.color, color: "#fff", fontWeight: 800, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center" }}>{p.letter}</div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: p.color, textTransform: "uppercase", letterSpacing: "0.04em" }}>{p.label}</div>
                      <div style={{ fontSize: 21, fontWeight: 650 }}>{p.name}</div>
                    </div>
                  </Card>
                </div>
              );
            })}
            {APPS.map((a) => {
              const s = pop(frame, wordFrame("upside", a.word, a.fb) - 6);
              return (
                <div key={a.n} style={{ opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * 50}px 0` }}>
                  <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 14, borderRadius: 20 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 999, background: a.color, color: "#fff", fontWeight: 800, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.n}</div>
                    <div style={{ flex: 1, fontSize: 20, fontWeight: 650 }}>{a.name}</div>
                    <Chip accent={a.color} size={16}>{a.status}</Chip>
                  </Card>
                </div>
              );
            })}
          </div>
          {[...PROJECTS, ...APPS].map((p) => (
            <Sfx key={p.name} at={wordFrame("upside", p.word, p.fb) - 5} name="mouse-click" volume={0.15} />
          ))}
        </div>
      }
    />
  );
}

// --- Calculators ---------------------------------------------------------------------

const CALCS: { label: string; icon: LucideIcon; word?: string; fb?: number }[] = [
  { label: "Mortgage", icon: HomeIcon, word: "Mortgage", fb: 131 },
  { label: "Affordability", icon: WalletIcon, word: "affordability", fb: 150 },
  { label: "Closing costs", icon: ReceiptIcon, word: "closing", fb: 172 },
  { label: "Land transfer tax", icon: LandmarkIcon, word: "land", fb: 205 },
  { label: "Rent vs buy", icon: ScaleIcon, word: "rent", fb: 245 },
  { label: "Rental cash flow", icon: TrendingUpIcon, word: "rental", fb: 281 },
  { label: "Seller net sheet", icon: HandCoinsIcon, word: "seller", fb: 310 },
  { label: "Commission", icon: BadgePercentIcon },
  { label: "Property tax", icon: BuildingIcon },
  { label: "Cost of ownership", icon: KeyRoundIcon },
  { label: "Refinance", icon: RefreshCwIcon },
  { label: "Prepayment", icon: PiggyBankIcon },
  { label: "Bridge loan", icon: ArrowLeftRightIcon },
];

export function CalculatorsScene() {
  const { frame } = useLocal();
  const accent = ACCENT.calculators;
  const n13 = wordFrame("calculators", "13", 46);
  const more = wordFrame("calculators", "more", 335);
  const atFor = (c: (typeof CALCS)[number], i: number) =>
    c.word ? wordFrame("calculators", c.word, c.fb!) - 3 : more - 18 + (i - 7) * 4;
  return (
    <FeatureScene
      tab="calculators"
      title="13 calculators for the money talk."
      accentWords={["13"]}
      points={[
        { label: "Canadian rules, every province", at: n13 + 10 },
        { label: "Mortgage stress test built in", at: wordFrame("calculators", "affordability", 150) },
        { label: "Export and share the numbers", at: more },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <div style={{ position: "absolute", left: 0, top: 10, width: 980, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
            {CALCS.map((c, i) => {
              const at = atFor(c, i);
              const s = pop(frame, at);
              const hot = io(frame, at, at + 4) * (1 - io(frame, at + 24, at + 40));
              return (
                <div key={c.label} style={{ opacity: 0.25 + 0.75 * Math.min(1, s * 1.4), scale: String(0.85 + 0.15 * s), gridColumn: i === 12 ? "span 1" : undefined }}>
                  <Card style={{ padding: 18, display: "flex", alignItems: "center", gap: 14, borderRadius: 20, border: `2px solid ${hot > 0.1 ? accent : C.border}`, boxShadow: hot > 0.1 ? `0 20px 50px -20px ${alpha(accent, 0.6)}` : undefined }}>
                    <IconTile icon={c.icon} accent={accent} size={48} solid={hot > 0.5} />
                    <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: "-0.015em", lineHeight: 1.15 }}>{c.label}</div>
                  </Card>
                </div>
              );
            })}
            <div style={{ gridColumn: "span 3", opacity: io(frame, n13, n13 + 10) }}>
              <Card style={{ padding: 18, display: "flex", alignItems: "center", gap: 14, borderRadius: 20, background: C.ink, border: "none" }}>
                <IconTile icon={CalculatorIcon} accent="#fff" size={48} />
                <div style={{ fontSize: 22, fontWeight: 700, color: "#fff" }}>Pre-filled from the list price</div>
              </Card>
            </div>
          </div>
          <Card style={{ position: "absolute", left: 120, top: 470, width: 740, padding: 34, opacity: io(frame, n13 + 10, n13 + 24), translate: `0 ${(1 - io(frame, n13 + 10, n13 + 30)) * 50}px` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 750 }}>Mortgage payment</div>
              <Chip accent={accent} size={18}>$1,249,000 · 20% down</Chip>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 14 }}>
              <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: "-0.05em", color: accent }}>
                <Counter to={5612} at={n13 + 20} dur={50} format={(n) => `$${Math.round(n).toLocaleString("en-CA")}`} />
              </div>
              <div style={{ fontSize: 30, fontWeight: 600, color: C.muted }}>/ month</div>
            </div>
            <div style={{ display: "flex", gap: 24, marginTop: 10, fontSize: 20, color: C.muted, fontWeight: 600 }}>
              <span><CoinsIcon size={18} style={{ verticalAlign: -3 }} /> 4.39% · 25 yrs</span>
              <span><BanknoteIcon size={18} style={{ verticalAlign: -3 }} /> Income needed: $201k</span>
            </div>
          </Card>
          {CALCS.map((c, i) => (
            <Sfx key={c.label} at={atFor(c, i)} name="mouse-click" volume={0.13} />
          ))}
        </div>
      }
    />
  );
}

// --- Leads ----------------------------------------------------------------------------

const LEADS = [
  { name: "Priya Sharma", contact: "priya.s@email.com", status: "New lead", color: "#ef4444" },
  { name: "Marcus Lee", contact: "(905) 555-0142", status: "Interested", color: "#f97316" },
  { name: "Jenna Thompson", contact: "jenna.t@email.com", status: "Contacted", color: "#22c55e" },
];
const CODE = "482193";

export function LeadsScene() {
  const { frame } = useLocal();
  const accent = ACCENT.leads;
  const verify = wordFrame("leads", "verifying", 93) - 10;
  const lands = wordFrame("leads", "lead", 167);
  const alert = wordFrame("leads", "alert", 236) - 6;
  const typed = Math.floor(io(frame, verify, verify + 30, 0, 6, (t) => t));
  const unlocked = frame > verify + 36;
  return (
    <FeatureScene
      tab="leads"
      title="Every share link brings you leads."
      accentWords={["leads."]}
      points={[
        { label: "Visitors verify email or phone", at: verify },
        { label: "Leads land in your Leads tab", at: lands },
        { label: "Instant alert · track follow-up", at: alert },
      ]}
      extraLeft={
        <div style={{ marginTop: 34, opacity: io(frame, 10, 24) }}>
          <Chip accent={accent} filled size={24}>Pro</Chip>
        </div>
      }
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 0, top: 30, width: 400, padding: 30, opacity: io(frame, 4, 16) }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, background: unlocked ? accent : alpha(C.ink, 0.06), display: "flex", alignItems: "center", justifyContent: "center" }}>
              {unlocked ? <LockOpenIcon size={34} color="#fff" /> : <LockOpenIcon size={34} color={C.muted} />}
            </div>
            <div style={{ marginTop: 18, fontSize: 28, fontWeight: 750, letterSpacing: "-0.02em" }}>{unlocked ? "Analysis unlocked" : "Unlock the full analysis"}</div>
            <div style={{ marginTop: 8, fontSize: 19, color: C.muted }}>Enter the code we sent to your email.</div>
            <div style={{ display: "flex", gap: 9, marginTop: 22 }}>
              {CODE.split("").map((d, i) => (
                <div key={i} style={{ width: 50, height: 62, borderRadius: 12, border: `2px solid ${i < typed ? accent : C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, background: unlocked ? alpha(accent, 0.1) : "#fff" }}>
                  {i < typed ? d : ""}
                </div>
              ))}
            </div>
            <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: 700, color: accent, opacity: unlocked ? 1 : 0 }}>
              <CheckIcon size={22} color={accent} strokeWidth={3} /> Verified
            </div>
          </Card>
          <Card style={{ position: "absolute", left: 300, top: 300, width: 690, padding: 0, opacity: io(frame, lands - 10, lands + 4), translate: `0 ${(1 - io(frame, lands - 10, lands + 14)) * 50}px` }}>
            <div style={{ padding: "22px 28px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 26, fontWeight: 750 }}>Leads</div>
              <div style={{ fontSize: 19, color: C.muted, fontWeight: 600 }}>42 Willow Harbour Ln</div>
            </div>
            {LEADS.map((l, i) => {
              const at = lands - 4 + i * 10;
              const s = pop(frame, at);
              return (
                <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 28px", borderBottom: i < 2 ? `1px solid ${C.border}` : undefined, opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * 40}px 0`, background: i === 0 ? alpha(accent, 0.06 * io(frame, alert, alert + 8)) : undefined }}>
                  <div style={{ width: 48, height: 48, borderRadius: 999, background: alpha(accent, 0.15), color: accent, fontWeight: 800, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {l.name.split(" ").map((x) => x[0]).join("")}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>{l.name}</div>
                    <div style={{ fontSize: 18, color: C.muted }}>{l.contact}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${C.border}`, borderRadius: 999, padding: "8px 14px", fontSize: 18, fontWeight: 650 }}>
                    <div data-round style={{ width: 10, height: 10, borderRadius: 9, background: l.color }} /> {l.status}
                  </div>
                </div>
              );
            })}
          </Card>
          <div style={{ position: "absolute", left: 440, top: 40, width: 540, opacity: io(frame, alert, alert + 8), translate: `0 ${(1 - pop(frame, alert)) * -60}px` }}>
            <Card style={{ padding: "20px 24px", display: "flex", alignItems: "center", gap: 18, borderRadius: 24 }}>
              <IconTile icon={BellRingIcon} accent={accent} size={56} solid />
              <div>
                <div style={{ fontSize: 22, fontWeight: 750 }}>New verified lead</div>
                <div style={{ fontSize: 19, color: C.muted }}>Priya Sharma unlocked 42 Willow Harbour Ln</div>
              </div>
            </Card>
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <Sfx key={i} at={verify + i * 5} name="mouse-click" volume={0.14} />
          ))}
          <Sfx at={verify + 36} name="ding" volume={0.25} />
          <Sfx at={alert} name="snapchat-notification" volume={0.3} />
        </div>
      }
    />
  );
}
