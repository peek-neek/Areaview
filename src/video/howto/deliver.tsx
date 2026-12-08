import { CheckIcon, CopyIcon, DownloadIcon, GlobeIcon, ImageIcon, LinkIcon, LockIcon, MoonIcon, SunIcon, XIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { ADDRESS, REPORT } from "./app";
import { ReportPage } from "./report";
import { wordFrame } from "./timeline";
import { alpha, Btn, Camera, Cursor, Dialog, Field, HowtoScene, io, pop, pressAt, Segmented, Sfx, Spinner, T, Toast, Typed, useLocal } from "./ui";

// --- Shared bits -------------------------------------------------------------------------

/** A square checkbox tile (option-tiles in the app). */
function Tile({ label, on, w, h = 50, style, icon }: { label: string; on: number; w: number; h?: number; style?: CSSProperties; icon?: ReactNode }) {
  return (
    <div
      style={{
        position: "absolute",
        width: w,
        height: h,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "0 14px",
        border: `1px solid ${on > 0.5 ? alpha(T.ink, 0.45) : T.border}`,
        background: on > 0.5 ? alpha(T.ink, 0.03) : T.card,
        fontSize: 17,
        fontWeight: 550,
        color: on > 0.5 ? T.ink : T.sub,
        ...style,
      }}
    >
      {icon ?? (
        <div style={{ width: 20, height: 20, border: `1.5px solid ${on > 0.5 ? T.ink : alpha(T.ink, 0.3)}`, background: alpha(T.ink, on), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {on > 0.5 && <CheckIcon size={14} color="#fff" strokeWidth={3} />}
        </div>
      )}
      <span style={{ whiteSpace: "nowrap" }}>{label}</span>
    </div>
  );
}

const Label = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ position: "absolute", fontSize: 17, fontWeight: 600, color: T.ink, ...style }}>{children}</div>
);

// --- 06 · Share ---------------------------------------------------------------------------

const SHARE_TABS = ["Overview", "Amenities", "Neighbourhood", "Schools", "Commute", "Safety", "Upside", "Calculators"];
const SD = { top: 196, w: 820, left: 960 - 410 };
const S0 = SD.top + 120;
const SX = SD.left + 34;
const TILE_W = (SD.w - 68 - 30) / 4;
const shareTile = (i: number) => ({ x: SX + (i % 4) * (TILE_W + 10) + TILE_W / 2, y: S0 + 34 + Math.floor(i / 4) * 60 + 25 });
const WHO_W = (SD.w - 68 - 10) / 2;
const SHARE = {
  invited: { x: SX + WHO_W + 10 + WHO_W / 2, y: S0 + 204 + 28 },
  copy: { x: SD.left + SD.w - 34 - 72, y: S0 + 372 + 23 },
};

