import { ArrowRightIcon, EyeIcon, GlobeIcon, HouseIcon, InboxIcon, LinkIcon, ListIcon, type LucideIcon, ShieldCheckIcon, Share2Icon, SparklesIcon, UserIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { REPORT, tabCenter } from "../../howto/app";
import { ReportPage, TabContent } from "../../howto/report";
import { alpha, Camera, Cursor, io, pop, pressAt, Sfx, T, Toast, useLocal } from "../../howto/ui";
import { ACCENT, Backdrop, BrandMark, C, fontFamily, SceneShell, Words } from "../../launch/kit";
import { Beat } from "../kit";
import { BuyerCalculators, CALC } from "./calc";
import { KPI_ROW, kpiTile, LEAD_DIALOG, LeadDialog, LEADS_TAB, LeadsBody, LockedOverview, LockedPanel, MailNotification, SmsBanner, UNLOCK_BUTTON } from "./leads";
import { AGENT, AgentAvatar, AgentHero, BuyerTabs, buyerTabCenter, buyerTabW, Glow, PAGE, SHARE_DIALOG, SHARE_URL, ShareDialog, SharedReportHeader, ShareWindow, type ShareTab } from "./parts";
import { wordFrame } from "./timeline";

const LIME = ACCENT.leads;
const PHOTO = "images/hero-home.jpg";

/** A red outline around a buyer tab (stage coordinates). */
function TabGlow({ id, on }: { id: ShareTab; on: number }) {
  if (on <= 0) return null;
  const c = buyerTabCenter(id, true);
  const w = buyerTabW(id, true);
  return (
    <div style={{ position: "absolute", left: c.x - w / 2, top: c.y - 24, width: w, height: 48 }}>
      <Glow on={on} inset={-2} />
    </div>
  );
}

/** A dark chip that pops in: where the link goes, what the code is for. */
function Chip({ icon: Icon, label, at, color = alpha("#ffffff", 0.12), size = 24 }: { icon: LucideIcon; label: string; at: number; color?: string; size?: number }) {
  const { frame } = useLocal();
  const p = pop(frame, at - 2, 12);
  if (p <= 0) return null;
  const h = size * 2.6;
  return (
    <div style={{ height: h, padding: `0 ${size}px 0 ${size * 0.45}px`, background: T.ink, color: "#fff", display: "flex", alignItems: "center", gap: size * 0.5, fontSize: size, fontWeight: 650, letterSpacing: "-0.01em", fontFamily, scale: String(0.7 + 0.3 * p), opacity: Math.min(1, p * 1.6), boxShadow: "0 22px 44px -20px rgba(0,0,0,0.55)" }}>
      <div style={{ width: h - size * 0.8, height: h - size * 0.8, background: color, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={size * 0.95} />
      </div>
      {label}
    </div>
  );
}

/** Where the buyer's shared page starts framed, so the cut from Post to Tease lines up. */
const BUYER_SHOT = { x: 960, y: 400, s: 1.2 };

// --- 1 · Hook: 1,200 views, not one name ----------------------------------------------------------

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** The agent's listing, its views climbing, and a row of viewers with no names. */
function ViewsCard({ countFrom, countTo, nameAt }: { countFrom: number; countTo: number; nameAt: number }) {
  const { frame } = useLocal();
  const views = Math.round(easeOut(io(frame, countFrom, countTo)) * 1200);
  const unknown = io(frame, nameAt - 2, nameAt + 6);
  const faces = 9;
  return (
    <div data-round style={{ width: 660, background: "#fff", borderRadius: 18, overflow: "hidden", boxShadow: "0 60px 120px -30px rgba(0,0,0,0.7)", fontFamily, color: T.ink }}>
      <div style={{ position: "relative", height: 300 }}>
        <Img src={staticFile(PHOTO)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", left: 18, top: 18, padding: "6px 12px", background: "#fff", fontSize: 15, fontWeight: 700, letterSpacing: "0.06em" }}>YOUR LISTING</div>
      </div>
      <div style={{ padding: "22px 26px 26px" }}>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>42 Willow Harbour Ln</div>
        <div style={{ fontSize: 18, color: T.sub, marginTop: 2 }}>Maple Cove, ON · $1,349,000</div>
        <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div style={{ padding: "14px 16px", border: `1px solid ${T.border}`, background: T.bg }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 15, color: T.sub }}>
              <EyeIcon size={16} /> Views this week
            </div>
            <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{views.toLocaleString("en-CA")}</div>
          </div>
          <div style={{ padding: "14px 16px", border: `1px solid ${unknown > 0.5 ? alpha("#dc2626", 0.5) : T.border}`, background: unknown > 0.5 ? alpha("#dc2626", 0.06) : T.bg }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 15, color: T.sub }}>
              <UserIcon size={16} /> Buyers you can name
            </div>
            <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.04em", color: "#dc2626" }}>0</div>
          </div>
        </div>
        <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 8 }}>
          {Array.from({ length: faces }, (_, i) => {
            const on = io(frame, countFrom + i * 5, countFrom + i * 5 + 8);
            const q = io(frame, nameAt + i * 2 - 2, nameAt + i * 2 + 6);
            return (
              <div data-round key={i} style={{ width: 48, height: 48, borderRadius: 99, background: q > 0.5 ? alpha("#dc2626", 0.1) : T.muted, border: `1.5px solid ${q > 0.5 ? alpha("#dc2626", 0.45) : T.border}`, display: "flex", alignItems: "center", justifyContent: "center", opacity: on, scale: String(0.6 + 0.4 * on), color: q > 0.5 ? "#dc2626" : T.faint, fontSize: 24, fontWeight: 800 }}>
                {q > 0.5 ? "?" : <UserIcon size={22} />}
              </div>
            );
          })}
          <div style={{ marginLeft: 6, fontSize: 17, fontWeight: 600, color: T.sub, opacity: io(frame, countTo - 10, countTo) }}>+{Math.max(0, views - faces).toLocaleString("en-CA")}</div>
        </div>
      </div>
    </div>
  );
}

