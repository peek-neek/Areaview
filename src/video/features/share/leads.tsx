import {
  ArrowDownUpIcon,
  BadgeCheckIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CopyIcon,
  FileDownIcon,
  FootprintsIcon,
  LayoutGridIcon,
  Loader2Icon,
  LockIcon,
  LockOpenIcon,
  MailIcon,
  MessageSquareIcon,
  SparklesIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ADDRESS, FULL_ADDRESS } from "../../howto/app";
import { alpha, io, pop, T, useLocal } from "../../howto/ui";
import { fontFamily } from "../../launch/kit";
import { AGENT, Glow, KpiTile, PAGE, ScoreBar, SCORES, Square, tabColor, tabInfo } from "./parts";

// The Leads film's pieces: the locked tab and the unlock form a buyer sees
// (locked-tab-panel.tsx, lead-dialog.tsx), the agent's email, and the
// Leads tab (leads-tab.tsx, lead-status-select.tsx). The people are made up.

export const BUYER = { name: "Priya Shah", email: "priya.shah@gmail.com", phone: "(416) 555-0199", e164: "+14165550199" };
export const CODE = "482916";

// --- The buyer's Overview and a locked tab ------------------------------------------------

const KPI_IDS = ["amenities", "schools", "commute", "safety", "neighbourhood", "upside"] as const;

/** Where the Overview's score tiles sit (stage), for the camera. */
export const KPI_ROW = { y: 234 + PAGE.contentTop + 75 };

/** A score tile's centre, and its "See why" link, on the stage. */
export function kpiTile(id: (typeof KPI_IDS)[number]) {
  const w = (PAGE.width - 14 * 5) / 6;
  const x = 160 + PAGE.left + KPI_IDS.indexOf(id) * (w + 14) + w / 2;
  const top = 234 + PAGE.contentTop;
  return { x, y: top + 75, why: { x: x - w / 2 + 18 + 34, y: top + 130 } };
}

/** The Overview on a locked link: real scores, "See why", the neighbourhood story, Fast facts blurred. */
export function LockedOverview({ glowScores = 0, glowTile, glowWhy = 0 }: { glowScores?: number; glowTile?: { id: (typeof KPI_IDS)[number]; on: number }; glowWhy?: number }) {
  return (
    <div style={{ position: "absolute", left: PAGE.left, width: PAGE.width, top: PAGE.contentTop }}>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 14 }}>
        <Glow on={glowScores} inset={-8} />
        {KPI_IDS.map((id) => (
          <KpiTile key={id} id={id} locked glow={glowTile?.id === id ? glowTile.on : 0} glowWhy={glowWhy} />
        ))}
      </div>
      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14, height: 250 }}>
        <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 18, fontWeight: 650 }}>
            <Square icon={FootprintsIcon} color={tabColor("neighbourhood")} size={30} /> A day in the neighbourhood
          </div>
          <div style={{ marginTop: 16, borderLeft: "3px solid #b45309", paddingLeft: 12, fontSize: 18, fontWeight: 650, lineHeight: 1.35 }}>A quiet, leafy street five minutes from the lake, with a grocery store and a café within a short walk.</div>
          <div style={{ marginTop: 12, fontSize: 15, lineHeight: 1.55, color: T.sub }}>Mornings start with a walk to the waterfront trail. Kids walk to Willow Harbour Public School, and the GO station is a short drive for the downtown commute…</div>
        </div>
        <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 22, position: "relative", overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 18, fontWeight: 650 }}>
            <Square icon={SparklesIcon} color={T.red} size={30} /> Fast facts
          </div>
          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, filter: "blur(3px)" }}>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} style={{ display: "flex", gap: 10 }}>
                <div style={{ width: 34, height: 34, background: alpha(T.ink, 0.08) }} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                  <div style={{ height: 9, width: "70%", background: alpha(T.ink, 0.1) }} />
                  <div style={{ height: 9, width: "45%", background: alpha(T.ink, 0.07) }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: "50%", top: 120, translate: "-50% 0", padding: "12px 16px", background: alpha("#ffffff", 0.92), boxShadow: "0 1px 3px rgba(0,0,0,0.08)", textAlign: "center", fontSize: 15, color: T.sub, width: 300 }}>
            Nearest groceries, transit, schools and more.
            <div style={{ margin: "10px auto 0", width: "fit-content", height: 38, padding: "0 14px", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 7, fontSize: 15, fontWeight: 550, color: T.ink }}>
              <LockIcon size={15} /> Unlock to see them
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The locked card's geometry: its top (page) and the unlock button's centre (stage). */
export const LOCKED_CARD = { top: PAGE.contentTop + 10, w: 480, h: 424 };
export const UNLOCK_BUTTON = { x: 960, y: 234 + LOCKED_CARD.top + 307 };