export function ShareScene() {
  const id = "share";
  const click = wordFrame(id, "share", 61);
  const client = wordFrame(id, "client", 112);
  const who = wordFrame(id, "who", 155);
  const copy = wordFrame(id, "copy", 193);
  const { frame } = useLocal();
  const open = click + 4;
  const offTab = 7;
  const offAt = client + 2;
  const invitedAt = who + 6;
  const copyAt = copy + 4;
  const invited = io(frame, invitedAt, invitedAt + 6);
  return (
    <HowtoScene chapter={{ n: 6, title: "Share with your client" }}>
      <Camera
        shots={[
          { at: 0, x: 1250, y: 330, s: 1.45 },
          { at: open + 4, x: 960, y: 520, s: 1.05, dur: 26 },
          { at: offAt + 4, x: 960, y: S0 + 110, s: 1.3, dur: 30 },
          { at: invitedAt + 6, x: 960, y: S0 + 230, s: 1.32, dur: 30 },
          { at: copyAt + 4, x: 1040, y: S0 + 300, s: 1.3, dur: 26 },
        ]}
      >
        <ReportPage sharePressed={pressAt(frame, click)} />
        <Dialog at={open} width={SD.w} top={SD.top} title="Share analysis" description="A view-only link. Choose what your client sees.">
          <div style={{ height: 420, position: "relative" }}>
            <Label style={{ top: 0 }}>Tabs to share</Label>
            {SHARE_TABS.map((t, i) => (
              <Tile key={t} label={t} on={i === offTab ? 1 - io(frame, offAt, offAt + 4) : 1} w={TILE_W} style={{ left: (i % 4) * (TILE_W + 10), top: 34 + Math.floor(i / 4) * 60 }} />
            ))}
            <Label style={{ top: 170 }}>Who can view</Label>
            <Tile label="Anyone with link" on={1 - invited} w={WHO_W} h={56} style={{ left: 0, top: 204 }} icon={<GlobeIcon size={19} />} />
            <Tile label="Invited only" on={invited} w={WHO_W} h={56} style={{ left: WHO_W + 10, top: 204 }} icon={<LockIcon size={19} />} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 276, opacity: invited, height: 46 * invited, overflow: "hidden" }}>
              <Field h={46}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {frame > invitedAt + 34 && (
                    <span style={{ padding: "4px 10px", background: alpha(T.ink, 0.07), fontSize: 16, display: "flex", alignItems: "center", gap: 6 }}>
                      sam.patel@gmail.com <XIcon size={13} />
                    </span>
                  )}
                  {frame <= invitedAt + 34 && <Typed text="sam.patel@gmail.com" at={invitedAt + 6} per={1.4} />}
                </span>
              </Field>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 372, display: "flex", gap: 10 }}>
              <Field h={46} style={{ flex: 1 }}>
                <LinkIcon size={16} color={T.sub} style={{ marginRight: 8 }} />
                <span style={{ color: T.sub }}>areaview.co/share/k7Qm2xPa</span>
              </Field>
              <Btn icon={frame >= copyAt ? CheckIcon : CopyIcon} variant="dark" h={46} pressed={pressAt(frame, copyAt)} style={{ width: 144 }}>
                {frame >= copyAt ? "Copied" : "Copy link"}
              </Btn>
            </div>
          </div>
        </Dialog>
        <Cursor
          appear={2}
          stops={[
            { at: 2, x: REPORT.share.x - 160, y: REPORT.share.y + 140 },
            { at: click - 1, x: REPORT.share.x, y: REPORT.share.y, dur: 24 },
            { at: offAt - 1, x: shareTile(offTab).x, y: shareTile(offTab).y, dur: 26 },
            { at: invitedAt - 1, x: SHARE.invited.x, y: SHARE.invited.y, dur: 24 },
            { at: copyAt - 1, x: SHARE.copy.x, y: SHARE.copy.y, dur: 24 },
          ]}
          clicks={[click, offAt, invitedAt, copyAt]}
        />
        <Toast at={copyAt + 4} title="Link copied" description="Copied to your clipboard." />
      </Camera>
      <Sfx at={copyAt + 4} name="ding" volume={0.22} />
    </HowtoScene>
  );
}

// --- The Download PDF dialog ---------------------------------------------------------------

const PD = { top: 160, w: 900, left: 960 - 450 };
const P0 = PD.top + 120;
const PX = PD.left + 34;
const PDF_TABS = [
  { label: "Analysis data", w: 150 },
  { label: "Agent / broker", w: 170 },
];
const SECTIONS = ["Scores", "Overview", "Story", "Amenities", "Commute", "Schools", "Safety", "Neighbourhood", "Upside", "Finances", "Marketing", "Campaign", "Playbook", "Details"];
const SEC_W = (PD.w - 68 - 3 * 10) / 4;
const secTile = (i: number) => ({ x: PX + (i % 4) * (SEC_W + 10) + SEC_W / 2, y: P0 + 100 + Math.floor(i / 4) * 54 + 22 });
const PDF = {
  agentTab: { x: PX + PDF_TABS[0].w + PDF_TABS[1].w / 2, y: P0 + 22 },
  reportTab: { x: PX + PDF_TABS[0].w / 2, y: P0 + 22 },
  dark: { x: PX + 128, y: P0 + 360 + 22 },
  download: { x: PD.left + PD.w - 34 - 80, y: P0 + 450 + 23 },
};
const BRAND = { name: "Maya Chen", brokerage: "Northcove Realty Inc., Brokerage", phone: "(905) 555-0142", email: "maya@northcoverealty.ca" };