export function HookScene() {
  const id = "hook";
  const { frame } = useLocal();
  const n = wordFrame(id, "1", 6);
  const people = wordFrame(id, "people", 27);
  const viewed = wordFrame(id, "viewed", 43);
  const listing = wordFrame(id, "listing", 64);
  const week = wordFrame(id, "week", 81);
  const you = wordFrame(id, "you", 100);
  const cant = wordFrame(id, "cant", 103);
  const name = wordFrame(id, "name", 115);
  const single = wordFrame(id, "single", 122);
  const one = wordFrame(id, "one", 128);
  const card = pop(frame, 0, 16);
  const dim = io(frame, you - 4, you + 6);
  const shake = frame >= name && frame < name + 14 ? Math.sin((frame - name) * 2.4) * (14 - (frame - name)) * 1.1 : 0;
  return (
    <SceneShell exit={8}>
      <Backdrop dark glow={C.red} glowAt="72% 45%" />
      <div style={{ position: "absolute", left: 140, top: 230, width: 900, color: "#fff", fontFamily }}>
        <div style={{ opacity: 1 - dim * 0.55 }}>
          <Beat
            words={[
              { w: "1,200", at: n, color: "#ff5a4f" },
              { w: "people", at: people },
            ]}
            style={{ fontSize: 132, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 }}
          />
          <Beat
            words={[
              { w: "viewed", at: viewed },
              { w: "your", at: viewed + 10 },
              { w: "listing", at: listing },
              { w: "this", at: listing + 6 },
              { w: "week.", at: week },
            ]}
            style={{ marginTop: 14, fontSize: 64, fontWeight: 700, letterSpacing: "-0.04em", color: alpha("#ffffff", 0.8) }}
          />
        </div>
        <Beat
          words={[
            { w: "You", at: you },
            { w: "can't", at: cant },
            { w: "name", at: name },
          ]}
          style={{ marginTop: 70, fontSize: 96, fontWeight: 800, letterSpacing: "-0.055em", lineHeight: 1 }}
        />
        <Beat
          words={[
            { w: "a", at: single - 4 },
            { w: "single", at: single, color: "#ff5a4f" },
            { w: "one.", at: one, color: "#ff5a4f", pop: true },
          ]}
          style={{ marginTop: 6, fontSize: 96, fontWeight: 800, letterSpacing: "-0.055em", lineHeight: 1 }}
        />
      </div>
      <div style={{ position: "absolute", left: 1110 + shake, top: 170 + (1 - card) * 700, rotate: `${2 - card * 3}deg` }}>
        <ViewsCard countFrom={n} countTo={week + 4} nameAt={name} />
      </div>
      <Sfx at={0} name="whoosh" volume={0.24} />
      <Sfx at={n} name="page-turn" volume={0.16} />
      <Sfx at={name} name="switch" volume={0.28} />
      <Sfx at={one} name="whip" volume={0.18} />
    </SceneShell>
  );
}

// --- 2 · Click Share, choose what buyers see, copy one link ----------------------------------------

