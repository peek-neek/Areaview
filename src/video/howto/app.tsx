import {
  BedDoubleIcon,
  BusIcon,
  CalendarIcon,
  CarIcon,
  CoffeeIcon,
  DownloadIcon,
  DumbbellIcon,
  FileTextIcon,
  FootprintsIcon,
  GraduationCapIcon,
  HospitalIcon,
  HouseIcon,
  MapPinIcon,
  PencilIcon,
  PillIcon,
  SearchIcon,
  Share2Icon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  SparklesIcon,
  StickyNoteIcon,
  TimerIcon,
  TrainFrontIcon,
  TreesIcon,
  BathIcon,
  TagIcon,
  PlusIcon,
  PinIcon,
  GitCompareArrowsIcon,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { AGENT_TABS as LAUNCH_TABS, type TabId } from "../launch/tabs";
import { ACCENT, BrandMark } from "../launch/kit";
import { alpha, Btn, fontFamily, io, pop, Segmented, T, useLocal, WIN } from "./ui";

// The Areaview app as the film shows it: a browser window holding the
// header, the dashboard, and a report page. Coordinates are on the
// 1920×1080 stage so the camera and cursor can aim at any control.

export { WIN };
const BAR = 44;
const HEADER = 60;
/** Top of the page content, under the browser bar and the app header. */
export const TOP = WIN.y + BAR + HEADER;

/** The report's tabs in the app's current order (report-tabs.ts AGENT_TABS). */
const ORDER: TabId[] = ["overview", "marketing", "playbook", "video", "amenities", "neighbourhood", "schools", "commute", "safety", "upside", "calculators", "leads"];
export const AGENT_TABS = ORDER.map((id) => LAUNCH_TABS.find((t) => t.id === id)!);
export type { TabId };

export const ADDRESS = "42 Willow Harbour Ln";
export const FULL_ADDRESS = "42 Willow Harbour Ln, Maple Cove, ON";
export const PLACE = "Maple Cove, ON";
export const OTHER = "17 Juniper Hollow Cres";

// --- Window and header -----------------------------------------------------------

/** The browser window (URL bar) with the app header inside. */
export function AppWindow({ url, children, view, viewPick = 0, style }: { url: string; children: ReactNode; view?: "report"; viewPick?: number; style?: CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        left: WIN.x,
        top: WIN.y,
        width: WIN.w,
        height: WIN.h,
        background: T.bg,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        overflow: "hidden",
        boxShadow: "0 60px 120px -40px rgba(28,28,26,0.32), 0 2px 10px rgba(28,28,26,0.05)",
        fontFamily,
        color: T.ink,
        ...style,
      }}
    >
      <div style={{ height: BAR, background: "#efedea", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 8 }}>
        {["#ec6a5e", "#f4bf4f", "#61c554"].map((c) => (
          <div data-round key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />
        ))}
        <div style={{ marginLeft: 380, width: 600, height: 28, borderRadius: 8, background: "#fff", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 14, color: T.sub }}>
          <span style={{ fontSize: 12 }}>🔒</span>
          {url}
        </div>
      </div>
      <div style={{ height: HEADER, background: T.bg, borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 28px", gap: 12 }}>
        <BrandMark size={30} draw={false} />
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em" }}>Areaview</div>
        <div style={{ flex: 1 }} />
        {view && <ViewSwitch pick={viewPick} />}
        <div data-round style={{ width: 36, height: 36, borderRadius: 99, background: "linear-gradient(135deg,#f3c9a8,#c98b6b)", marginLeft: 16, border: "2px solid #fff", boxShadow: `0 0 0 1px ${T.border}` }} />
      </div>
      <div style={{ position: "relative", height: WIN.h - BAR - HEADER, overflow: "hidden" }}>{children}</div>
    </div>
  );
}

/** The header's Report | Chat switch: the current view is underlined. */
export const VIEW_SWITCH = { reportX: 1536, chatX: 1632, y: WIN.y + BAR + HEADER / 2 };
function ViewSwitch({ pick }: { pick: number }) {
  const items = [
    { label: "Analysis", icon: FileTextIcon },
    { label: "Chat", icon: SparklesIcon },
  ];
  return (
    <div style={{ display: "flex", border: `1px solid ${T.border}`, background: T.card, position: "relative" }}>
      {items.map((it, i) => {
        const on = 1 - Math.min(1, Math.abs(pick - i));
        const Icon = it.icon;
        return (
          <div key={it.label} style={{ height: 36, width: 96, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, fontSize: 15, fontWeight: 550, color: on > 0.5 ? T.ink : T.sub, borderLeft: i ? `1px solid ${T.border}` : undefined }}>
            <Icon size={16} />
            {it.label}
          </div>
        );
      })}
      <div style={{ position: "absolute", bottom: -1, height: 2, width: 96, left: pick * 96, background: T.ink }} />
    </div>
  );
}

// --- Dashboard ------------------------------------------------------------------------

const RECENT = ["17 Juniper Hollow Cres", "88 Birchwood Trail", "1204–9 Harbour Quay", "31 Cedar Glen Rd"];

export function Sidebar() {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 280, borderRight: `1px solid ${T.border}`, background: "#f1efec", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <Btn icon={PlusIcon} variant="dark" h={42} style={{ justifyContent: "flex-start" }}>
        New analysis
      </Btn>
      <div style={{ height: 40, border: `1px solid ${T.border}`, background: T.card, display: "flex", alignItems: "center", gap: 8, padding: "0 12px", color: T.faint, fontSize: 15 }}>
        <SearchIcon size={16} /> Search analyses
      </div>
      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: T.faint, letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 6 }}>
        <PinIcon size={13} /> PINNED
      </div>
      <SideItem label={RECENT[0]} />
      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: T.faint, letterSpacing: "0.06em" }}>RECENT</div>
      {RECENT.slice(1).map((r) => (
        <SideItem key={r} label={r} />
      ))}
      <SideItem label={`${ADDRESS} vs ${OTHER}`} compare />
    </div>
  );
}