/** Northcove Realty's (made-up) logo. */
function Logo({ size = 56, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <div style={{ width: size, height: size, background: dark ? "#e8f3ee" : "#0f5132", color: dark ? "#0f5132" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.38, fontWeight: 800, letterSpacing: "-0.04em", flexShrink: 0 }}>
      NR
    </div>
  );
}

function PdfDialog({
  at,
  out,
  agent,
  off = {},
  dark = 0,
  brand,
  downloading,
}: {
  at: number;
  out?: number;
  /** 0 = Report data, 1 = Agent / broker. */
  agent: number;
  off?: Record<number, number>;
  dark?: number;
  brand?: { logo: number; brokerage: number; phone: number; email: number; saved: number };
  downloading?: number;
}) {
  const { frame } = useLocal();
  return (
    <Dialog at={at} out={out} width={PD.w} top={PD.top} title="Download PDF" description="Choose what goes in, and how it looks.">
      <div style={{ height: 500, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 44, borderBottom: `1px solid ${T.border}`, display: "flex" }}>
          {PDF_TABS.map((t, i) => (
            <div key={t.label} style={{ width: t.w, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 600, color: Math.round(agent) === i ? T.ink : T.sub }}>
              {t.label}
            </div>
          ))}
          <div style={{ position: "absolute", bottom: -1, height: 2.5, background: T.red, left: agent * PDF_TABS[0].w + 14, width: PDF_TABS[0].w + (PDF_TABS[1].w - PDF_TABS[0].w) * agent - 28 }} />
        </div>
        {/* Report data */}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - agent, pointerEvents: "none" }}>
          <Label style={{ top: 70 }}>Sections in the PDF</Label>
          {SECTIONS.map((s, i) => (
            <Tile key={s} label={s} on={off[i] != null ? 1 - io(frame, off[i], off[i] + 4) : 1} w={SEC_W} h={44} style={{ left: (i % 4) * (SEC_W + 10), top: 100 + Math.floor(i / 4) * 54 }} />
          ))}
          <Label style={{ top: 326 }}>Theme</Label>
          <Segmented
            items={[
              { label: "Light", icon: SunIcon },
              { label: "Dark", icon: MoonIcon },
            ]}
            pick={dark}
            h={44}
            style={{ position: "absolute", left: 0, top: 360 }}
          />
          <div style={{ position: "absolute", right: 0, top: 316, width: 300, height: 100, display: "flex", gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <MiniPage key={i} dark={dark} i={i} />
            ))}
          </div>
        </div>
        {/* Agent / broker */}
        {brand && (
          <div style={{ position: "absolute", inset: 0, opacity: agent }}>
            <Label style={{ top: 70 }}>Logo</Label>
            <div style={{ position: "absolute", left: 0, top: 100, width: 170, height: 170, border: `1.5px dashed ${alpha(T.ink, 0.25)}`, display: "flex", alignItems: "center", justifyContent: "center", background: T.card }}>
              {frame < brand.logo ? (
                <div style={{ textAlign: "center", color: T.faint, fontSize: 15 }}>
                  <ImageIcon size={28} />
                  <div>Upload logo</div>
                </div>
              ) : (
                <div style={{ scale: String(pop(frame, brand.logo, 11)) }}>
                  <Logo size={120} />
                </div>
              )}
            </div>
            {(
              [
                ["Brokerage", BRAND.brokerage, brand.brokerage, 0, 0],
                ["Phone", BRAND.phone, brand.phone, 1, 0],
                ["Email", BRAND.email, brand.email, 0, 1],
                ["Website", "northcoverealty.ca", brand.email + 10, 1, 1],
              ] as const
            ).map(([label, value, at2, c, r]) => (
              <Field key={label} label={label} h={46} focus={frame >= at2 - 4 && frame < at2 + value.length * 1.1 + 6 ? 1 : 0} style={{ position: "absolute", left: 196 + c * 314, top: 70 + r * 104, width: 300 }}>
                <Typed text={value} at={at2} per={1.1} caret={false} />
              </Field>
            ))}
            <Label style={{ top: 296 }}>On every page</Label>
            <div style={{ position: "absolute", left: 0, right: 0, top: 328, height: 84, border: `1px solid ${T.border}`, background: T.bg, display: "flex", alignItems: "center", gap: 16, padding: "0 18px" }}>
              {frame >= brand.logo ? <Logo size={50} /> : <div style={{ width: 50, height: 50, background: alpha(T.ink, 0.06) }} />}
              <div style={{ width: 50, height: 50, borderRadius: 99, background: "linear-gradient(135deg,#f3c9a8,#c98b6b)" }} />
              <div>
                <div style={{ fontSize: 18, fontWeight: 650 }}>
                  {BRAND.name}
                  {frame >= brand.brokerage + 4 && <span style={{ fontWeight: 500, color: T.sub }}> · {BRAND.brokerage}</span>}
                </div>
                <div style={{ fontSize: 15, color: T.sub, marginTop: 3 }}>
                  {[frame >= brand.phone + 6 ? BRAND.phone : null, frame >= brand.email + 8 ? BRAND.email : null].filter(Boolean).join(" · ") || "Add your contact details"}
                </div>
              </div>
            </div>
            {frame >= brand.saved && (
              <div style={{ position: "absolute", left: 0, top: 440, display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 600, color: "#15803d", opacity: io(frame, brand.saved, brand.saved + 8) }}>
                <CheckIcon size={18} strokeWidth={3} /> Saved for every analysis
              </div>
            )}
          </div>
        )}
        <div style={{ position: "absolute", right: 0, top: 450, display: "flex", gap: 10 }}>
          <Btn h={46}>Cancel</Btn>
          <Btn icon={downloading != null && frame >= downloading ? undefined : DownloadIcon} variant="primary" h={46} pressed={downloading != null ? pressAt(frame, downloading) : 0} style={{ width: 160 }}>
            {downloading != null && frame >= downloading ? (
              <>
                <Spinner size={18} color="#fff" /> Preparing…
              </>
            ) : (
              "Download"
            )}
          </Btn>
        </div>
      </div>
    </Dialog>
  );
}