export function ShareScene() {
  const id = "share";
  const { frame } = useLocal();
  const change = wordFrame(id, "change", 17);
  const click = Math.max(wordFrame(id, "share", 53), 30);
  const buyers = wordFrame(id, "buyers", 85);
  const copy = wordFrame(id, "copy", 116);
  const priv = wordFrame(id, "private", 154);
  const open = click + 4;
  const press = copy;
  const created = press + 8;
  const noteGlow = io(frame, buyers - 2, buyers + 6) * (1 - io(frame, press - 8, press - 2));
  const descGlow = io(frame, priv - 2, priv + 8);
  const D = SHARE_DIALOG;
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 560, s: 1.0 },
          { at: change, x: REPORT.share.x - 60, y: REPORT.share.y + 30, s: 1.5, dur: 26 },
          { at: open + 6, x: 960, y: 520, s: 1.0, dur: 22 },
          { at: buyers - 4, x: D.note.x + 40, y: D.note.y - 60, s: 1.4, dur: 22 },
          { at: press - 12, x: 1190, y: D.link.y + 60, s: 1.3, dur: 20 },
          { at: priv - 4, x: 960, y: D.desc.y + 60, s: 1.45, dur: 22 },
        ]}
      >
        <ReportPage sharePressed={pressAt(frame, click)} />
        <ShareDialog at={open} noteGlow={noteGlow} descGlow={descGlow} pressAt={press} createdAt={created} />
        <Cursor
          appear={change}
          hideAt={priv}
          stops={[
            { at: change, x: REPORT.share.x + 110, y: REPORT.share.y + 120 },
            { at: click - 1, x: REPORT.share.x, y: REPORT.share.y, dur: 16 },
            { at: buyers + 4, x: D.note.x + 120, y: D.note.y + 60, dur: 22 },
            { at: press - 1, x: D.create.x, y: D.create.y, dur: 20 },
          ]}
          clicks={[click, press]}
        />
        <Toast at={created + 2} title="Share link created" description="Copied to your clipboard." />
      </Camera>
      <Sfx at={open} name="whoosh" volume={0.14} />
      <Sfx at={created + 2} name="ding" volume={0.22} />
      <Sfx at={priv} name="switch" volume={0.14} />
    </SceneShell>
  );
}

// --- 3 · Put the link on your website, your MLS listing, realtor.ca --------------------------------

/** The agent's own listing page (northcoverealty.ca, made up), in the same window as the shared page. */
const SITE = { left: 160, top: 130, w: 1600, h: 880, col: 1000, colW: 560, buttonTop: 470, buttonH: 70 };
/** The "neighbourhood analysis" button on the agent's page, on the stage. */
const SITE_BUTTON = { x: SITE.left + SITE.col + SITE.colW / 2, y: SITE.top + SITE.buttonTop + SITE.buttonH / 2 };