function SideItem({ label, compare }: { label: string; compare?: boolean }) {
  const Icon = compare ? GitCompareArrowsIcon : HouseIcon;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: T.ink, height: 34 }}>
      <div style={{ width: 28, height: 28, background: alpha(T.red, 0.08), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={15} color={T.red} />
      </div>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    </div>
  );
}

/** Where the dashboard's search sits on the stage. */
export const SEARCH = { x: 160 + 280 + (1600 - 280) / 2 - 380, y: TOP + 330, w: 760, h: 68 };

const MODE_W = [184, 128];
/** The Compare mode tab's centre on the stage. */
export const COMPARE_TAB = { x: SEARCH.x + MODE_W[0] + MODE_W[1] / 2, y: SEARCH.y - 64 + 26 };

/** The dashboard heading, the Single address | Compare tabs, and the search box. */
export function DashboardSearch({ modePick = 0, children, compareFields }: { modePick?: number; children?: ReactNode; compareFields?: ReactNode }) {
  const left = SEARCH.x - WIN.x;
  const top = SEARCH.y - TOP;
  return (
    <>
      <div style={{ position: "absolute", left, width: SEARCH.w, top: top - 170, textAlign: "center", fontSize: 44, fontWeight: 650, letterSpacing: "-0.035em" }}>
        Hey, beauty day to sell, eh?
      </div>
      <div style={{ position: "absolute", left, top: top - 64, display: "flex", background: T.card, borderBottom: "none" }}>
        {["Single address", "Compare"].map((m, i) => {
          const on = 1 - Math.min(1, Math.abs(modePick - i));
          return (
            <div key={m} style={{ height: 52, width: MODE_W[i], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 550, color: on > 0.5 ? T.ink : T.sub, position: "relative" }}>
              {m}
            </div>
          );
        })}
        <div style={{ position: "absolute", bottom: 6, height: 2.5, background: T.red, left: modePick * MODE_W[0] + 16, width: MODE_W[0] + (MODE_W[1] - MODE_W[0]) * modePick - 32 }} />
      </div>
      <div style={{ position: "absolute", left, top: top - 12, width: SEARCH.w, background: T.card, boxShadow: "0 30px 60px -30px rgba(28,28,26,0.25)", padding: 12 }}>
        {compareFields ?? children}
      </div>
    </>
  );
}