/** A thumbnail page of the PDF preview. */
function MiniPage({ dark, i }: { dark: number; i: number }) {
  const bg = dark > 0.5 ? "#1c1c1a" : "#fff";
  const line = dark > 0.5 ? "rgba(255,255,255,0.18)" : alpha(T.ink, 0.1);
  return (
    <div style={{ flex: 1, background: bg, border: `1px solid ${T.border}`, padding: 8, display: "flex", flexDirection: "column", gap: 5 }}>
      <div style={{ height: i === 0 ? 34 : 8, background: i === 0 ? "#8aa0a8" : T.red, width: i === 0 ? "100%" : "40%" }} />
      {[90, 70, 80].map((w, k) => (
        <div key={k} style={{ height: 5, width: `${w}%`, background: line }} />
      ))}
    </div>
  );
}

// --- 07 · Agent details ----------------------------------------------------------------------

export function AgentScene() {
  const id = "agent";
  const pdf = wordFrame(id, "pdf", 51);
  const agentW = wordFrame(id, "agent", 123);
  const logo = wordFrame(id, "logo", 181);
  const brokerage = wordFrame(id, "brokerage", 208);
  const phone = wordFrame(id, "phone", 238);
  const email = wordFrame(id, "email", 247);
  const saved = wordFrame(id, "saved", 282);
  const { frame } = useLocal();
  const open = pdf + 4;
  const tabAt = agentW + 4;
  const agent = io(frame, tabAt, tabAt + 10);
  return (
    <HowtoScene chapter={{ n: 7, title: "Add your agent details" }}>
      <Camera
        shots={[
          { at: 0, x: 1300, y: 330, s: 1.4 },
          { at: open + 6, x: 960, y: 560, s: 1.0, dur: 26 },
          { at: tabAt - 4, x: 820, y: P0 + 60, s: 1.4, dur: 36 },
          { at: logo + 6, x: 960, y: P0 + 200, s: 1.32, dur: 40 },
          { at: saved + 10, x: 960, y: P0 + 320, s: 1.28, dur: 44 },
        ]}
      >
        <ReportPage pdfPressed={pressAt(frame, pdf)} />
        <PdfDialog at={open} agent={agent} brand={{ logo, brokerage, phone, email, saved }} />
        <Cursor
          appear={4}
          stops={[
            { at: 4, x: REPORT.pdf.x - 200, y: REPORT.pdf.y + 160 },
            { at: pdf - 1, x: REPORT.pdf.x, y: REPORT.pdf.y, dur: 26 },
            { at: tabAt - 1, x: PDF.agentTab.x, y: PDF.agentTab.y, dur: 28 },
            { at: logo - 3, x: PX + 85, y: P0 + 185, dur: 24 },
            { at: brokerage - 3, x: PX + 196 + 150, y: P0 + 70 + 52, dur: 18 },
            { at: phone - 3, x: PX + 196 + 314 + 150, y: P0 + 70 + 52, dur: 16 },
            { at: email - 1, x: PX + 196 + 150, y: P0 + 174 + 52, dur: 10 },
          ]}
          clicks={[pdf, tabAt, logo - 3]}
          hideAt={email + 30}
        />
      </Camera>
      <Sfx at={logo} name="shutter-modern" volume={0.18} />
      <Sfx at={saved} name="ding" volume={0.2} />
    </HowtoScene>
  );
}