function AgentSite({ glow, pressed }: { glow: number; pressed: number }) {
  return (
    <div style={{ position: "absolute", left: SITE.left, top: SITE.top, width: SITE.w, height: SITE.h, background: "#fff", border: `1px solid ${T.border}`, borderRadius: 14, overflow: "hidden", boxShadow: "0 60px 120px -40px rgba(22,22,20,0.32), 0 2px 10px rgba(22,22,20,0.05)", fontFamily, color: "#13212e" }}>
      <div style={{ height: 44, background: "#efedea", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", padding: "0 18px", gap: 8 }}>
        {["#ec6a5e", "#f4bf4f", "#61c554"].map((c) => (
          <div data-round key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />
        ))}
        <div style={{ marginLeft: 380, width: 600, height: 28, borderRadius: 8, background: "#fff", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 14, color: T.sub }}>
          <span style={{ fontSize: 12 }}>🔒</span>
          {AGENT.website}/listings/42-willow-harbour-ln
        </div>
      </div>
      {/* The agent's site header */}
      <div style={{ height: 72, borderBottom: "1px solid #e6e9ec", display: "flex", alignItems: "center", padding: "0 40px", gap: 14 }}>
        <div style={{ width: 38, height: 38, background: "#13324d", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 800 }}>N</div>
        <div style={{ fontSize: 22, fontWeight: 750, letterSpacing: "-0.02em" }}>Northcove Realty</div>
        <div style={{ flex: 1 }} />
        {["Buy", "Sell", "Our team", "Contact"].map((l) => (
          <div key={l} style={{ fontSize: 17, fontWeight: 550, color: "#3b4a57", marginLeft: 30 }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 40, top: 136, fontSize: 15, color: "#6b7783" }}>Listings / Maple Cove / 42 Willow Harbour Ln</div>
      <div style={{ position: "absolute", left: 40, top: 170, width: 920, height: 670, overflow: "hidden" }}>
        <Img src={staticFile(PHOTO)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      {/* The listing, and the link to the analysis */}
      <div style={{ position: "absolute", left: SITE.col, top: 170, width: SITE.colW }}>
        <div style={{ display: "inline-block", padding: "5px 12px", background: "#e8f3ec", color: "#166534", fontSize: 14, fontWeight: 700, letterSpacing: "0.08em" }}>FOR SALE</div>
        <div style={{ marginTop: 14, fontSize: 40, fontWeight: 750, letterSpacing: "-0.03em", lineHeight: 1.1 }}>42 Willow Harbour Ln</div>
        <div style={{ marginTop: 6, fontSize: 19, color: "#5b6875" }}>Maple Cove, ON</div>
        <div style={{ marginTop: 18, fontSize: 44, fontWeight: 800, letterSpacing: "-0.03em" }}>$1,349,000</div>
        <div style={{ marginTop: 6, fontSize: 18, color: "#3b4a57" }}>4 beds · 3 baths · 2,150 sq ft</div>
      </div>
      <div style={{ position: "absolute", left: SITE.col, top: SITE.buttonTop - 26, width: SITE.colW, height: 1, background: "#e6e9ec" }} />
      <div style={{ position: "absolute", left: SITE.col, top: SITE.buttonTop, width: SITE.colW, height: SITE.buttonH, background: "#13324d", color: "#fff", display: "flex", alignItems: "center", gap: 14, padding: "0 22px", fontSize: 21, fontWeight: 650, scale: String(1 - pressed * 0.04) }}>
        <Glow on={glow} inset={-8} />
        <div style={{ width: 40, height: 40, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <BrandMark size={28} draw={false} />
        </div>
        See the neighbourhood analysis
        <div style={{ flex: 1 }} />
        <ArrowRightIcon size={22} />
      </div>
      <div style={{ position: "absolute", left: SITE.col, top: SITE.buttonTop + SITE.buttonH + 12, display: "flex", alignItems: "center", gap: 7, fontSize: 15, color: "#6b7783" }}>
        <LinkIcon size={14} /> {SHARE_URL}
      </div>
      <div style={{ position: "absolute", left: SITE.col, top: 640, width: SITE.colW, padding: 18, border: "1px solid #e6e9ec", display: "flex", alignItems: "center", gap: 16 }}>
        <AgentAvatar size={60} />
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{AGENT.name}</div>
          <div style={{ fontSize: 15, color: "#5b6875" }}>Listing agent · {AGENT.phone}</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: SITE.col, top: 754, width: SITE.colW, fontSize: 16, lineHeight: "25px", color: "#3b4a57" }}>Bright four-bedroom on a quiet crescent, minutes from the lake. Open house Saturday, 2 to 4 pm.</div>
    </div>
  );
}

export function PostScene() {
  const id = "post";
  const { frame } = useLocal();
  const website = wordFrame(id, "website", 22);
  const mls = wordFrame(id, "mls", 47);
  const realtor = wordFrame(id, "realtor", 88);
  const every = wordFrame(id, "every", 136);
  const click = wordFrame(id, "click", 201);
  const page = click + 6;
  const chips = 1 - io(frame, every - 14, every - 4);
  const glow = io(frame, website - 2, website + 8) * (1 - io(frame, every - 6, every)) + io(frame, every + 6, every + 14) * (1 - io(frame, click - 4, click));
  const buyer = io(frame, page, page + 14);
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 560, s: 0.9 },
          { at: every + 10, x: SITE_BUTTON.x - 120, y: SITE_BUTTON.y, s: 1.55, dur: 28 },
          { at: page + 2, ...BUYER_SHOT, dur: 24 },
        ]}
      >
        {buyer < 1 && (
          <div style={{ position: "absolute", inset: 0, opacity: 1 - buyer }}>
            <AgentSite glow={glow} pressed={pressAt(frame, click)} />
          </div>
        )}
        {buyer > 0 && (
          <div style={{ position: "absolute", inset: 0, opacity: buyer }}>
            <ShareWindow>
              <AgentHero />
              <SharedReportHeader />
              <BuyerTabs active="overview" />
              <LockedOverview />
            </ShareWindow>
          </div>
        )}
        <Cursor
          appear={every + 4}
          hideAt={page + 6}
          stops={[
            { at: every + 4, x: SITE_BUTTON.x + 40, y: SITE_BUTTON.y + 150 },
            { at: click - 1, x: SITE_BUTTON.x + 60, y: SITE_BUTTON.y + 6, dur: 30 },
          ]}
          clicks={[click]}
        />
      </Camera>
      {chips > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 26, display: "flex", justifyContent: "center", alignItems: "center", gap: 16, opacity: chips, translate: `0 ${(1 - chips) * -20}px` }}>
          <Chip icon={GlobeIcon} label="Your website" at={website} />
          <Chip icon={ListIcon} label="Your MLS listing" at={mls} />
          <Chip icon={HouseIcon} label="realtor.ca" at={realtor} />
        </div>
      )}
      <Sfx at={website - 2} name="switch" volume={0.16} />
      <Sfx at={mls - 2} name="switch" volume={0.16} />
      <Sfx at={realtor - 2} name="switch" volume={0.16} />
      <Sfx at={every - 4} name="whoosh" volume={0.14} />
      <Sfx at={page} name="whoosh" volume={0.16} />
    </SceneShell>
  );
}

