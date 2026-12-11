import {
  Building2Icon,
  CarIcon,
  CheckIcon,
  CopyIcon,
  FileDownIcon,
  FootprintsIcon,
  GlobeIcon,
  KeyRoundIcon,
  LinkIcon,
  Loader2Icon,
  LockIcon,
  LockOpenIcon,
  type LucideIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  SearchIcon,
  Share2Icon,
  ShieldCheckIcon,
  SparklesIcon,
  TimerIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ADDRESS, PLACE } from "../../howto/app";
import { alpha, io, T, Typed, useLocal } from "../../howto/ui";
import { ACCENT, BrandMark, fontFamily } from "../../launch/kit";
import { AGENT_TABS } from "../../launch/tabs";

// The Share and Leads films' pieces: the Share dialog (share-report-button.tsx),
// the buyer's branded page (share/[token]/page.tsx with lead-capture.tsx), and
// the agent behind it. Maya Chen and Northcove Realty are made up.

export const AGENT = {
  name: "Maya Chen",
  brokerage: "Northcove Realty Inc., Brokerage",
  phone: "(905) 555-0142",
  email: "maya@northcoverealty.ca",
  website: "northcoverealty.ca",
};
export const SHARE_URL = "areaview.co/share/k7Qm2xPa";

/** 42 Willow Harbour's section scores (the Compare film's side A). */
export const SCORES = { amenities: 4.6, neighbourhood: 3.7, schools: 3.9, commute: 4.1, safety: 4.2, upside: 4.3 } as const;

/** Tabs a link can share, in the buyer's order (SHAREABLE_TABS). */
export const SHARE_TABS = ["overview", "amenities", "neighbourhood", "schools", "commute", "safety", "upside", "calculators"] as const;
export type ShareTab = (typeof SHARE_TABS)[number];
/** What a Pro link opens before the buyer confirms their contact (PREVIEW_TABS). */
export const PREVIEW: ShareTab[] = ["overview", "calculators"];

export const tabInfo = (id: ShareTab) => AGENT_TABS.find((t) => t.id === id)!;
export const tabColor = (id: ShareTab) => ACCENT[id];

/** The market score's colour for a 1–5 score (MARKET_LEVELS). */
const levelColor = (s: number) => ["#d10001", "#ea580c", "#ca8a04", "#65a30d", "#16a34a"][Math.min(5, Math.max(1, Math.round(s))) - 1];

/** Five segments filled to the score (score-bar.tsx). */
export function ScoreBar({ score, p = 1, w = 160, h = 7 }: { score: number; p?: number; w?: number; h?: number }) {
  const color = levelColor(score);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 3, width: w, height: h }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ background: T.muted }}>
          <div style={{ height: "100%", width: `${Math.max(0, Math.min(1, score * p - (i - 1))) * 100}%`, background: color }} />
        </div>
      ))}
    </div>
  );
}

/** A section icon on its tinted square (IconTile). */
export function Square({ icon: Icon, color, size = 34, solid = false, style }: { icon: LucideIcon; color: string; size?: number; solid?: boolean; style?: CSSProperties }) {
  return (
    <div style={{ width: size, height: size, flexShrink: 0, background: solid ? color : alpha(color, 0.13), color: solid ? "#fff" : color, display: "flex", alignItems: "center", justifyContent: "center", ...style }}>
      <Icon size={size * 0.5} strokeWidth={2.1} />
    </div>
  );
}