// --- 08 · PDF ----------------------------------------------------------------------------------

export function PdfScene() {
  const id = "pdf";
  const sections = wordFrame(id, "sections", 23);
  const need = wordFrame(id, "need", 39);
  const dark = wordFrame(id, "dark", 81);
  const download = wordFrame(id, "download", 102);
  const polished = wordFrame(id, "polished", 138);
  const branded = wordFrame(id, "branded", 162);
  const { frame } = useLocal();
  const backAt = 6;
  const agent = 1 - io(frame, backAt, backAt + 10);
  const offA = sections + 4;
  const offB = need + 2;
  const darkAt = dark - 1;
  const dl = download + 2;
  const close = dl + 20;
  const darkP = io(frame, darkAt, darkAt + 6);
  return (
    <HowtoScene chapter={{ n: 8, title: "Download a branded PDF" }}>
      <Camera
        shots={[
          { at: 0, x: 960, y: P0 + 160, s: 1.2 },
          { at: offA + 4, x: 960, y: P0 + 170, s: 1.28, dur: 30 },
          { at: darkAt + 4, x: 1000, y: P0 + 340, s: 1.3, dur: 36 },
          { at: close + 10, x: 960, y: 560, s: 1.0, dur: 26 },
        ]}
      >
        <ReportPage />
        <PdfDialog at={-20} out={close} agent={agent} off={{ 11: offA, 13: offB }} dark={darkP} downloading={dl} />
        <Cursor
          appear={0}
          stops={[
            { at: 0, x: PDF.agentTab.x, y: PDF.agentTab.y + 30 },
            { at: backAt - 1, x: PDF.reportTab.x, y: PDF.reportTab.y, dur: 6 },
            { at: offA - 1, x: secTile(11).x, y: secTile(11).y, dur: 16 },
            { at: offB - 1, x: secTile(13).x, y: secTile(13).y, dur: 12 },
            { at: darkAt - 1, x: PDF.dark.x, y: PDF.dark.y, dur: 20 },
            { at: dl - 1, x: PDF.download.x, y: PDF.download.y, dur: 16 },
          ]}
          clicks={[backAt, offA, offB, darkAt, dl]}
          hideAt={close}
        />
      </Camera>
      <PdfPages at={close + 4} branded={branded} polished={polished} />
      <Sfx at={close + 6} name="page-turn" volume={0.3} />
      <Sfx at={close + 14} name="page-turn" volume={0.22} />
    </HowtoScene>
  );
}

