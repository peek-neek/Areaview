import {
  BusIcon,
  CarIcon,
  ClockIcon,
  CoffeeIcon,
  DumbbellIcon,
  FootprintsIcon,
  HospitalIcon,
  PlaneIcon,
  ShoppingCartIcon,
  TrainFrontIcon,
  TrainTrackIcon,
  TreesIcon,
  WavesIcon,
  WindIcon,
  type LucideIcon,
} from "lucide-react";
import { AMENITY_CATEGORIES, CRIME_TYPES, SCHOOL_SYSTEMS, TRANSIT_KINDS } from "../../../lib/report-sections";
import { FeatureScene } from "../feature";
import { ACCENT, alpha, Bar, C, Card, Counter, IconTile, io, pop, Sfx, useLocal } from "../kit";
import { HOME, StylizedMap } from "../map";
import { wordFrame } from "../timeline";

// --- Amenities ------------------------------------------------------------------

const PLACES: { icon: LucideIcon; label: string; walk: string; drive: string; color: string; word: string; fb: number }[] = [
  { icon: ShoppingCartIcon, label: "Groceries", walk: "4 min walk", drive: "2 min drive", color: "#16a34a", word: "Groceries", fb: 131 },
  { icon: CoffeeIcon, label: "Cafés", walk: "3 min walk", drive: "1 min drive", color: "#a16207", word: "cafes", fb: 155 },
  { icon: TreesIcon, label: "Parks", walk: "2 min walk", drive: "1 min drive", color: "#15803d", word: "parks", fb: 172 },
  { icon: DumbbellIcon, label: "Gyms & yoga", walk: "7 min walk", drive: "3 min drive", color: "#db2777", word: "gyms", fb: 187 },
  { icon: HospitalIcon, label: "Hospitals", walk: "22 min walk", drive: "6 min drive", color: "#dc2626", word: "hospitals", fb: 203 },
];

// 36 pins scattered around the home (deterministic).
const PINS = AMENITY_CATEGORIES.map((c, i) => {
  const a = i * 2.39996;
  const r = 90 + ((i * 47) % 260);
  return { x: HOME.x + Math.cos(a) * r * 1.2, y: HOME.y + Math.sin(a) * r * 0.75, color: c.color, i };
});

export function AmenitiesScene() {
  const { frame } = useLocal();
  const accent = ACCENT.amenities;
  const n36 = wordFrame("amenities", "36", 34);
  const groceries = wordFrame("amenities", "Groceries", 131);
  const times = wordFrame("amenities", "walking", 259);
  return (
    <FeatureScene
      tab="amenities"
      title="Everyday places, timed for real."
      accentWords={["timed"]}
      points={[
        { label: "36 categories of places", at: n36 },
        { label: "Photos, ratings & distances", at: groceries },
        { label: "Real walking & driving times", at: times },
      ]}
      extraLeft={
        <div style={{ marginTop: 40, display: "flex", alignItems: "baseline", gap: 16, opacity: io(frame, n36, n36 + 10) }}>
          <div style={{ fontSize: 140, fontWeight: 800, letterSpacing: "-0.06em", color: accent, lineHeight: 1 }}>
            <Counter to={36} at={n36} dur={30} />
          </div>
          <div style={{ fontSize: 34, fontWeight: 600, color: C.muted }}>categories</div>
        </div>
      }
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 0, top: 10, width: 980, height: 600 }}>
            <StylizedMap
              homeAt={4}
              zoom={[1, 1.12]}
              pins={PINS.map((p) => ({ x: p.x, y: p.y, color: p.color, at: n36 - 10 + p.i * 1.2, size: 10 }))}
            />
          </Card>
          <div style={{ position: "absolute", left: 30, top: 560, width: 940, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
            {PLACES.map((p) => {
              const at = wordFrame("amenities", p.word, p.fb) - 4;
              const s = pop(frame, at);
              return (
                <div key={p.label} style={{ opacity: Math.min(1, s * 1.5), translate: `0 ${(1 - s) * 50}px` }}>
                  <Card style={{ padding: 18, borderRadius: 22 }}>
                    <IconTile icon={p.icon} accent={p.color} size={50} />
                    <div style={{ marginTop: 12, fontSize: 23, fontWeight: 700, letterSpacing: "-0.02em" }}>{p.label}</div>
                    <div style={{ marginTop: 6, fontSize: 18, fontWeight: 600, color: accent, opacity: io(frame, times, times + 10) }}>{p.walk}</div>
                    <div style={{ fontSize: 18, color: C.muted, opacity: io(frame, times + 8, times + 18) }}>{p.drive}</div>
                  </Card>
                </div>
              );
            })}
          </div>
          {PLACES.map((p) => (
            <Sfx key={p.label} at={wordFrame("amenities", p.word, p.fb) - 4} name="mouse-click" volume={0.16} />
          ))}
        </div>
      }
    />
  );
}