/** Northcove Realty's (made-up) logo, as the agent's avatar. */
export function AgentAvatar({ size = 72, badge = false }: { size?: number; badge?: boolean }) {
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <div data-round style={{ width: size, height: size, borderRadius: 99, background: "#fff", boxShadow: `0 8px 20px -8px rgba(0,0,0,0.35), 0 0 0 ${size > 50 ? 4 : 2}px #fff`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: size * 0.62, height: size * 0.62, background: "#0f5132", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.24, fontWeight: 800, letterSpacing: "-0.04em" }}>NR</div>
      </div>
      {badge && (
        <div style={{ position: "absolute", right: -5, bottom: -5, width: size * 0.34, height: size * 0.34, background: "#10b981", border: "3px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <SparklesIcon size={size * 0.19} color="#fff" />
        </div>
      )}
    </div>
  );
}

/** A red outline that marks what the narration names. */
export function Glow({ on, inset = -8, style }: { on: number; inset?: number; style?: CSSProperties }) {
  if (on <= 0) return null;
  return <div style={{ position: "absolute", inset, border: `2.5px solid ${alpha(T.red, on)}`, background: alpha(T.red, 0.05 * on), boxShadow: `0 0 0 ${6 * on}px ${alpha(T.red, 0.08 * on)}`, pointerEvents: "none", ...style }} />;
}

// --- The Share dialog ---------------------------------------------------------------

const D = { x: 370, top: 150, w: 1180, p: 36 };
const BY = D.top + 190;
const IW = D.w - D.p * 2;
const LW = 600;
const RX = D.x + D.p + LW + 36;
const RW = IW - LW - 36;
const TW = (LW - 20) / 3;
const TH = 92;

/** Points on the stage the camera and cursor aim at. */
export const SHARE_DIALOG = {
  tile: (id: ShareTab) => {
    const i = SHARE_TABS.indexOf(id);
    return { x: D.x + D.p + (i % 3) * (TW + 10) + TW / 2, y: BY + 40 + Math.floor(i / 3) * (TH + 10) + TH / 2 };
  },
  desc: { x: 960, y: D.top + 146 },
  tiles: { x: D.x + D.p + LW / 2, y: BY + 190 },
  note: { x: D.x + D.p + LW / 2, y: BY + 374 },
  who: { x: RX + RW / 2, y: BY + 110 },
  anyone: { x: RX + RW / 4, y: BY + 61 },
  listing: { x: RX + RW / 2, y: BY + 196 },
  link: { x: RX + RW / 2, y: BY + 328 },
  copy: { x: RX + RW - 52, y: BY + 330 },
  create: { x: D.x + D.w - D.p - 118, y: BY + 434 },
  center: { x: 960, y: D.top + 342 },
};

/**
 * "Share analysis": the tabs as tiles on the left, who can view and the
 * listing link on the right, and the link once it's made. `off` turns tiles
 * off at given frames; `createdAt` is when the link exists (and is copied);
 * `copyAt` is a later press on Copy.
 */
export function ShareDialog({
  at,
  off = {},
  descGlow = 0,
  noteGlow = 0,
  whoGlow = 0,
  listingAt,
  listing = "",
  pressAt,
  createdAt,
  copyAt,
}: {
  at: number;
  off?: Partial<Record<ShareTab, number>>;
  descGlow?: number;
  noteGlow?: number;
  whoGlow?: number;
  listingAt?: number;
  listing?: string;
  pressAt?: number;
  createdAt?: number;
  copyAt?: number;
}) {
  const { frame } = useLocal();
  const p = io(frame, at, at + 14);
  if (p <= 0) return null;
  const on = (id: ShareTab) => (off[id] == null ? 1 : 1 - io(frame, off[id]!, off[id]! + 5));
  const count = SHARE_TABS.filter((id) => on(id) > 0.5).length;
  const created = createdAt != null ? io(frame, createdAt, createdAt + 12) : 0;
  const saving = pressAt != null && frame >= pressAt && (createdAt == null || frame < createdAt);
  const within = (t: number | undefined) => t != null && frame >= t && frame < t + 45;
  const copied = within(createdAt) || within(copyAt);
  const copyPressed = copyAt != null && frame >= copyAt - 2 && frame <= copyAt + 6 ? 1 - Math.abs(frame - copyAt - 1) / 5 : 0;
  const listingFocus = listingAt != null && frame >= listingAt - 6 && frame < listingAt + listing.length * 0.8 + 14 ? 1 : 0;
  const pressed = pressAt != null && frame >= pressAt - 2 && frame <= pressAt + 6 ? 1 - Math.abs(frame - pressAt - 1) / 5 : 0;
  return (
    <>
      <div style={{ position: "absolute", left: 160, top: 130, width: 1600, height: 880, background: alpha(T.ink, 0.25 * p) }} />
      <div style={{ position: "absolute", left: D.x, top: D.top, width: D.w, height: 684, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 50px 100px -30px rgba(22,22,20,0.35)", fontFamily, color: T.ink, opacity: p, scale: String(0.96 + p * 0.04) }}>
        <div style={{ position: "absolute", left: D.p, top: D.p }}>
          <Square icon={Share2Icon} color="#155dfc" size={48} />
        </div>
        <div style={{ position: "absolute", left: D.p, top: 100, fontSize: 27, fontWeight: 650, letterSpacing: "-0.02em" }}>Share analysis</div>
        <div style={{ position: "absolute", left: D.p - 10, top: 136, padding: "2px 10px", fontSize: 18, lineHeight: "26px", color: T.sub }}>
          <Glow on={descGlow} inset={-4} />
          People with the link see the tabs you choose, view only.{" "}
          <span style={{ color: descGlow > 0.5 ? T.ink : undefined, fontWeight: descGlow > 0.5 ? 600 : undefined }}>Marketing, Playbook, Video, your private note and chat stay with you.</span>
        </div>

        {/* What to share */}
        <div style={{ position: "absolute", left: D.p, top: BY - D.top, width: LW }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 24 }}>
            <span style={{ fontSize: 17, fontWeight: 600 }}>What to share</span>
            <span style={{ fontSize: 15, color: T.faint }}>
              {count} of 8 <span style={{ color: T.ink, fontWeight: 500, marginLeft: 6 }}>{count === 8 ? "Only overview" : "Select all"}</span>
            </span>
          </div>
          {SHARE_TABS.map((id, i) => {
            const o = on(id);
            const t = tabInfo(id);
            const c = tabColor(id);
            return (
              <div key={id} style={{ position: "absolute", left: (i % 3) * (TW + 10), top: 40 + Math.floor(i / 3) * (TH + 10), width: TW, height: TH, border: `1px solid ${o > 0.5 ? c : T.border}`, background: o > 0.5 ? alpha(c, 0.07) : T.card, boxShadow: o > 0.5 ? "0 6px 16px -10px rgba(0,0,0,0.3)" : undefined, padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <Square icon={t.icon} color={c} size={32} style={{ filter: o > 0.5 ? undefined : "grayscale(1)", opacity: 0.6 + 0.4 * o }} />
                <div style={{ fontSize: 16, fontWeight: 600, color: o > 0.5 ? T.ink : T.faint }}>{t.label}</div>
                <div style={{ position: "absolute", right: 11, top: 11, width: 20, height: 20, border: o > 0.5 ? "none" : `1px solid ${alpha(T.ink, 0.2)}`, background: o > 0.5 ? c : undefined, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {o > 0.5 && <CheckIcon size={14} color="#fff" strokeWidth={3} />}
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", top: 352, display: "flex", gap: 8, fontSize: 15, lineHeight: "22px", color: noteGlow > 0.5 ? T.ink : T.sub, fontWeight: noteGlow > 0.5 ? 550 : 400 }}>
            <Glow on={noteGlow} inset={-8} />
            <LockIcon size={16} style={{ marginTop: 3, flexShrink: 0 }} />
            Buyers see Overview and Calculators right away. The other tabs unlock once they confirm their email or phone, and they show up in your leads.
          </div>
        </div>

        <div style={{ position: "absolute", left: D.p + LW + 18, top: BY - D.top, width: 1, height: 400, background: T.border }} />

        {/* Who can view, listing link, link */}
        <div style={{ position: "absolute", left: RX - D.x, top: BY - D.top, width: RW }}>
          <div style={{ fontSize: 17, fontWeight: 600, height: 24 }}>Who can view</div>
          <div style={{ position: "absolute", top: 36, left: 0, right: 0, height: 50, display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${T.border}` }}>
            <Glow on={whoGlow} inset={-6} />
            {[
              { label: "Anyone with link", icon: GlobeIcon, on: true },
              { label: "Invited only", icon: LockIcon, on: false },
            ].map((o) => (
              <div key={o.label} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, fontWeight: 550, background: o.on ? T.ink : T.card, color: o.on ? "#fff" : T.sub }}>
                <o.icon size={17} /> {o.label}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", top: 96, fontSize: 15, color: whoGlow > 0.5 ? T.ink : T.faint, fontWeight: whoGlow > 0.5 ? 600 : 400 }}>No sign-in needed.</div>

          <div style={{ position: "absolute", top: 140, fontSize: 17, fontWeight: 600 }}>
            Listing link <span style={{ fontWeight: 400, color: T.faint }}>(optional)</span>
          </div>
          <div style={{ position: "absolute", top: 172, left: 0, right: 0, height: 48, border: `1px solid ${listingFocus ? alpha(T.ink, 0.55) : T.border}`, boxShadow: listingFocus ? `0 0 0 3px ${alpha(T.ink, 0.08)}` : undefined, display: "flex", alignItems: "center", padding: "0 14px", fontSize: 17, whiteSpace: "nowrap", overflow: "hidden" }}>
            {listingAt != null && frame >= listingAt ? <Typed text={listing} at={listingAt} per={0.8} caret={listingFocus > 0} /> : <span style={{ color: T.faint }}>realtor.ca/real-estate/…</span>}
          </div>
          <div style={{ position: "absolute", top: 228, fontSize: 15, color: T.faint }}>The address on the shared page opens it. Empty: Google Maps.</div>

          <div style={{ position: "absolute", top: 272, left: 0, right: 0, opacity: created, translate: `0 ${(1 - created) * 10}px` }}>
            <div style={{ fontSize: 17, fontWeight: 600 }}>Link</div>
            <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
              <div style={{ flex: 1, height: 48, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 14px", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 15, background: copied ? alpha("#155dfc", 0.08) : undefined }}>{SHARE_URL}</div>
              <div style={{ height: 48, padding: "0 16px", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 550, scale: String(1 - copyPressed * 0.05) }}>
                {copied ? <CheckIcon size={17} /> : <CopyIcon size={17} />} {copied ? "Copied" : "Copy"}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ position: "absolute", left: D.p, right: D.p, top: BY - D.top + 410, height: 48, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 16, fontWeight: 550, color: "#dc2626", opacity: created, padding: "0 12px", marginLeft: -12 }}>Stop sharing</div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ height: 48, padding: "0 20px", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", fontSize: 16, fontWeight: 550 }}>{created > 0.5 ? "Done" : "Cancel"}</div>
            {created < 0.5 && (
              <div style={{ height: 48, width: 236, background: T.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 9, fontSize: 16, fontWeight: 600, scale: String(1 - pressed * 0.05) }}>
                {saving ? <Loader2Icon size={18} style={{ rotate: `${frame * 14}deg` }} /> : <LinkIcon size={18} />} Create &amp; copy link
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// --- The buyer's page, in a browser -----------------------------------------------------

/** The shared page's own header: logo, "Analyze a property", the Walk | Car toggle. */
function ShareHeader() {
  return (
    <div style={{ height: 60, background: alpha("#ffffff", 0.85), borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 32px", gap: 12 }}>
      <BrandMark size={30} draw={false} />
      <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em" }}>Areaview</div>
      <div style={{ flex: 1 }} />
      <div style={{ height: 38, padding: "0 14px", border: `1px solid ${T.border}`, background: T.card, display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 550 }}>
        <SearchIcon size={16} /> Analyze a property
      </div>
      <div style={{ height: 38, display: "flex", border: `1px solid ${T.border}`, background: T.card, padding: 3 }}>
        <div style={{ width: 40, background: T.ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <FootprintsIcon size={16} />
        </div>
        <div style={{ width: 40, color: T.sub, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CarIcon size={16} />
        </div>
      </div>
    </div>
  );
}

/** The browser window holding a shared page. */
export function ShareWindow({ children, url = SHARE_URL }: { children: ReactNode; url?: string }) {
  return (
    <div style={{ position: "absolute", left: 160, top: 130, width: 1600, height: 880, background: T.bg, border: `1px solid ${T.border}`, borderRadius: 14, overflow: "hidden", boxShadow: "0 60px 120px -40px rgba(22,22,20,0.32), 0 2px 10px rgba(22,22,20,0.05)", fontFamily, color: T.ink }}>
      <div style={{ height: 44, background: "#efedea", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 8 }}>
        {["#ec6a5e", "#f4bf4f", "#61c554"].map((c) => (
          <div data-round key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />
        ))}
        <div style={{ marginLeft: 380, width: 600, height: 28, borderRadius: 8, background: "#fff", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 14, color: T.sub }}>
          <span style={{ fontSize: 12 }}>🔒</span>
          {url}
        </div>
      </div>
      <ShareHeader />
      <div style={{ position: "relative", height: 880 - 104, overflow: "hidden" }}>{children}</div>
    </div>
  );
}

/** Where the shared page's parts sit, in page coordinates (add 234 for the stage). */
export const PAGE = { heroTop: 22, headerTop: 176, tabsTop: 262, contentTop: 336, left: 40, width: 1520 };

const PROMISES: [LucideIcon, string][] = [
  [ShieldCheckIcon, "Free"],
  [TimerIcon, "30 seconds"],
  [KeyRoundIcon, "No account"],
];

/** "Prepared for you by": the agent, ways to reach them, and the unlock button. */
export function AgentHero({ unlocked = 0, ctaPressed = 0, glowName = 0 }: { unlocked?: number; ctaPressed?: number; glowName?: number }) {
  return (
    <div style={{ position: "absolute", left: PAGE.left, top: PAGE.heroTop, width: PAGE.width, height: 132, background: T.card, border: `1px solid ${T.border}`, overflow: "hidden", display: "flex", alignItems: "center", padding: "0 28px", gap: 28 }}>
      <div data-round style={{ position: "absolute", left: -60, top: -110, width: 300, height: 300, borderRadius: 999, background: alpha(T.red, 0.1), filter: "blur(50px)" }} />
      <div data-round style={{ position: "absolute", left: 480, top: -120, width: 260, height: 260, borderRadius: 999, background: alpha("#7c3aed", 0.1), filter: "blur(50px)" }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 18, flex: 1 }}>
        <Glow on={glowName} inset={-12} />
        <AgentAvatar size={74} badge />
        <div>
          <div style={{ fontSize: 13, fontWeight: 650, letterSpacing: "0.12em", color: T.red }}>PREPARED FOR YOU BY</div>
          <div style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.02em", marginTop: 2 }}>{AGENT.name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 16, color: T.sub, marginTop: 2 }}>
            <Building2Icon size={15} /> {AGENT.brokerage}
          </div>
        </div>
      </div>
      <div style={{ position: "relative", display: "flex", gap: 10 }}>
        {(
          [
            [PhoneIcon, "#16a34a", "Call", AGENT.phone],
            [MailIcon, "#155dfc", "Email", AGENT.email],
            [GlobeIcon, "#7c3aed", "Website", AGENT.website],
          ] as const
        ).map(([I, c, label, detail]) => (
          <div key={label} style={{ height: 56, padding: "0 16px 0 8px", border: `1px solid ${T.border}`, background: alpha("#ffffff", 0.8), display: "flex", alignItems: "center", gap: 10 }}>
            <Square icon={I} color={c} size={36} />
            <div>
              <div style={{ fontSize: 15, fontWeight: 650 }}>{label}</div>
              <div style={{ fontSize: 13, color: T.faint, maxWidth: 190, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{detail}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: "relative", alignSelf: "stretch", width: 1, background: T.border, margin: "26px 0" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
        <div style={{ height: 50, padding: "0 22px", background: T.red, color: "#fff", display: "flex", alignItems: "center", gap: 9, fontSize: 17, fontWeight: 650, scale: String(1 - ctaPressed * 0.05) }}>
          {unlocked > 0.5 ? <FileDownIcon size={18} /> : <LockOpenIcon size={18} />} {unlocked > 0.5 ? "Get the full analysis" : "Unlock the full analysis"}
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 14, color: T.faint }}>
          {PROMISES.map(([I, l]) => (
            <span key={l} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <I size={15} color="#059669" /> {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The report's read-only header on the shared page: address, place, facts, market score. */
export function SharedReportHeader() {
  return (
    <>
      <div style={{ position: "absolute", left: PAGE.left, top: PAGE.headerTop, fontSize: 34, fontWeight: 650, letterSpacing: "-0.035em" }}>{ADDRESS}</div>
      <div style={{ position: "absolute", left: PAGE.left, top: PAGE.headerTop + 50, display: "flex", gap: 20, fontSize: 16, color: T.sub }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <MapPinIcon size={15} /> {PLACE}
        </span>
        <span>Detached · 4 bd · 3 ba · $1,349,000</span>
      </div>
      <div style={{ position: "absolute", right: 40, top: PAGE.headerTop + 2, width: 300, height: 66, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 16px", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, color: "#4d7c0f", fontWeight: 600 }}>Sell / rent / buy</div>
          <div style={{ fontSize: 18, fontWeight: 650 }}>Easy, 4 of 5</div>
        </div>
        <div style={{ display: "flex", gap: 3 }}>
          {["#dc2626", "#ea580c", "#ca8a04", "#65a30d", alpha(T.ink, 0.1)].map((b, i) => (
            <div key={i} style={{ width: 9, height: 28, background: b }} />
          ))}
        </div>
      </div>
    </>
  );
}

/** The buyer's tab order: what opens first, then what's locked (report-dashboard.tsx). */
export const buyerTabs = (locked: boolean): ShareTab[] => (locked ? [...PREVIEW, ...SHARE_TABS.filter((t) => !PREVIEW.includes(t))] : [...SHARE_TABS]);

export const buyerTabW = (id: ShareTab, locked: boolean) => Math.round(tabInfo(id).label.length * 9 + 24 + 28 + 10 + (locked && !PREVIEW.includes(id) ? 18 : 0));

/** A buyer tab's centre on the stage. */
export function buyerTabCenter(id: ShareTab, locked: boolean) {
  let x = 160 + PAGE.left;
  for (const t of buyerTabs(locked)) {
    const w = buyerTabW(t, locked);
    if (t === id) return { x: x + w / 2, y: 234 + PAGE.tabsTop + 26 };
    x += w + 4;
  }
  return { x, y: 234 + PAGE.tabsTop + 26 };
}

/** The shared tabs; locked ones carry a lock until `unlocked` turns 1. */
export function BuyerTabs({ active, unlocked = 0 }: { active: ShareTab; unlocked?: number }) {
  const locked = unlocked < 0.5;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: PAGE.tabsTop, height: 54, borderBottom: `1px solid ${T.border}`, display: "flex", gap: 4, paddingLeft: PAGE.left }}>
      {buyerTabs(locked).map((id) => {
        const t = tabInfo(id);
        const c = tabColor(id);
        const on = id === active;
        const isLocked = locked && !PREVIEW.includes(id);
        return (
          <div key={id} style={{ width: buyerTabW(id, locked), position: "relative", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, fontWeight: 550, color: on ? T.ink : T.faint }}>
            <Square icon={t.icon} color={c} size={28} solid={on} style={{ opacity: on ? 1 : 0.75 }} />
            {t.label}
            {isLocked && <LockIcon size={13} color={alpha(T.ink, 0.45)} />}
            {on && <div style={{ position: "absolute", left: 6, right: 6, bottom: -1, height: 3, background: c }} />}
          </div>
        );
      })}
    </div>
  );
}

/** One section's score tile on the Overview; locked ones say "See why". */
export function KpiTile({ id, locked, at = -100, glow = 0, glowWhy = 0 }: { id: Exclude<ShareTab, "overview" | "calculators">; locked: boolean; at?: number; glow?: number; glowWhy?: number }) {
  const { frame } = useLocal();
  const t = tabInfo(id);
  const c = tabColor(id);
  const s = SCORES[id];
  return (
    <div style={{ position: "relative", background: T.card, border: `1px solid ${T.border}`, padding: 18, display: "flex", flexDirection: "column", gap: 10, height: 150 }}>
      <Glow on={glow} inset={-4} />
      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: 600, color: T.sub }}>
        <Square icon={t.icon} color={c} size={30} /> {t.label}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontSize: 36, fontWeight: 650, letterSpacing: "-0.03em" }}>{s.toFixed(1)}</span>
        <span style={{ fontSize: 15, color: T.faint }}>/ 5</span>
      </div>
      <ScoreBar score={s} w={190} p={io(frame, at, at + 24)} />
      <div style={{ position: "relative", width: "fit-content", display: "flex", alignItems: "center", gap: 5, fontSize: 14, fontWeight: 550, color: locked ? T.red : T.sub }}>
        <Glow on={glowWhy} inset={-6} />
        {locked ? (
          <>
            <LockIcon size={13} /> See why
          </>
        ) : (
          "Open section"
        )}
      </div>
    </div>
  );
}