/**
 * A locked tab: its shape blurred (its data never left the server), under a
 * card with the real score and the unlock button.
 */
export function LockedPanel({ id, glowScore = 0, glowLock = 0, pressed = 0 }: { id: "amenities"; glowScore?: number; glowLock?: number; pressed?: number }) {
  const t = tabInfo(id);
  const c = tabColor(id);
  const s = SCORES[id];
  const abs = (top: number, extra: CSSProperties = {}): CSSProperties => ({ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", ...extra });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: PAGE.contentTop, bottom: 0 }}>
      {/* The tab's outline, blurred */}
      <div style={{ position: "absolute", left: PAGE.left, width: PAGE.width, top: 0, display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, filter: "blur(3px)", opacity: 0.8 }}>
        <div style={{ height: 420, background: "linear-gradient(135deg,#dfe7e4,#ece9e4)", border: `1px solid ${T.border}` }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} style={{ height: 60, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 12, padding: "0 14px" }}>
              <div style={{ width: 30, height: 30, background: alpha(c, 0.2) }} />
              <div style={{ flex: 1, height: 10, background: alpha(T.ink, 0.1) }} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to bottom, transparent, ${alpha("#f4f1ef", 0.3)} 40%, ${alpha("#f4f1ef", 0.85)})` }} />
      <div style={{ position: "absolute", left: 800 - LOCKED_CARD.w / 2, top: 10, width: LOCKED_CARD.w, height: LOCKED_CARD.h, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 24px 64px -20px rgba(0,0,0,0.35)", overflow: "hidden", textAlign: "center" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: c }} />
        <div data-round style={{ position: "absolute", left: "50%", top: -70, width: 170, height: 170, translate: "-50% 0", borderRadius: 999, background: alpha(c, 0.25), filter: "blur(40px)" }} />
        <div style={abs(24)}>
          <Square icon={t.icon} color={c} size={56} style={{ boxShadow: `0 0 0 6px ${alpha(c, 0.07)}` }} />
        </div>
        <div style={abs(94, { fontSize: 15, fontWeight: 650, color: c })}>{t.label} score</div>
        <div style={abs(114, { alignItems: "baseline", gap: 8 })}>
          <div style={{ position: "relative" }}>
            <Glow on={glowScore} inset={-8} />
            <span style={{ fontSize: 48, fontWeight: 650, letterSpacing: "-0.04em", lineHeight: 1 }}>{s.toFixed(1)}</span>
            <span style={{ fontSize: 18, color: T.faint, marginLeft: 6 }}>/ 5</span>
          </div>
        </div>
        <div style={abs(176)}>
          <ScoreBar score={s} w={180} />
        </div>
        <div style={abs(198, { fontSize: 20, fontWeight: 650 })}>See what&apos;s behind the score</div>
        <div style={{ position: "absolute", left: 40, right: 40, top: 228, fontSize: 15, lineHeight: "21px", color: T.sub }}>Groceries, cafés, parks and more nearby, on a map with walking times.</div>
        <div style={abs(284)}>
          <div style={{ height: 46, padding: "0 18px", background: T.red, color: "#fff", display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 650, scale: String(1 - pressed * 0.05) }}>
            <LockOpenIcon size={17} /> Unlock the full analysis
          </div>
        </div>
        <div style={abs(342, { fontSize: 14, color: T.faint })}>Free · no account · one-time code</div>
        <div style={{ position: "absolute", left: 40, right: 40, top: 370 }}>
          <Glow on={glowLock} inset={-8} />
          <div style={{ height: 8, background: T.muted }}>
            <div style={{ height: "100%", width: "25%", background: T.ink }} />
          </div>
          <div style={{ marginTop: 7, fontSize: 14, color: T.faint, textAlign: "left", display: "flex", alignItems: "center", gap: 6 }}>
            <LockIcon size={13} /> You&apos;re seeing 2 of 8 sections
          </div>
        </div>
      </div>
    </div>
  );
}

// --- The unlock form ------------------------------------------------------------------------

const DW = 660;
const DP = 34;
const HEIGHTS = { form: 708, code: 414, done: 322 };
/** The dialog's left edge and its top for a height (centred on the stage). */
const DX = 960 - DW / 2;
const dTop = (h: number) => 540 - h / 2;

/** Points the cursor aims at. */
export const LEAD_DIALOG = {
  text: { x: DX + DP + (DW - 2 * DP) / 4, y: dTop(HEIGHTS.form) + 530 },
  consent: { x: DX + DP + 12, y: dTop(HEIGHTS.form) + 588 },
  send: { x: DX + DW - DP - 72, y: dTop(HEIGHTS.form) + 650 },
  fields: { x: 960, y: dTop(HEIGHTS.form) + 380 },
  otp: { x: 960, y: dTop(HEIGHTS.code) + 264 },
  see: { x: DX + DW - DP - 92, y: dTop(HEIGHTS.done) + 260 },
};

const UNLOCKS = ["amenities", "schools", "commute", "safety", "neighbourhood", "upside"] as const;

function Input({ label, value, filled, style, placeholder }: { label: string; value: string; filled: number; style?: CSSProperties; placeholder?: string }) {
  return (
    <div style={{ position: "absolute", ...style }}>
      <div style={{ fontSize: 16, fontWeight: 600, height: 22 }}>{label}</div>
      <div style={{ marginTop: 6, height: 48, border: `1px solid ${T.border}`, background: filled > 0 ? `color-mix(in oklch, #e8f0fe ${Math.round(100 * filled)}%, white)` : T.card, display: "flex", alignItems: "center", padding: "0 14px", fontSize: 17, whiteSpace: "nowrap", overflow: "hidden" }}>
        {filled > 0 ? <span style={{ opacity: Math.min(1, filled * 3) }}>{value}</span> : <span style={{ color: T.faint }}>{placeholder}</span>}
      </div>
    </div>
  );
}

function Media({ icon: Icon, tone }: { icon: typeof MailIcon; tone: "default" | "info" | "success" }) {
  const c = tone === "success" ? "#16a34a" : tone === "info" ? "#155dfc" : T.ink;
  return (
    <div style={{ width: 48, height: 48, background: alpha(c, tone === "default" ? 0.07 : 0.12), color: c, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Icon size={24} />
    </div>
  );
}

function Btn({ children, dark, w, pressed = 0, icon }: { children: ReactNode; dark?: boolean; w?: number; pressed?: number; icon?: ReactNode }) {
  return (
    <div style={{ height: 48, width: w, padding: w ? undefined : "0 18px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, fontWeight: 600, background: dark ? T.red : T.card, color: dark ? "#fff" : T.ink, border: dark ? `1px solid ${T.red}` : `1px solid ${T.border}`, scale: String(1 - pressed * 0.05) }}>
      {icon}
      {children}
    </div>
  );
}

const press = (frame: number, at?: number) => (at != null && frame >= at - 2 && frame <= at + 6 ? 1 - Math.abs(frame - at - 1) / 5 : 0);

/**
 * "Unlock the full analysis": name, email and phone (filled by the browser
 * at `fillAt`), a code by text, then the code, then "You're in".
 */
export function LeadDialog({ at, out, fillAt, consentAt, sendAt, codeAt, digitsAt, doneAt, seeAt, textGlow = 0 }: { at: number; out?: number; fillAt: number; consentAt: number; sendAt: number; codeAt: number; digitsAt: number; doneAt: number; seeAt?: number; textGlow?: number }) {
  const { frame } = useLocal();
  const p = io(frame, at, at + 14) * (out == null ? 1 : 1 - io(frame, out, out + 10));
  if (p <= 0) return null;
  const step = frame < codeAt ? 0 : frame < doneAt ? 1 : 2;
  const h = io(frame, codeAt, codeAt + 12, HEIGHTS.form, HEIGHTS.code) + io(frame, doneAt, doneAt + 12, 0, HEIGHTS.done - HEIGHTS.code);
  const fade = (from: number, to?: number) => io(frame, from, from + 10) * (to == null ? 1 : 1 - io(frame, to - 6, to));
  const filled = io(frame, fillAt, fillAt + 8);
  const consent = frame >= consentAt;
  const sending = frame >= sendAt && frame < codeAt;
  const typed = Math.max(0, Math.min(6, Math.floor((frame - digitsAt) / 4) + 1));
  const verifying = typed === 6 && frame < doneAt;
  return (
    <>
      <div style={{ position: "absolute", left: 160, top: 130, width: 1600, height: 880, background: alpha(T.ink, 0.28 * p) }} />
      <div style={{ position: "absolute", left: DX, top: dTop(h), width: DW, height: h, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 50px 100px -30px rgba(22,22,20,0.35)", fontFamily, color: T.ink, opacity: p, scale: String(0.96 + p * 0.04), overflow: "hidden" }}>
        {/* Three steps, as three bars */}
        <div style={{ position: "absolute", left: DP, right: DP + 36, top: DP, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ height: 5, background: T.muted }}>
              <div style={{ height: "100%", background: T.red, width: `${io(frame, i === 0 ? -100 : i === 1 ? codeAt : doneAt, (i === 0 ? -100 : i === 1 ? codeAt : doneAt) + 14) * 100}%` }} />
            </div>
          ))}
        </div>

        {step === 0 && (
          <div style={{ position: "absolute", inset: 0, opacity: 1 - io(frame, codeAt - 6, codeAt) }}>
            <div style={{ position: "absolute", left: DP, top: 62 }}>
              <Media icon={LockOpenIcon} tone="default" />
            </div>
            <div style={{ position: "absolute", left: DP, top: 124, fontSize: 26, fontWeight: 650, letterSpacing: "-0.02em" }}>Unlock the full analysis</div>
            <div style={{ position: "absolute", left: DP, top: 162, fontSize: 17, color: T.sub }}>From {AGENT.name}. We&apos;ll send a one-time code to confirm it&apos;s you.</div>
            <div style={{ position: "absolute", left: DP, right: DP, top: 200, display: "flex", flexWrap: "wrap", gap: 7 }}>
              {UNLOCKS.map((id) => (
                <div key={id} style={{ height: 32, display: "flex", alignItems: "center", gap: 7, padding: "0 11px 0 4px", background: alpha("#f4f1ef", 0.9), fontSize: 14, fontWeight: 550 }}>
                  <Square icon={tabInfo(id).icon} color={tabColor(id)} size={24} /> {tabInfo(id).label}
                </div>
              ))}
              <div style={{ height: 32, display: "flex", alignItems: "center", gap: 7, padding: "0 11px 0 4px", background: alpha("#f4f1ef", 0.9), fontSize: 14, fontWeight: 550 }}>
                <Square icon={FileDownIcon} color={T.red} size={24} /> PDF
              </div>
            </div>
            <Input label="Full name" value={BUYER.name} filled={filled} style={{ left: DP, right: DP, top: 286 }} />
            <Input label="Email" value={BUYER.email} filled={filled} style={{ left: DP, width: (DW - 2 * DP - 16) / 2, top: 382 }} />
            <Input label="Phone" value={BUYER.phone} filled={filled} placeholder="(416) 555-1234" style={{ left: DP + (DW - 2 * DP - 16) / 2 + 16, width: (DW - 2 * DP - 16) / 2, top: 382 }} />
            <div style={{ position: "absolute", left: DP, top: 478, fontSize: 16, fontWeight: 600 }}>Send my code by</div>
            <div style={{ position: "absolute", left: DP, right: DP, top: 506, height: 48, display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${T.border}` }}>
              <Glow on={textGlow} inset={-6} />
              <div style={{ background: T.ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, fontWeight: 550 }}>
                <MessageSquareIcon size={17} /> Text message
              </div>
              <div style={{ color: T.sub, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, fontWeight: 550 }}>
                <MailIcon size={17} /> Email
              </div>
            </div>
            <div style={{ position: "absolute", left: DP, top: 576, display: "flex", alignItems: "center", gap: 12, fontSize: 16 }}>
              <div style={{ width: 24, height: 24, border: consent ? "none" : `1.5px solid ${alpha(T.ink, 0.3)}`, background: consent ? T.ink : T.card, display: "flex", alignItems: "center", justifyContent: "center", scale: consent ? String(0.7 + 0.3 * pop(frame, consentAt, 12)) : undefined }}>
                {consent && <CheckIcon size={16} color="#fff" strokeWidth={3} />}
              </div>
              {AGENT.name} may contact me about this property.
            </div>
            <div style={{ position: "absolute", right: DP, top: 626, display: "flex", gap: 10 }}>
              <Btn>Cancel</Btn>
              <Btn dark w={144} pressed={press(frame, sendAt)} icon={sending ? <Loader2Icon size={17} style={{ rotate: `${frame * 14}deg` }} /> : undefined}>
                Send code
              </Btn>
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{ position: "absolute", inset: 0, opacity: fade(codeAt + 2, doneAt) }}>
            <div style={{ position: "absolute", left: DP, top: 62 }}>
              <Media icon={MessageSquareIcon} tone="info" />
            </div>
            <div style={{ position: "absolute", left: DP, top: 124, fontSize: 26, fontWeight: 650, letterSpacing: "-0.02em" }}>Check your phone</div>
            <div style={{ position: "absolute", left: DP, right: DP, top: 162, fontSize: 17, lineHeight: "24px", color: T.sub }}>
              Enter the 6-digit code sent to <span style={{ color: T.ink, fontWeight: 600 }}>•••-•••-0199</span>. It expires in 10 minutes.
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center" }}>
              {CODE.split("").map((d, i) => (
                <div key={i} style={{ width: 68, height: 68, border: `1px solid ${i === typed && !verifying ? alpha(T.ink, 0.6) : T.border}`, marginLeft: i ? -1 : 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 650, boxShadow: i === typed && !verifying ? `0 0 0 3px ${alpha(T.ink, 0.08)}` : undefined, opacity: verifying ? 0.6 : 1 }}>
                  {i < typed && <span style={{ display: "inline-block", scale: String(0.6 + 0.4 * pop(frame, digitsAt + i * 4, 14)) }}>{d}</span>}
                </div>
              ))}
            </div>
            <div style={{ position: "absolute", left: DP, right: DP, top: 332, display: "flex", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 4, fontSize: 16, fontWeight: 550 }}>
                <div style={{ height: 48, padding: "0 14px", display: "flex", alignItems: "center" }}>Change details</div>
                <div style={{ height: 48, padding: "0 14px", display: "flex", alignItems: "center" }}>Resend code</div>
              </div>
              <Btn dark w={124} icon={verifying ? <Loader2Icon size={17} style={{ rotate: `${frame * 14}deg` }} /> : undefined}>
                Verify
              </Btn>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ position: "absolute", inset: 0, opacity: fade(doneAt + 2) }}>
            <div style={{ position: "absolute", left: DP, top: 62, scale: String(0.6 + 0.4 * pop(frame, doneAt + 2, 11)) }}>
              <Media icon={CircleCheckIcon} tone="success" />
            </div>
            <div style={{ position: "absolute", left: DP, top: 124, fontSize: 26, fontWeight: 650, letterSpacing: "-0.02em" }}>You&apos;re in. The full analysis is open</div>
            <div style={{ position: "absolute", left: DP, right: DP, top: 162, fontSize: 17, lineHeight: "24px", color: T.sub }}>Every section is unlocked on this device. We&apos;ve also emailed you the PDF link. {AGENT.name} will be in touch.</div>
            <div style={{ position: "absolute", right: DP, top: 236, display: "flex", gap: 10 }}>
              <Btn icon={<FileDownIcon size={17} />}>Download PDF</Btn>
              <Btn dark w={184} pressed={press(frame, seeAt)}>
                See the analysis
              </Btn>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** The code arriving on the buyer's phone, as a notification banner. */
export function SmsBanner({ at, out }: { at: number; out?: number }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 14);
  const o = out == null ? 1 : 1 - io(frame, out, out + 10);
  if (frame < at) return null;
  return (
    <div data-round style={{ position: "absolute", right: 60, top: 30 + (1 - s) * -140, width: 470, padding: "16px 18px", borderRadius: 24, background: alpha("#ffffff", 0.96), boxShadow: "0 24px 50px -16px rgba(0,0,0,0.35)", display: "flex", gap: 14, fontFamily, color: T.ink, opacity: o, zIndex: 50 }}>
      <div data-round style={{ width: 46, height: 46, borderRadius: 12, background: "linear-gradient(#5df27a,#1fc140)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <MessageSquareIcon size={24} color="#fff" fill="#fff" />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: T.faint, fontWeight: 600, letterSpacing: "0.04em" }}>
          <span>MESSAGES</span>
          <span>now</span>
        </div>
        <div style={{ fontSize: 18, marginTop: 3 }}>
          Your verification code is <b>{CODE}</b>
        </div>
      </div>
    </div>
  );
}

// --- The agent's side ------------------------------------------------------------------------

/** The new-lead email (notifyAgentOfLead), opened. */
export function LeadEmail({ at, glowVerified = 0 }: { at: number; glowVerified?: number }) {
  const { frame } = useLocal();
  const rows: [string, string, boolean][] = [
    ["Name", BUYER.name, false],
    ["Email", BUYER.email, false],
    ["Phone", BUYER.e164, true],
    ["Property", FULL_ADDRESS, false],
  ];
  return (
    <div data-round style={{ width: 800, background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 60px 120px -30px rgba(0,0,0,0.7)", fontFamily, color: T.ink }}>
      <div style={{ padding: "26px 32px 20px", borderBottom: "1px solid #ececef" }}>
        <div style={{ fontSize: 27, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.25 }}>New lead for {ADDRESS}: {BUYER.name}</div>
        <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 12 }}>
          <div data-round style={{ width: 40, height: 40, borderRadius: 99, background: T.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 18 }}>A</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>Areaview</div>
            <div style={{ fontSize: 14, color: T.faint }}>to {AGENT.email} · reply-to {BUYER.email}</div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 14, color: T.faint }}>9:41 AM</div>
        </div>
      </div>
      <div style={{ padding: "24px 32px 30px", fontSize: 19, lineHeight: 1.5 }}>
        <div style={{ opacity: io(frame, at + 6, at + 16) }}>
          <b>{BUYER.name}</b> asked for your analysis on {FULL_ADDRESS} and verified by text.
        </div>
        <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "110px 1fr", rowGap: 8 }}>
          {rows.map(([k, v, verified], i) => {
            const o = io(frame, at + 12 + i * 4, at + 22 + i * 4);
            return [
              <div key={`${k}-k`} style={{ color: T.faint, opacity: o }}>
                {k}
              </div>,
              <div key={`${k}-v`} style={{ opacity: o, display: "flex", alignItems: "center", gap: 10 }}>
                {v}
                {verified && (
                  <span style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 5, padding: "1px 10px", fontSize: 16, fontWeight: 650, color: "#15803d", background: alpha("#16a34a", 0.1 + 0.12 * glowVerified), scale: String(1 + 0.12 * glowVerified * (1 - io(frame, at + 60, at + 80))) }}>
                    <CheckIcon size={15} strokeWidth={3} /> verified
                  </span>
                )}
              </div>,
            ];
          })}
        </div>
        <div style={{ marginTop: 20, color: "#155dfc", textDecoration: "underline", opacity: io(frame, at + 30, at + 40) }}>See all leads for this property</div>
      </div>
    </div>
  );
}

/** The same email as a desktop notification. */
export function MailNotification({ at, out }: { at: number; out?: number }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 14);
  const o = out == null ? 1 : 1 - io(frame, out, out + 10);
  if (frame < at || o <= 0) return null;
  return (
    <div data-round style={{ position: "absolute", right: 40, top: 40, width: 520, padding: "16px 18px", borderRadius: 18, background: alpha("#fbfbfa", 0.97), border: `1px solid ${T.border}`, boxShadow: "0 30px 60px -20px rgba(0,0,0,0.35)", display: "flex", gap: 14, fontFamily, color: T.ink, opacity: o, translate: `${(1 - s) * 560}px 0`, zIndex: 50 }}>
      <div data-round style={{ width: 48, height: 48, borderRadius: 12, background: "linear-gradient(#5fb2ff,#1f6fe5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <MailIcon size={26} color="#fff" />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 650 }}>
          <span>Areaview</span>
          <span style={{ color: T.faint, fontWeight: 500 }}>now</span>
        </div>
        <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>New lead for {ADDRESS}: {BUYER.name}</div>
        <div style={{ fontSize: 15, color: T.sub, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{BUYER.name} asked for your analysis on {ADDRESS} and verified by text.</div>
      </div>
    </div>
  );
}

// --- The Leads tab ---------------------------------------------------------------------------

type Status = "new" | "interested" | "contacted";
const STATUS: Record<Status, { label: string; color: string }> = {
  new: { label: "New lead", color: "#ef4444" },
  interested: { label: "Interested", color: "#f97316" },
  contacted: { label: "Contacted", color: "#22c55e" },
};

type Lead = { name: string; email: string; emailOk: boolean; phone: string; phoneOk: boolean; when: string; code: string | null; status: Status };
const LEADS: Lead[] = [
  { name: BUYER.name, email: BUYER.email, emailOk: false, phone: BUYER.phone, phoneOk: true, when: "Dec 8, 9:41 a.m.", code: "Verified (text)", status: "new" },
  { name: "Daniel Okafor", email: "d.okafor@outlook.com", emailOk: true, phone: "(905) 555-0177", phoneOk: false, when: "Dec 7, 6:15 p.m.", code: "Verified (email)", status: "interested" },
  { name: "Mei Lin", email: "mei.lin@gmail.com", emailOk: false, phone: "(647) 555-0123", phoneOk: true, when: "Dec 6, 11:02 a.m.", code: "Verified (text)", status: "contacted" },
  { name: "Alex Romero", email: "alex.romero@gmail.com", emailOk: false, phone: "(289) 555-0110", phoneOk: false, when: "Dec 6, 8:30 a.m.", code: null, status: "new" },
];

const COLS = [210, 200, 380, 270, 210];
const ROW_H = 66;
const HEAD_H = 48;
/** Stage points in the Leads tab (with the page scrolled by 300). */
export const LEADS_TAB = (() => {
  const left = 160 + 48;
  const tableTop = 234 + 446 - 300 + 56;
  const row = (i: number) => tableTop + HEAD_H + i * ROW_H + ROW_H / 2;
  return {
    select: { x: left + 16 + 85, y: row(0) },
    item: (i: number) => ({ x: left + 16 + 110, y: row(0) + 51 + i * 42 }),
    row0: row(0),
    tableTop,
    left,
  };
})();

function Dot({ s }: { s: Status }) {
  return <span data-round style={{ width: 11, height: 11, borderRadius: 99, background: STATUS[s].color, flexShrink: 0 }} />;
}

/**
 * The Leads tab: status filters with counts, the sort, and the table. The
 * first lead slides in at `arriveAt`; its follow-up menu opens at `menuAt`,
 * the pointer runs down it as `hover` says, and Contacted is picked at `pickAt`.
 */
export function LeadsBody({ arriveAt, menuAt, hover, pickAt }: { arriveAt: number; menuAt: number; hover: number; pickAt: number }) {
  const { frame } = useLocal();
  const picked = frame >= pickAt;
  const leads = LEADS.map((l, i) => (i === 0 && picked ? { ...l, status: "contacted" as Status } : l));
  const counts = { all: leads.length, new: 0, interested: 0, contacted: 0 };
  for (const l of leads) counts[l.status]++;
  const arrive = io(frame, arriveAt, arriveAt + 12);
  const flash = io(frame, arriveAt + 6, arriveAt + 14) * (1 - io(frame, arriveAt + 30, arriveAt + 54));
  const menu = io(frame, menuAt, menuAt + 6) * (1 - io(frame, pickAt + 2, pickAt + 8));
  return (
    <div style={{ position: "relative", fontFamily, color: T.ink }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 42 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {(
            [
              ["all", "All", null],
              ["new", "New lead", "new"],
              ["interested", "Interested", "interested"],
              ["contacted", "Contacted", "contacted"],
            ] as const
          ).map(([k, label, s]) => (
            <div key={k} style={{ height: 42, display: "flex", alignItems: "center", gap: 9, padding: "0 14px 0 6px", border: `1px solid ${k === "all" ? alpha(T.ink, 0.4) : T.border}`, background: T.card, fontSize: 16, fontWeight: 550 }}>
              <span style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: s ? alpha(STATUS[s].color, 0.14) : T.ink }}>{s ? <Dot s={s} /> : <LayoutGridIcon size={15} color="#fff" />}</span>
              {label}
              <span style={{ fontSize: 14, color: T.faint }}>{counts[k]}</span>
            </div>
          ))}
        </div>
        <div style={{ height: 40, width: 200, border: `1px solid ${T.border}`, background: T.card, display: "flex", alignItems: "center", gap: 9, padding: "0 12px", fontSize: 15 }}>
          <ArrowDownUpIcon size={15} color={T.faint} /> Newest first
          <ChevronDownIcon size={15} color={T.faint} style={{ marginLeft: "auto" }} />
        </div>
      </div>
      <div style={{ marginTop: 14, background: T.card, border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ height: HEAD_H, display: "flex", alignItems: "center", padding: "0 16px", borderBottom: `1px solid ${T.border}`, fontSize: 15, fontWeight: 600, color: T.sub }}>
          {["Follow-up", "Name", "Email", "Phone", "Requested", "Code"].map((c, i) => (
            <div key={c} style={{ width: COLS[i], flex: i === 5 ? 1 : undefined }}>
              {c}
            </div>
          ))}
        </div>
        <div style={{ position: "relative" }}>
          {leads.map((l, i) => {
            const first = i === 0;
            const shift = first ? 0 : (1 - arrive) * -ROW_H;
            return (
              <div key={l.name} style={{ height: ROW_H, display: "flex", alignItems: "center", padding: "0 16px", borderBottom: i < leads.length - 1 ? `1px solid ${T.border}` : undefined, fontSize: 16, translate: `0 ${shift}px`, opacity: first ? arrive : 1, background: first ? alpha("#65a30d", 0.1 * flash) : T.card }}>
                <div style={{ width: COLS[0] }}>
                  <div style={{ width: 170, height: 38, border: `1px solid ${first && menu > 0 ? alpha(T.ink, 0.5) : T.border}`, display: "flex", alignItems: "center", gap: 8, padding: "0 10px", fontSize: 15 }}>
                    <Dot s={l.status} /> {STATUS[l.status].label}
                    <ChevronDownIcon size={15} color={T.faint} style={{ marginLeft: "auto" }} />
                  </div>
                </div>
                <div style={{ width: COLS[1], fontWeight: 600 }}>{l.name}</div>
                <div style={{ width: COLS[2], display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ textDecoration: "underline", textDecorationColor: alpha(T.ink, 0.25), textUnderlineOffset: 4 }}>{l.email}</span>
                  {l.emailOk && <BadgeCheckIcon size={17} color={T.red} />}
                  <CopyIcon size={14} color={T.faint} />
                </div>
                <div style={{ width: COLS[3], display: "flex", alignItems: "center", gap: 7 }}>
                  <span style={{ textDecoration: "underline", textDecorationColor: alpha(T.ink, 0.25), textUnderlineOffset: 4 }}>{l.phone}</span>
                  {l.phoneOk && <BadgeCheckIcon size={17} color={T.red} />}
                  <CopyIcon size={14} color={T.faint} />
                </div>
                <div style={{ width: COLS[4], color: T.sub }}>{l.when}</div>
                <div style={{ flex: 1 }}>
                  {l.code ? (
                    <span style={{ padding: "4px 10px", background: T.muted, fontSize: 14, fontWeight: 550 }}>{l.code}</span>
                  ) : (
                    <span style={{ padding: "3px 10px", border: `1px solid ${T.border}`, fontSize: 14, color: T.faint }}>Didn&apos;t finish</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* The follow-up menu on the first lead */}
      {menu > 0 && (
        <div style={{ position: "absolute", left: 16, top: 42 + 14 + HEAD_H + ROW_H / 2 + 19 + 6, width: 210, padding: 5, background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 20px 40px -16px rgba(0,0,0,0.3)", opacity: menu, translate: `0 ${(1 - menu) * -6}px`, zIndex: 5 }}>
          {(["new", "interested", "contacted"] as const).map((s, i) => {
            const on = Math.round(hover) === i;
            const current = (picked ? "contacted" : "new") === s;
            return (
              <div key={s} style={{ height: 42, display: "flex", alignItems: "center", gap: 10, padding: "0 12px", fontSize: 16, background: on ? T.muted : undefined }}>
                <Dot s={s} /> {STATUS[s].label}
                {current && <CheckIcon size={16} style={{ marginLeft: "auto" }} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