/** One address row: pin, the text (or placeholder), and optionally the submit button. */
export function AddressRow({ children, placeholder = "Enter a property address", submit, h = 64 }: { children?: ReactNode; placeholder?: string; submit?: ReactNode; h?: number }) {
  return (
    <div style={{ height: h, display: "flex", alignItems: "center", gap: 14, padding: "0 4px 0 16px" }}>
      <MapPinIcon size={24} color={T.red} />
      <div style={{ flex: 1, fontSize: 21, color: children ? T.ink : T.faint, whiteSpace: "nowrap", overflow: "hidden" }}>{children || placeholder}</div>
      {submit}
    </div>
  );
}

// --- Report page ------------------------------------------------------------------------

export const REPORT = {
  share: { x: 1520, y: TOP + 58 },
  pdf: { x: 1648, y: TOP + 58 },
  toggleWalk: { x: 1580, y: TOP + 270 },
  toggleCar: { x: 1667, y: TOP + 270 },
  tilesY: TOP + 310,
  tabsTop: 372,
  tabsY: TOP + 372,
  /** Where tab content starts (page coordinates). */
  contentTop: 446,
};

/** The report's header: address, place, date, Share and PDF, the home's facts and score. */
export function ReportHeader({ sharePressed = 0, pdfPressed = 0 }: { sharePressed?: number; pdfPressed?: number }) {
  return (
    <>
      <div style={{ position: "absolute", left: 48, top: 30, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ fontSize: 40, fontWeight: 650, letterSpacing: "-0.035em" }}>{ADDRESS}</div>
        <StickyNoteIcon size={22} color="#ca8a04" />
        <PencilIcon size={20} color={T.sub} />
      </div>
      <div style={{ position: "absolute", left: 48, top: 86, display: "flex", flexDirection: "column", gap: 6, fontSize: 16, color: T.sub }}>
        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <MapPinIcon size={15} /> {PLACE}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <CalendarIcon size={15} /> 07/12/2026 · <TimerIcon size={15} /> 3m 12s
        </span>
      </div>
      <div style={{ position: "absolute", right: 48, top: 36, display: "flex", gap: 10 }}>
        <Btn icon={Share2Icon} h={44} pressed={sharePressed}>
          Share
        </Btn>
        <Btn icon={DownloadIcon} variant="dark" h={44} pressed={pdfPressed} style={{ width: 128 }}>
          PDF
        </Btn>
      </div>
      <div style={{ position: "absolute", left: 48, top: 168, display: "flex", gap: 22, fontSize: 17, color: T.ink, alignItems: "center" }}>
        {(
          [
            [HouseIcon, "Detached"],
            [BedDoubleIcon, "4 bd"],
            [BathIcon, "3 ba"],
            [TagIcon, "$1,349,000"],
          ] as [LucideIcon, string][]
        ).map(([I, t]) => (
          <span key={t} style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <I size={17} color={T.sub} /> {t}
          </span>
        ))}
      </div>
      <ScoreCard />
    </>
  );
}

function ScoreCard() {
  const bars = ["#dc2626", "#ea580c", "#ca8a04", "#65a30d", alpha(T.ink, 0.1)];
  return (
    <div style={{ position: "absolute", right: 48, top: 112, width: 330, height: 76, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 14 }}>
      <div style={{ width: 40, height: 40, background: alpha("#65a30d", 0.12), display: "flex", alignItems: "center", justifyContent: "center", color: "#65a30d", fontSize: 20 }}>◔</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, color: "#4d7c0f", fontWeight: 600 }}>Sell / rent / buy</div>
        <div style={{ fontSize: 19, fontWeight: 650 }}>Easy, 4 of 5</div>
      </div>
      <div style={{ display: "flex", gap: 3 }}>
        {bars.map((b, i) => (
          <div key={i} style={{ width: 10, height: 30, background: b }} />
        ))}
      </div>
    </div>
  );
}