// --- 4 · The overview and calculators are free; the calculators start with this home's price -------

export function FreeScene() {
  const id = "free";
  const { frame } = useLocal();
  const overview = wordFrame(id, "overview", 13);
  const calculators = wordFrame(id, "calculators", 35);
  const free = wordFrame(id, "free", 60);
  const price = wordFrame(id, "price", 132);
  const run = wordFrame(id, "run", 169);
  const click = free + 2;
  const typeAt = run + 4;
  const doneAt = typeAt + 6 * 3 + 2;
  const opened = frame >= click + 2;
  const tab = buyerTabCenter("calculators", true);
  const overviewGlow = io(frame, overview - 2, overview + 6) * (1 - io(frame, click, click + 6));
  const calcGlow = io(frame, calculators - 2, calculators + 6) * (1 - io(frame, click, click + 6));
  const priceGlow = io(frame, price - 4, price + 6) * (1 - io(frame, run - 8, run - 2));
  const resultGlow = io(frame, doneAt, doneAt + 8);
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, ...BUYER_SHOT },
          { at: overview + 4, x: 640, y: 560, s: 1.35, dur: 26 },
          { at: click + 14, x: 960, y: 700, s: 1.1, dur: 24 },
          { at: price, x: CALC.price.x + 60, y: CALC.inputs.y - 30, s: 1.55, dur: 24 },
          { at: run + 4, x: 900, y: CALC.down.y - 20, s: 1.25, dur: 22 },
        ]}
      >
        <ShareWindow>
          <AgentHero />
          <SharedReportHeader />
          <BuyerTabs active={opened ? "calculators" : "overview"} />
          {frame < click + 10 && (
            <div style={{ position: "absolute", inset: 0, opacity: 1 - io(frame, click + 2, click + 10) }}>
              <LockedOverview />
            </div>
          )}
          {opened && (
            <div style={{ position: "absolute", inset: 0, opacity: io(frame, click + 4, click + 14) }}>
              <BuyerCalculators priceGlow={priceGlow} typeAt={typeAt} resultGlow={resultGlow} />
            </div>
          )}
        </ShareWindow>
        <TabGlow id="overview" on={overviewGlow} />
        <TabGlow id="calculators" on={calcGlow} />
        <Cursor
          appear={overview}
          hideAt={doneAt + 40}
          stops={[
            { at: overview, x: 760, y: KPI_ROW.y + 60 },
            { at: click - 1, x: tab.x, y: tab.y, dur: 22 },
            { at: price + 2, x: CALC.price.x + 150, y: CALC.price.y + 34, dur: 26 },
            { at: run - 1, x: CALC.down.x + 40, y: CALC.down.y, dur: 16 },
          ]}
          clicks={[click, run]}
        />
      </Camera>
      <Sfx at={click + 2} name="whoosh" volume={0.14} />
      <Sfx at={price} name="switch" volume={0.12} />
      <Sfx at={doneAt + 2} name="ding" volume={0.16} />
    </SceneShell>
  );
}

// --- 5 · The hook: why is Amenities 4.6? The scores show; the reasons are locked -------------------