/** The finished PDF: three dark pages fanning out, the agent's footer on each. */
function PdfPages({ at, branded, polished }: { at: number; branded: number; polished: number }) {
  const { frame } = useLocal();
  if (frame < at - 2) return null;
  const veil = io(frame, at - 4, at + 10);
  const glow = frame >= branded && frame < branded + 40 ? Math.sin(((frame - branded) / 40) * Math.PI) : 0;
  const pages = [
    { rot: -9, x: -400, y: 30 },
    { rot: 0, x: 0, y: -10 },
    { rot: 9, x: 400, y: 30 },
  ];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2400 }}>
      <AbsoluteFill style={{ background: alpha(T.bg, 0.85 * veil), backdropFilter: `blur(${8 * veil}px)` }} />
      {pages.map((p, i) => {
        const s = pop(frame, at + i * 5, 15);
        const settle = io(frame, polished, polished + 40);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 420,
              height: 594,
              background: "#1c1c1a",
              color: "#fff",
              boxShadow: "0 50px 100px -30px rgba(0,0,0,0.5)",
              opacity: Math.min(1, s * 1.4),
              translate: `${p.x * s}px ${p.y + (1 - s) * 160 - settle * 10}px`,
              rotate: `${p.rot * s}deg`,
              scale: String(0.8 + 0.2 * s + (i === 1 ? settle * 0.04 : 0)),
              zIndex: i === 1 ? 2 : 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <PageBody i={i} />
            <div style={{ marginTop: "auto", height: 70, borderTop: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", gap: 12, padding: "0 20px", background: glow > 0 ? `rgba(207,26,16,${0.25 * glow})` : undefined }}>
              <Logo size={38} dark />
              <div style={{ lineHeight: 1.3 }}>
                <div style={{ fontSize: 14, fontWeight: 650 }}>{BRAND.name}</div>
                <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.6)" }}>{BRAND.brokerage} · {BRAND.phone}</div>
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

function PageBody({ i }: { i: number }) {
  const line = "rgba(255,255,255,0.14)";
  if (i === 1) {
    return (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Img src={staticFile("images/report-cover-home.jpg")} style={{ width: "100%", height: 250, objectFit: "cover" }} />
        <div style={{ padding: 22 }}>
          <div style={{ fontSize: 12, letterSpacing: "0.12em", color: "#ff6b5e", fontWeight: 700 }}>NEIGHBOURHOOD ANALYSIS</div>
          <div style={{ marginTop: 8, fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em" }}>{ADDRESS}</div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,0.6)", marginTop: 4 }}>Maple Cove, ON · Detached · 4 bd · 3 ba</div>
          <div style={{ marginTop: 20, display: "flex", gap: 8 }}>
            {["Sell 4/5", "Rent 4/5", "Buy 4/5"].map((t) => (
              <div key={t} style={{ padding: "6px 10px", border: "1px solid rgba(255,255,255,0.2)", fontSize: 13, fontWeight: 600 }}>{t}</div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  const title = i === 0 ? "Scores" : "Amenities";
  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{title}</div>
      {[0.8, 0.62, 0.9, 0.55, 0.72].map((v, k) => (
        <div key={k} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 90, height: 8, background: line }} />
          <div style={{ flex: 1, height: 10, background: "rgba(255,255,255,0.08)" }}>
            <div style={{ height: "100%", width: `${v * 100}%`, background: ["#2563eb", "#0f766e", "#7c3aed", "#16a34a", "#ea580c"][k] }} />
          </div>
        </div>
      ))}
      {[95, 80, 88, 60].map((w, k) => (
        <div key={k} style={{ height: 7, width: `${w}%`, background: line }} />
      ))}
    </div>
  );
}