// --- Commute ---------------------------------------------------------------------

const TRANSIT_ICON: Record<keyof typeof TRANSIT_KINDS, LucideIcon> = {
  subway: TrainFrontIcon,
  train: TrainTrackIcon,
  light_rail: TrainFrontIcon,
  go_bus: BusIcon,
  bus: BusIcon,
};

export function CommuteScene() {
  const { frame } = useLocal();
  const accent = ACCENT.commute;
  const downtown = wordFrame("commute", "downtown", 71);
  const airport = wordFrame("commute", "airport", 106);
  const car = wordFrame("commute", "car", 128);
  const transit = wordFrame("commute", "transit", 153);
  const foot = wordFrame("commute", "foot", 182);
  const subway = wordFrame("commute", "subway", 235);
  const modes = [
    { icon: CarIcon, label: "Drive", v: 34, at: car },
    { icon: TrainFrontIcon, label: "Transit", v: 52, at: transit },
    { icon: FootprintsIcon, label: "Walk", v: 18, unit: "min to GO", at: foot },
  ];
  return (
    <FeatureScene
      tab="commute"
      title="The rush-hour commute, answered."
      accentWords={["rush-hour"]}
      points={[
        { label: "Downtowns & airports", at: downtown },
        { label: "By car, transit & on foot", at: car },
        { label: "5 kinds of transit stops", at: subway },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 0, top: 10, width: 980, height: 560 }}>
            <StylizedMap
              homeAt={2}
              zoom={[1.05, 0.95]}
              routes={[
                { d: `M ${HOME.x} ${HOME.y} C 560 330, 700 300, 760 180 S 900 60, 1020 30`, color: accent, at: downtown - 10, dur: 34, width: 10 },
                { d: `M ${HOME.x} ${HOME.y} C 420 320, 300 300, 200 200 S 60 80, -20 40`, color: "#155dfc", at: airport - 10, dur: 34, width: 10 },
              ]}
              pins={[
                { x: 330, y: 300, color: TRANSIT_KINDS.train.color, at: subway + 10, size: 13 },
                { x: 690, y: 520, color: TRANSIT_KINDS.go_bus.color, at: subway + 46, size: 11 },
                { x: 560, y: 470, color: TRANSIT_KINDS.bus.color, at: subway + 52, size: 10 },
                { x: 430, y: 520, color: TRANSIT_KINDS.bus.color, at: subway + 56, size: 10 },
                { x: 640, y: 300, color: TRANSIT_KINDS.light_rail.color, at: subway + 34, size: 11 },
              ]}
            >
              <div style={{ position: "absolute", right: 28, top: 26, opacity: io(frame, downtown + 10, downtown + 22) }}>
                <div style={{ background: C.ink, color: "#fff", borderRadius: 14, padding: "10px 16px", fontSize: 22, fontWeight: 700 }}>Downtown Toronto</div>
              </div>
              <div style={{ position: "absolute", left: 28, top: 26, opacity: io(frame, airport + 10, airport + 22), display: "flex", alignItems: "center", gap: 10, background: C.ink, color: "#fff", borderRadius: 14, padding: "10px 16px", fontSize: 22, fontWeight: 700 }}>
                <PlaneIcon size={22} color="#fff" /> Pearson Airport
              </div>
              <div style={{ position: "absolute", left: 28, bottom: 24, display: "flex", alignItems: "center", gap: 10, background: "#fff", borderRadius: 999, padding: "10px 18px", fontSize: 20, fontWeight: 600, boxShadow: "0 10px 30px -12px rgba(0,0,0,0.3)", opacity: io(frame, 8, 20) }}>
                <ClockIcon size={22} color={accent} /> Weekday, 8:00 a.m.
              </div>
            </StylizedMap>
          </Card>
          <div style={{ position: "absolute", left: 30, top: 540, width: 940, display: "flex", gap: 16 }}>
            {modes.map((m) => {
              const s = pop(frame, m.at);
              return (
                <div key={m.label} style={{ flex: 1, opacity: Math.min(1, s * 1.5), translate: `0 ${(1 - s) * 50}px` }}>
                  <Card style={{ padding: 22, display: "flex", alignItems: "center", gap: 16 }}>
                    <IconTile icon={m.icon} accent={accent} size={60} solid />
                    <div>
                      <div style={{ fontSize: 20, color: C.muted, fontWeight: 600 }}>{m.label}</div>
                      <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: "-0.04em" }}>
                        <Counter to={m.v} at={m.at} dur={20} /> <span style={{ fontSize: 22, fontWeight: 600, color: C.muted }}>{m.unit ?? "min"}</span>
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 30, top: 700, width: 940, display: "flex", gap: 12, flexWrap: "wrap" }}>
            {(Object.keys(TRANSIT_KINDS) as (keyof typeof TRANSIT_KINDS)[]).map((k, i) => {
              const t = TRANSIT_KINDS[k];
              const Icon = TRANSIT_ICON[k];
              const at = subway - 4 + i * 11;
              const s = pop(frame, at);
              return (
                <div key={k} style={{ opacity: Math.min(1, s * 1.5), scale: String(0.6 + 0.4 * s), display: "flex", alignItems: "center", gap: 10, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 999, padding: "10px 18px 10px 10px", fontSize: 22, fontWeight: 650 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 999, background: t.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon size={20} color="#fff" />
                  </div>
                  {t.label}
                </div>
              );
            })}
          </div>
          {modes.map((m) => (
            <Sfx key={m.label} at={m.at} name="mouse-click" volume={0.16} />
          ))}
        </div>
      }
    />
  );
}

// --- Schools ----------------------------------------------------------------------

const EQAO = [
  { label: "Gr 3 reading", v: 0.82, p: 0.71 },
  { label: "Gr 3 math", v: 0.74, p: 0.6 },
  { label: "Gr 6 reading", v: 0.88, p: 0.82 },
  { label: "Gr 6 math", v: 0.69, p: 0.5 },
  { label: "Gr 9 math", v: 0.78, p: 0.54 },
  { label: "OSSLT", v: 0.91, p: 0.85 },
];

export function SchoolsScene() {
  const { frame } = useLocal();
  const accent = ACCENT.schools;
  const four = wordFrame("schools", "four", 48);
  const eqao = wordFrame("schools", "EQAO", 95);
  const systems = SCHOOL_SYSTEMS.slice(0, 4);
  return (
    <FeatureScene
      tab="schools"
      title="Every nearby school, scored."
      accentWords={["scored."]}
      points={[
        { label: "All 4 school systems", at: four },
        { label: "EQAO results (Ontario)", at: eqao },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <div style={{ position: "absolute", left: 0, top: 20, width: 980, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {systems.map((s, i) => {
              const p = pop(frame, four - 6 + i * 5);
              return (
                <div key={s.id} style={{ opacity: Math.min(1, p * 1.5), scale: String(0.7 + 0.3 * p) }}>
                  <Card style={{ padding: 22, display: "flex", alignItems: "center", gap: 16, borderRadius: 22 }}>
                    <div style={{ width: 14, alignSelf: "stretch", borderRadius: 7, background: s.color }} />
                    <div>
                      <div style={{ fontSize: 26, fontWeight: 750, letterSpacing: "-0.02em" }}>{s.label}</div>
                      <div style={{ fontSize: 19, color: C.muted, marginTop: 4 }}>{["Maple Grove PS · 650 m", "St. Vincent CES · 1.1 km", "École Gaétan-Gervais · 2.4 km", "École Sainte-Marie · 3.0 km"][i]}</div>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 0, top: 290, width: 980, opacity: io(frame, eqao - 6, eqao + 8), translate: `0 ${(1 - io(frame, eqao - 6, eqao + 14)) * 40}px` }}>
            <Card style={{ padding: 32 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 750 }}>EQAO results · Maple Grove PS</div>
                <div style={{ display: "flex", gap: 20, fontSize: 19, color: C.muted, fontWeight: 600 }}>
                  <span><span style={{ color: accent }}>●</span> School</span>
                  <span><span style={{ color: alpha(C.ink, 0.3) }}>●</span> Province</span>
                </div>
              </div>
              <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 16 }}>
                {EQAO.map((e, i) => (
                  <div key={e.label} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <div style={{ width: 170, fontSize: 21, fontWeight: 600 }}>{e.label}</div>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                      <Bar value={e.v} at={eqao + 4 + i * 3} accent={accent} height={13} />
                      <Bar value={e.p} at={eqao + 4 + i * 3} accent={alpha(C.ink, 0.28)} height={7} />
                    </div>
                    <div style={{ width: 66, fontSize: 22, fontWeight: 750, color: accent, textAlign: "right" }}>
                      <Counter to={e.v * 100} at={eqao + 4 + i * 3} dur={30} />%
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      }
    />
  );
}

// --- Safety -------------------------------------------------------------------------

const TREND = [
  [9, 8, 9, 7, 6, 6],
  [5, 6, 4, 4, 3, 3],
  [8, 7, 7, 8, 6, 5],
  [3, 3, 2, 3, 2, 2],
  [4, 5, 4, 3, 3, 2],
  [6, 6, 5, 6, 5, 4],
  [2, 2, 2, 1, 2, 1],
  [1, 1, 0, 1, 0, 0],
  [0, 1, 0, 0, 0, 0],
];

export function SafetyScene() {
  const { frame } = useLocal();
  const accent = ACCENT.safety;
  const nine = wordFrame("safety", "nine", 33);
  const csi = wordFrame("safety", "severity", 116);
  const flood = wordFrame("safety", "flood", 184);
  const noise = wordFrame("safety", "highways", 228);
  const air = wordFrame("safety", "air", 285);
  const env = [
    { icon: WavesIcon, label: "Flood regulation", value: "Not regulated", at: flood },
    { icon: CarIcon, label: "Highway", value: "1.8 km", at: noise },
    { icon: TrainTrackIcon, label: "Rail line", value: "900 m", at: noise + 8 },
    { icon: PlaneIcon, label: "Airport", value: "24 km", at: noise + 16 },
    { icon: WindIcon, label: "Air quality", value: "72 · Good", at: air },
  ];
  return (
    <FeatureScene
      tab="safety"
      title="Crime, flood, noise and air."
      accentWords={["Crime,"]}
      points={[
        { label: "9 types of crime, with trends", at: nine },
        { label: "Crime Severity Index vs province", at: csi },
        { label: "Flood, noise & air quality", at: flood },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 0, top: 10, width: 500, padding: 28, opacity: io(frame, nine - 8, nine + 6) }}>
            <div style={{ fontSize: 24, fontWeight: 750, marginBottom: 12 }}>Crime, last 6 years</div>
            {CRIME_TYPES.map((c, i) => {
              const at = nine - 4 + i * 4;
              const pts = TREND[i].map((v, j) => `${j * 22},${30 - v * 3}`).join(" ");
              return (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 0", opacity: io(frame, at, at + 10), borderBottom: i < 8 ? `1px solid ${C.border}` : undefined }}>
                  <div style={{ flex: 1, fontSize: 20, fontWeight: 600 }}>{c.label}</div>
                  <svg width={112} height={32}>
                    <polyline points={pts} fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - io(frame, at, at + 24)} />
                  </svg>
                </div>
              );
            })}
          </Card>
          <Card style={{ position: "absolute", left: 530, top: 10, width: 450, padding: 28, opacity: io(frame, csi - 8, csi + 6), translate: `${(1 - io(frame, csi - 8, csi + 14)) * 50}px 0` }}>
            <div style={{ fontSize: 24, fontWeight: 750 }}>Crime Severity Index</div>
            <div style={{ fontSize: 18, color: C.muted, marginTop: 4 }}>Halton Regional Police</div>
            {[
              { label: "Local", v: 38, color: accent },
              { label: "Ontario", v: 64, color: alpha(C.ink, 0.35) },
            ].map((r, i) => (
              <div key={r.label} style={{ marginTop: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, fontWeight: 650 }}>
                  <span>{r.label}</span>
                  <span style={{ color: r.color === accent ? accent : C.ink, fontWeight: 800 }}>
                    <Counter to={r.v} at={csi + 4 + i * 6} dur={26} />
                  </span>
                </div>
                <div style={{ marginTop: 8, display: "flex" }}>
                  <Bar value={r.v / 80} at={csi + 4 + i * 6} accent={r.color} height={16} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: 18, fontSize: 20, fontWeight: 700, color: accent, opacity: io(frame, csi + 34, csi + 44) }}>41% lower than Ontario</div>
          </Card>
          <div style={{ position: "absolute", left: 530, top: 380, width: 450, display: "flex", flexDirection: "column", gap: 12 }}>
            {env.map((e) => {
              const s = pop(frame, e.at);
              return (
                <div key={e.label} style={{ opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * 50}px 0` }}>
                  <Card style={{ padding: "14px 18px", display: "flex", alignItems: "center", gap: 14, borderRadius: 20 }}>
                    <IconTile icon={e.icon} accent={accent} size={46} />
                    <div style={{ flex: 1, fontSize: 21, fontWeight: 600 }}>{e.label}</div>
                    <div style={{ fontSize: 21, fontWeight: 800, color: accent }}>{e.value}</div>
                  </Card>
                </div>
              );
            })}
          </div>
          {env.map((e) => (
            <Sfx key={e.label} at={e.at} name="mouse-click" volume={0.15} />
          ))}
        </div>
      }
    />
  );
}