export function TeaseScene() {
  const id = "tease";
  const { frame } = useLocal();
  const why = wordFrame(id, "why", 16);
  const does = wordFrame(id, "does", 25);
  const amenity = wordFrame(id, "amenity", 32);
  const score = wordFrame(id, "score", 42);
  const four = wordFrame(id, "4", 53);
  const every = wordFrame(id, "every", 115);
  const reason = wordFrame(id, "reason", 180);
  const locked = wordFrame(id, "locked", 202);
  const back = 12;
  const see = locked + 8;
  const ov = frame >= back + 2;
  const panel = io(frame, see + 2, see + 12);
  const tile = kpiTile("amenities");
  const ovTab = buyerTabCenter("overview", true);
  const tileGlow = io(frame, amenity - 2, amenity + 6) * (1 - io(frame, every - 6, every));
  const scoresGlow = io(frame, every - 2, every + 6) * (1 - io(frame, reason - 6, reason));
  const whyGlow = io(frame, reason - 2, reason + 6) * (1 - io(frame, see, see + 4));
  const caption = io(frame, why - 2, why + 6) * (1 - io(frame, every - 8, every));
  const big: CSSProperties = { fontSize: 68, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1 };
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 900, y: CALC.down.y - 20, s: 1.25 },
          { at: back + 10, x: 960, y: 640, s: 1.15, dur: 22 },
          { at: amenity + 4, x: tile.x + 160, y: tile.y + 40, s: 1.7, dur: 24 },
          { at: every + 2, x: 960, y: KPI_ROW.y + 30, s: 1.18, dur: 26 },
          { at: see + 14, x: 960, y: 760, s: 1.3, dur: 26 },
        ]}
      >
        <ShareWindow>
          <AgentHero />
          <SharedReportHeader />
          <BuyerTabs active={panel > 0.5 ? "amenities" : ov ? "overview" : "calculators"} />
          {frame < back + 10 && (
            <div style={{ position: "absolute", inset: 0, opacity: 1 - io(frame, back + 2, back + 10) }}>
              <BuyerCalculators typeAt={-100} />
            </div>
          )}
          {ov && panel < 1 && (
            <div style={{ position: "absolute", inset: 0, opacity: io(frame, back + 4, back + 12) * (1 - panel) }}>
              <LockedOverview glowScores={scoresGlow} glowTile={{ id: "amenities", on: tileGlow }} glowWhy={whyGlow} />
            </div>
          )}
          {panel > 0 && (
            <div style={{ position: "absolute", inset: 0, opacity: panel }}>
              <LockedPanel id="amenities" />
            </div>
          )}
        </ShareWindow>
        <Cursor
          appear={0}
          hideAt={see + 30}
          stops={[
            { at: 0, x: CALC.result.x - 200, y: CALC.result.y + 120 },
            { at: back - 1, x: ovTab.x, y: ovTab.y, dur: 12 },
            { at: reason, x: tile.why.x + 60, y: tile.why.y + 70, dur: 30 },
            { at: see - 1, x: tile.why.x, y: tile.why.y, dur: 16 },
          ]}
          clicks={[back, see]}
        />
      </Camera>
      {caption > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, display: "flex", justifyContent: "center", opacity: caption, translate: `0 ${(1 - caption) * 24}px` }}>
          <div style={{ padding: "26px 40px", background: T.ink, color: "#fff", fontFamily, boxShadow: "0 30px 60px -24px rgba(0,0,0,0.55)" }}>
            <Beat
              words={[
                { w: "Why", at: why },
                { w: "does", at: does },
                { w: "Amenities", at: amenity },
                { w: "score", at: score },
                { w: "4.6/5?", at: four, color: "#ff5a4f", pop: true },
              ]}
              style={big}
            />
          </div>
        </div>
      )}
      <Sfx at={back + 2} name="whoosh" volume={0.12} />
      <Sfx at={why} name="whip" volume={0.16} />
      <Sfx at={four} name="ding" volume={0.16} />
      <Sfx at={every} name="switch" volume={0.14} />
      <Sfx at={locked} name="switch" volume={0.2} />
      <Sfx at={see + 2} name="whoosh" volume={0.14} />
    </SceneShell>
  );
}

// --- 6 · Confirm a phone with a one-time code: no fake numbers, no fake emails ------------------------