// Places within reach: walking minutes, then driving, and which only a car reaches.
export const SHORTCUTS: { icon: LucideIcon; color: string; walk: number; car: number; carOnly?: boolean; transit?: boolean }[] = [
  { icon: ShoppingCartIcon, color: "#2563eb", walk: 6, car: 2 },
  { icon: CoffeeIcon, color: "#b45309", walk: 3, car: 1 },
  { icon: TreesIcon, color: "#16a34a", walk: 2, car: 1 },
  { icon: PillIcon, color: "#db2777", walk: 8, car: 3 },
  { icon: DumbbellIcon, color: "#7c3aed", walk: 11, car: 4 },
  { icon: GraduationCapIcon, color: "#7c3aed", walk: 9, car: 3 },
  { icon: HospitalIcon, color: "#dc2626", walk: 0, car: 7, carOnly: true },
  { icon: ShoppingBagIcon, color: "#c026d3", walk: 0, car: 9, carOnly: true },
  { icon: BusIcon, color: "#0f766e", walk: 2, car: 1, transit: true },
  { icon: TrainFrontIcon, color: "#0f766e", walk: 14, car: 5, transit: true },
];

/** "Within 15 min walk / by car", the Walk | Car toggle and the place tiles. `car` runs 0→1. */
export function Shortcuts({ car }: { car: number }) {
  return (
    <>
      <div style={{ position: "absolute", left: 48, top: 244, fontSize: 16, fontWeight: 600, color: T.sub, letterSpacing: "0.01em" }}>
        Within 15 min{" "}
        <span style={{ display: "inline-block", position: "relative", width: 70, height: "1.2em", verticalAlign: "top" }}>
          <span style={{ position: "absolute", left: 0, top: 0, opacity: 1 - car, translate: `0 ${car * -10}px` }}>walk</span>
          <span style={{ position: "absolute", left: 0, top: 0, opacity: car, translate: `0 ${(1 - car) * 10}px`, whiteSpace: "nowrap" }}>by car</span>
        </span>
      </div>
      <Segmented
        items={[
          { label: "Walk", icon: FootprintsIcon },
          { label: "Car", icon: CarIcon },
        ]}
        pick={car}
        h={44}
        style={{ position: "absolute", right: 48, top: 248 }}
      />
      <div style={{ position: "absolute", left: 48, top: 280, display: "flex", gap: 10, alignItems: "center" }}>
        {SHORTCUTS.map((s, i) => {
          const show = s.carOnly ? car : 1;
          if (show <= 0.01) return null;
          const Icon = s.icon;
          const mins = car < 0.5 ? s.walk : s.car;
          const flip = Math.abs(car - 0.5) * 2;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {s.transit && i === SHORTCUTS.findIndex((x) => x.transit) && <div style={{ width: 1, height: 44, background: T.border, marginRight: 2 }} />}
              <div
                style={{
                  width: 60,
                  height: 60,
                  background: T.card,
                  border: `1px solid ${T.border}`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  opacity: show,
                  scale: String(0.6 + 0.4 * show),
                }}
              >
                <Icon size={22} color={s.color} />
                <div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 13, fontWeight: 650, color: T.sub, opacity: s.carOnly ? 1 : 0.35 + flip * 0.65 }}>
                  {car < 0.5 ? <FootprintsIcon size={10} /> : <CarIcon size={10} />}
                  {mins}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// --- Tabs -----------------------------------------------------------------------------

const TAB_FONT = 16;
/** Each tab's width, from its label (Inter at 16px). */
const tabW = (label: string) => Math.round(label.length * 8.9 + 52);
const TAB_LEFT = 48;
export const TAB_POS = (() => {
  let x = TAB_LEFT;
  return Object.fromEntries(
    AGENT_TABS.map((t) => {
      const w = tabW(t.label);
      const pos = { x, w };
      x += w;
      return [t.id, pos];
    }),
  ) as Record<TabId, { x: number; w: number }>;
})();
/** A tab's centre on the stage. */
export const tabCenter = (id: TabId) => ({ x: WIN.x + TAB_POS[id].x + TAB_POS[id].w / 2, y: REPORT.tabsY + 26 });

/** The tab bar; the underline slides between tabs as `steps` say ([frame, tab]). */
export function TabsBar({ steps, top = REPORT.tabsTop }: { steps: [number, TabId][]; top?: number }) {
  const { frame } = useLocal();
  let from = steps[0][1];
  let to = steps[0][1];
  let p = 1;
  for (let i = 1; i < steps.length; i++) {
    if (frame >= steps[i][0]) {
      from = steps[i - 1][1];
      to = steps[i][1];
      p = io(frame, steps[i][0], steps[i][0] + 12);
    }
  }
  const x = TAB_POS[from].x + (TAB_POS[to].x - TAB_POS[from].x) * p;
  const w = TAB_POS[from].w + (TAB_POS[to].w - TAB_POS[from].w) * p;
  const active = p > 0.5 ? to : from;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top }}>
      <div style={{ display: "flex", paddingLeft: TAB_LEFT, height: 52 }}>
        {AGENT_TABS.map((t) => {
          const on = t.id === active;
          const color = on ? accentOf(t.id) : T.sub;
          const Icon = t.icon;
          return (
            <div key={t.id} style={{ width: TAB_POS[t.id].w, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: TAB_FONT, fontWeight: on ? 650 : 500, color, whiteSpace: "nowrap" }}>
              <Icon size={16} color={on ? accentOf(t.id) : T.faint} />
              {t.label}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 48, right: 48, top: 51, height: 1, background: T.border }} />
      <div style={{ position: "absolute", top: 49, height: 3, left: x + 8, width: w - 16, background: accentOf(p > 0.5 ? to : from) }} />
    </div>
  );
}

export const accentOf = (id: TabId) => (id === "overview" ? T.red : ACCENT[id]);

// --- Generic card bits ---------------------------------------------------------------------

export function Panel({ title, icon: Icon, accent, children, style }: { title: string; icon?: LucideIcon; accent: string; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 24, display: "flex", flexDirection: "column", gap: 14, ...style }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {Icon && (
          <div style={{ width: 34, height: 34, background: alpha(accent, 0.12), display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={18} color={accent} />
          </div>
        )}
        <div style={{ fontSize: 20, fontWeight: 650, letterSpacing: "-0.015em" }}>{title}</div>
      </div>
      {children}
    </div>
  );
}

/** Grey placeholder text lines. */
export function Lines({ n = 3, widths = [100, 92, 70], color = alpha(T.ink, 0.09) }: { n?: number; widths?: number[]; color?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} style={{ height: 11, width: `${widths[i % widths.length]}%`, background: color }} />
      ))}
    </div>
  );
}

/** A thin bar filled to `value` (0–1) by `p` (0–1). */
export function Meter({ value, color, p = 1, h = 10 }: { value: number; color: string; p?: number; h?: number }) {
  return (
    <div style={{ height: h, background: alpha(color, 0.12), flex: 1 }}>
      <div style={{ height: "100%", width: `${value * p * 100}%`, background: color }} />
    </div>
  );
}

/** Springs in from `at` (for list rows and cards). */
export function In({ at, children, style, y = 18 }: { at: number; children: ReactNode; style?: CSSProperties; y?: number }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 16);
  return <div style={{ opacity: Math.min(1, s * 1.4), translate: `0 ${(1 - s) * y}px`, ...style }}>{children}</div>;
}