export function UnlockScene() {
  const id = "unlock";
  const { frame } = useLocal();
  const unlock = wordFrame(id, "unlock", 13);
  const phone = wordFrame(id, "phone", 59);
  const email = wordFrame(id, "email", 72);
  const one = wordFrame(id, "one", 92);
  const code = wordFrame(id, "code", 103);
  const no1 = wordFrame(id, "no", 135);
  const no2 = wordFrame(id, "no", 173, 1);
  const u = Math.max(unlock, 10);
  const fillAt = u + 20;
  const consentAt = email + 6;
  const sendAt = Math.max(one - 6, consentAt + 14);
  const codeAt = sendAt + 10;
  const digitsAt = Math.max(code + 8, codeAt + 12);
  const doneAt = digitsAt + 26;
  const seeAt = doneAt + 34;
  const out = seeAt + 4;
  const unlockAt = out + 4;
  const unlocked = io(frame, unlockAt, unlockAt + 10);
  const textGlow = io(frame, phone - 2, phone + 6) * (1 - io(frame, email + 2, email + 10));
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 760, s: 1.3 },
          { at: u + 8, x: 960, y: 540, s: 1.08, dur: 20 },
          { at: codeAt + 6, x: 960, y: 520, s: 1.3, dur: 18 },
          { at: out + 6, x: 960, y: 560, s: 1.0, dur: 30 },
        ]}
      >
        <ShareWindow>
          <AgentHero unlocked={unlocked} />
          <SharedReportHeader />
          <BuyerTabs active="amenities" unlocked={unlocked} />
          {unlocked < 1 && (
            <div style={{ position: "absolute", inset: 0, opacity: 1 - unlocked }}>
              <LockedPanel id="amenities" pressed={pressAt(frame, u)} />
            </div>
          )}
          {unlocked > 0 && (
            <div style={{ position: "absolute", left: PAGE.left, right: 40, top: PAGE.contentTop, opacity: unlocked }}>
              <TabContent tab="amenities" at={unlockAt} />
            </div>
          )}
        </ShareWindow>
        <LeadDialog at={u + 4} out={out} fillAt={fillAt} consentAt={consentAt} sendAt={sendAt} codeAt={codeAt} digitsAt={digitsAt} doneAt={doneAt} seeAt={seeAt} textGlow={textGlow} />
        <Cursor
          appear={0}
          hideAt={out + 24}
          stops={[
            { at: 0, x: UNLOCK_BUTTON.x + 70, y: UNLOCK_BUTTON.y + 50 },
            { at: u - 1, x: UNLOCK_BUTTON.x, y: UNLOCK_BUTTON.y, dur: 8 },
            { at: consentAt - 1, x: LEAD_DIALOG.consent.x, y: LEAD_DIALOG.consent.y, dur: 24 },
            { at: sendAt - 1, x: LEAD_DIALOG.send.x, y: LEAD_DIALOG.send.y, dur: 12 },
            { at: seeAt - 1, x: LEAD_DIALOG.see.x, y: LEAD_DIALOG.see.y, dur: 24 },
          ]}
          clicks={[u, consentAt, sendAt, seeAt]}
        />
      </Camera>
      <SmsBanner at={code - 1} out={doneAt + 16} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 56, display: "flex", justifyContent: "center", gap: 18 }}>
        <Chip icon={ShieldCheckIcon} label="No fake numbers" at={no1} color="#16a34a" size={30} />
        <Chip icon={ShieldCheckIcon} label="No fake emails" at={no2} color="#16a34a" size={30} />
      </div>
      <Sfx at={u + 4} name="whoosh" volume={0.14} />
      <Sfx at={fillAt} name="switch" volume={0.14} />
      <Sfx at={code - 1} name="snapchat-notification" volume={0.22} />
      <Sfx at={doneAt + 2} name="ding" volume={0.22} />
      <Sfx at={no1 - 2} name="whip" volume={0.14} />
      <Sfx at={no2 - 2} name="whip" volume={0.14} />
      <Sfx at={unlockAt} name="whoosh" volume={0.14} />
    </SceneShell>
  );
}

// --- 7 · The agent's email, and the Leads tab ---------------------------------------------------------

export function InboxScene() {
  const id = "inbox";
  const { frame } = useLocal();
  const email = wordFrame(id, "email", 24);
  const every = wordFrame(id, "every", 80);
  const lands = wordFrame(id, "lands", 110);
  const ready = wordFrame(id, "ready", 158);
  const click = lands;
  const menuAt = ready - 2;
  const a = menuAt + 10;
  const b = a + 12;
  const pickAt = b + 6;
  const hover = io(frame, a - 4, a + 2) + io(frame, b - 4, b + 2);
  const scroll = io(frame, click + 4, click + 22, 0, 300);
  const leads = tabCenter("leads");
  const body = (
    <div style={{ position: "relative" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: 1 - io(frame, click, click + 8) }}>{frame < click + 8 && <TabContent tab="overview" at={-100} />}</div>
      {frame >= click + 4 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: io(frame, click + 4, click + 14) }}>
          <LeadsBody arriveAt={click + 20} menuAt={menuAt} hover={hover} pickAt={pickAt} />
        </div>
      )}
    </div>
  );
  return (
    <SceneShell exit={8}>
      <Backdrop glowAt="50% 45%" />
      <Camera
        shots={[
          { at: 0, x: 960, y: 560, s: 1.0 },
          { at: every - 2, x: 1440, y: 620, s: 1.4, dur: 22 },
          { at: click + 12, x: 960, y: 580, s: 1.08, dur: 24 },
          { at: menuAt + 2, x: 700, y: 600, s: 1.42, dur: 22 },
          { at: pickAt + 12, x: 960, y: 580, s: 1.1, dur: 26 },
        ]}
      >
        <ReportPage
          steps={[
            [0, "overview"],
            [click, "leads"],
          ]}
          scroll={scroll}
          body={body}
        />
        <Cursor
          appear={every - 10}
          hideAt={pickAt + 40}
          stops={[
            { at: every - 10, x: 1300, y: 760 },
            { at: click - 1, x: leads.x, y: leads.y, dur: 22 },
            { at: menuAt - 1, x: LEADS_TAB.select.x, y: LEADS_TAB.select.y, dur: 26 },
            { at: a - 1, x: LEADS_TAB.item(1).x, y: LEADS_TAB.item(1).y, dur: 8 },
            { at: b - 1, x: LEADS_TAB.item(2).x, y: LEADS_TAB.item(2).y, dur: 8 },
          ]}
          clicks={[click, menuAt, pickAt]}
        />
        <Toast at={pickAt + 2} title="Marked Priya Shah as “Contacted”" />
      </Camera>
      <MailNotification at={email - 6} out={every} />
      <Sfx at={email - 6} name="snapchat-notification" volume={0.22} />
      <Sfx at={click + 20} name="ding" volume={0.16} />
      <Sfx at={pickAt} name="switch" volume={0.18} />
    </SceneShell>
  );
}

// --- 8 · Call to action -----------------------------------------------------------------------------

const ctaTile = (p: number, color: string): CSSProperties => ({ width: 112, height: 112, background: alpha(color, 0.2), border: `1px solid ${alpha(color, 0.55)}`, display: "flex", alignItems: "center", justifyContent: "center", scale: String(p), rotate: `${(1 - p) * -30}deg`, opacity: Math.min(1, p * 2) });

export function CtaScene() {
  const id = "cta";
  const { frame } = useLocal();
  const share = wordFrame(id, "share", 32);
  const leads = wordFrame(id, "leads", 47);
  const turn = wordFrame(id, "turn", 77);
  const buyers = wordFrame(id, "buyers", 122);
  const pro = buyers + 16;
  const url = buyers + 28;
  const big: CSSProperties = { fontSize: 132, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1 };
  return (
    <SceneShell exit={10}>
      <Backdrop dark glow={LIME} glowAt="50% 50%" />
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, color: "#fff", fontFamily }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <BrandMark size={76} at={0} dark />
          <div style={{ fontSize: 58, fontWeight: 750, letterSpacing: "-0.04em", opacity: io(frame, 6, 18) }}>Areaview</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={ctaTile(pop(frame, share - 2, 12), "#3b82f6")}>
            <Share2Icon size={56} color="#93c5fd" />
          </div>
          <Words text="Share" at={share} style={big} />
          <Words text="&" at={leads - 4} style={{ ...big, color: alpha("#ffffff", 0.5) }} />
          <Words text="Leads" at={leads} style={big} />
          <div style={ctaTile(pop(frame, leads - 2, 12), LIME)}>
            <InboxIcon size={56} color="#a3e635" />
          </div>
        </div>
        <Words text="Turn listing views into real buyers." at={turn - 2} stagger={4} accentWords={["buyers"]} accent="#a3e635" style={{ fontSize: 54, fontWeight: 650, letterSpacing: "-0.025em", color: alpha("#ffffff", 0.9) }} />
        <div style={{ marginTop: 14, display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "12px 20px", background: alpha(LIME, 0.16), border: `1px solid ${alpha(LIME, 0.45)}`, fontSize: 26, fontWeight: 600, color: "#d9f99d", opacity: io(frame, pro, pro + 12), translate: `0 ${(1 - io(frame, pro, pro + 12)) * 20}px` }}>
            <SparklesIcon size={22} /> Leads included with Pro
          </div>
          <div style={{ padding: "12px 26px", border: `1px solid ${alpha("#ffffff", 0.2)}`, background: alpha("#ffffff", 0.06), fontSize: 30, fontWeight: 600, opacity: io(frame, url, url + 12), translate: `0 ${(1 - io(frame, url, url + 12)) * 20}px` }}>areaview.co</div>
        </div>
      </AbsoluteFill>
      <Sfx at={share - 2} name="whoosh" volume={0.25} />
      <Sfx at={leads + 6} name="ding" volume={0.22} />
      <Sfx at={buyers} name="whip" volume={0.16} />
    </SceneShell>
  );
}
