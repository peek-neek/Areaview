import {
  CalendarIcon,
  CheckIcon,
  CircleHelpIcon,
  ClapperboardIcon,
  GalleryHorizontalIcon,
  HeadingIcon,
  MailIcon,
  MegaphoneIcon,
  MessageSquareQuoteIcon,
  PlayIcon,
  SparklesIcon,
  TextIcon,
  UserRoundIcon,
} from "lucide-react";
import { AbsoluteFill } from "remotion";
import { FeatureScene } from "../feature";
import { ACCENT, alpha, Bar, C, Card, Chip, IconTile, io, pop, Sfx, useLocal } from "../kit";
import { HOME, StylizedMap } from "../map";
import { wordFrame } from "../timeline";

// --- Overview ---------------------------------------------------------------------

const FACTORS = [
  { label: "Daily errands", v: 5 },
  { label: "Transit", v: 4 },
  { label: "Commute", v: 4 },
  { label: "Schools", v: 5 },
  { label: "Safety", v: 4 },
  { label: "Flood & noise", v: 3 },
  { label: "Future upside", v: 4 },
  { label: "Price point", v: 3 },
];
const LEVEL_COLORS = ["#d10001", "#ea580c", "#ca8a04", "#65a30d", "#16a34a"];

export function OverviewScene() {
  const { frame } = useLocal();
  const score = wordFrame("overview", "sell", 85);
  const weighing = wordFrame("overview", "weighing", 168);
  const selling = wordFrame("overview", "selling", 291);
  const questions = wordFrame("overview", "questions", 328);
  const level = io(frame, score + 6, score + 40, 0, 4);
  const accent = ACCENT.overview;
  return (
    <FeatureScene
      tab="overview"
      title="Your one-page summary."
      accentWords={["one-page"]}
      points={[
        { label: "Sell, rent & buy score (1–5)", at: score },
        { label: "Up to 8 weighted factors", at: weighing },
        { label: "Top selling points", at: selling },
        { label: "Questions buyers will ask", at: questions },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <Card style={{ position: "absolute", left: 40, top: 30, width: 600, padding: 40 }}>
            <div style={{ fontSize: 24, fontWeight: 600, color: C.muted }}>Sell / rent / buy score</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 10 }}>
              <div style={{ fontSize: 140, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 1, color: LEVEL_COLORS[Math.max(0, Math.round(level) - 1)] }}>
                {Math.max(1, Math.round(level))}
              </div>
              <div style={{ fontSize: 44, fontWeight: 700, color: C.ink }}>/ 5 · {level > 3.5 ? "Easy" : "…"}</div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              {LEVEL_COLORS.map((c, i) => (
                <div key={c} style={{ flex: 1, height: 16, borderRadius: 8, background: level >= i + 0.5 ? c : alpha(C.ink, 0.08) }} />
              ))}
            </div>
            <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 16 }}>
              {FACTORS.map((f, i) => (
                <div key={f.label} style={{ display: "flex", alignItems: "center", gap: 18, opacity: io(frame, weighing + i * 4, weighing + i * 4 + 10) }}>
                  <div style={{ width: 210, fontSize: 24, fontWeight: 600, color: C.ink }}>{f.label}</div>
                  <Bar value={f.v / 5} at={weighing + i * 4} accent={LEVEL_COLORS[f.v - 1]} height={14} />
                  <div style={{ width: 30, fontSize: 24, fontWeight: 700, color: C.muted, textAlign: "right" }}>{f.v}</div>
                </div>
              ))}
            </div>
          </Card>
          <div style={{ position: "absolute", left: 600, top: 120, width: 400, opacity: io(frame, selling - 4, selling + 10), translate: `${(1 - io(frame, selling - 4, selling + 14)) * 60}px 0` }}>
            <Card style={{ padding: 30 }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: C.ink, marginBottom: 16 }}>Selling points</div>
              {["4-min walk to groceries", "Top-rated school nearby", "GO train in 6 min", "Steps to the lake"].map((t, i) => (
                <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 22, padding: "8px 0", opacity: io(frame, selling + i * 5, selling + i * 5 + 10) }}>
                  <CheckIcon size={24} color="#16a34a" strokeWidth={3} /> {t}
                </div>
              ))}
            </Card>
          </div>
          <div style={{ position: "absolute", left: 640, top: 500, width: 360, opacity: io(frame, questions - 4, questions + 10), translate: `${(1 - io(frame, questions - 4, questions + 14)) * 60}px 0` }}>
            <Card style={{ padding: 30 }}>
              <div style={{ fontSize: 26, fontWeight: 700, color: C.ink, marginBottom: 16 }}>Buyers may ask</div>
              {["Highway noise?", "Flood regulation?", "School catchment?"].map((t, i) => (
                <div key={t} style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 22, padding: "8px 0", opacity: io(frame, questions + i * 5, questions + i * 5 + 10) }}>
                  <CircleHelpIcon size={24} color={accent} /> {t}
                </div>
              ))}
            </Card>
          </div>
          <Sfx at={score + 38} name="ding" volume={0.25} />
        </div>
      }
    />
  );
}

// --- Marketing ------------------------------------------------------------------------

const STAGES = ["Coming soon", "Just listed", "Open house", "Price improved", "Sold"];

export function MarketingScene() {
  const { frame } = useLocal();
  const accent = ACCENT.marketing;
  const w = {
    headlines: wordFrame("marketing", "headlines", 111),
    mls: wordFrame("marketing", "MLS", 145),
    tones: wordFrame("marketing", "tones", 183),
    insta: wordFrame("marketing", "Instagram", 234),
    fb: wordFrame("marketing", "Facebook", 258),
    li: wordFrame("marketing", "LinkedIn", 276),
    timeline: wordFrame("marketing", "timeline", 325),
    sold: wordFrame("marketing", "sold", 383),
    reel: wordFrame("marketing", "script", 427) - 6,
    carousel: wordFrame("marketing", "carousel", 461) - 8,
    ad: wordFrame("marketing", "ad", 492),
    emails: wordFrame("marketing", "emails", 534) - 10,
  };
  const tone = frame < w.tones + 20 ? 0 : frame < w.tones + 34 ? 1 : 2;
  const tile = (at: number) => {
    const s = pop(frame, at, 13);
    return { opacity: Math.min(1, s * 1.6), scale: String(0.7 + 0.3 * s) };
  };
  const label = { fontSize: 22, fontWeight: 700, color: C.muted, letterSpacing: "0.04em", textTransform: "uppercase" as const };
  return (
    <FeatureScene
      tab="marketing"
      title="Your entire listing campaign, written."
      accentWords={["campaign,"]}
      points={[
        { label: "5 headlines · 3 MLS tones", at: w.headlines },
        { label: "Instagram, Facebook, LinkedIn", at: w.insta },
        { label: "5-stage campaign timeline", at: w.timeline },
        { label: "Reel script · 6-slide carousel", at: w.reel },
        { label: "Ad copy & ready-to-send emails", at: w.ad },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gridTemplateRows: "repeat(3, 1fr)", gap: 20, padding: 10 }}>
          <div style={{ ...tile(w.headlines), gridColumn: "span 2" }}>
            <Card style={{ height: "100%", padding: 26 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, ...label }}><HeadingIcon size={24} color={accent} /> 5 headlines</div>
              {["Lakeside living, steps from it all", "Walk to the lake, the GO and great schools", "Your Maple Cove address, sorted"].map((h, i) => (
                <div key={h} style={{ marginTop: 12, fontSize: 26, fontWeight: 650, color: C.ink, opacity: io(frame, w.headlines + i * 5, w.headlines + i * 5 + 10) }}>“{h}”</div>
              ))}
            </Card>
          </div>
          <div style={tile(w.mls)}>
            <Card style={{ height: "100%", padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, ...label }}><TextIcon size={22} color={accent} /> MLS copy</div>
              <div style={{ display: "flex", gap: 6, marginTop: 14, background: alpha(C.ink, 0.05), borderRadius: 999, padding: 5 }}>
                {["Pro", "Warm", "Luxury"].map((t, i) => (
                  <div key={t} style={{ flex: 1, textAlign: "center", borderRadius: 999, padding: "8px 0", fontSize: 19, fontWeight: 700, background: tone === i ? accent : "transparent", color: tone === i ? "#fff" : C.muted }}>{t}</div>
                ))}
              </div>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 9 }}>
                {[1, 0.85, 0.95, 0.6].map((x, i) => (
                  <div key={i} style={{ height: 11, width: `${x * 100}%`, borderRadius: 6, background: alpha(C.ink, 0.1) }} />
                ))}
              </div>
            </Card>
          </div>
          {[
            { at: w.insta, name: "Instagram", color: "#e1306c" },
            { at: w.fb, name: "Facebook", color: "#1877f2" },
            { at: w.li, name: "LinkedIn", color: "#0a66c2" },
          ].map((p) => (
            <div key={p.name} style={tile(p.at)}>
              <Card style={{ height: "100%", padding: 22, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 999, background: p.color }} />
                  <div style={{ fontSize: 22, fontWeight: 700 }}>{p.name}</div>
                </div>
                <div style={{ flex: 1, marginTop: 14, borderRadius: 16, background: `linear-gradient(135deg, ${alpha(p.color, 0.25)}, ${alpha(accent, 0.18)})` }} />
                <div style={{ marginTop: 10, fontSize: 18, color: p.color, fontWeight: 600 }}>#maplecove #justlisted</div>
              </Card>
            </div>
          ))}
          <div style={{ ...tile(w.timeline), gridColumn: "span 3", display: "flex", gap: 20 }}>
            <Card style={{ flex: 1.5, padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, ...label }}><CalendarIcon size={22} color={accent} /> Campaign timeline</div>
              <div style={{ position: "relative", display: "flex", justifyContent: "space-between", marginTop: 26 }}>
                <div style={{ position: "absolute", left: 20, right: 20, top: 15, height: 4, background: alpha(accent, 0.15) }} />
                <div style={{ position: "absolute", left: 20, top: 15, height: 4, background: accent, width: `${io(frame, w.timeline, w.sold + 4) * 92}%` }} />
                {STAGES.map((s, i) => {
                  const on = io(frame, w.timeline + i * ((w.sold - w.timeline) / 4), w.timeline + i * ((w.sold - w.timeline) / 4) + 6);
                  return (
                    <div key={s} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, width: 120 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 999, background: on > 0.5 ? accent : "#fff", border: `4px solid ${accent}` }} />
                      <div style={{ fontSize: 18, fontWeight: 650, color: on > 0.5 ? C.ink : C.muted, textAlign: "center" }}>{s}</div>
                    </div>
                  );
                })}
              </div>
            </Card>
            <div style={{ ...tile(w.reel), flex: 0.75 }}>
              <Card style={{ height: "100%", padding: 22, background: C.nightCard, border: "none" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, ...label, color: "rgba(255,255,255,0.6)" }}><ClapperboardIcon size={22} color="#fff" /> Reel script</div>
                {["Hook · 0–3s", "Scene 2 · Kitchen", "Scene 3 · The lake"].map((t) => (
                  <div key={t} style={{ marginTop: 12, fontSize: 20, color: "#fff", fontWeight: 600 }}>▸ {t}</div>
                ))}
              </Card>
            </div>
          </div>
          <div style={tile(w.carousel)}>
            <Card style={{ height: "100%", padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, ...label }}><GalleryHorizontalIcon size={22} color={accent} /> Carousel</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 14 }}>
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} style={{ aspectRatio: "1", borderRadius: 10, background: i === 0 ? accent : alpha(accent, 0.15 + i * 0.05), opacity: io(frame, w.carousel + i * 3, w.carousel + i * 3 + 8), display: "flex", alignItems: "center", justifyContent: "center", color: i === 0 ? "#fff" : accent, fontWeight: 800, fontSize: 20 }}>{i + 1}</div>
                ))}
              </div>
            </Card>
          </div>
          <div style={tile(w.ad)}>
            <Card style={{ height: "100%", padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, ...label }}><MegaphoneIcon size={22} color={accent} /> Ad copy</div>
              <div style={{ marginTop: 14, fontSize: 22, fontWeight: 700, color: "#1a0dab" }}>Lakeside Maple Cove Home</div>
              <div style={{ marginTop: 6, fontSize: 18, color: C.muted }}>Walk to the GO, schools &amp; the lake. Book a showing.</div>
              <Chip accent={accent} size={16} style={{ marginTop: 12 }}>5 headlines · 3 descriptions</Chip>
            </Card>
          </div>
          <div style={tile(w.emails)}>
            <Card style={{ height: "100%", padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, ...label }}><MailIcon size={22} color={accent} /> Emails</div>
              {["Open house invite", "Just listed: neighbours", "Buyer list blurb"].map((t, i) => (
                <div key={t} style={{ marginTop: 11, display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: 600, opacity: io(frame, w.emails + i * 4, w.emails + i * 4 + 8) }}>
                  <div data-round style={{ width: 10, height: 10, borderRadius: 9, background: accent }} /> {t}
                </div>
              ))}
            </Card>
          </div>
          {[w.headlines, w.mls, w.insta, w.fb, w.li, w.timeline, w.reel, w.carousel, w.ad, w.emails].map((at, i) => (
            <Sfx key={i} at={at} name="mouse-click" volume={0.15} />
          ))}
          {[1, 2].map((i) => (
            <Sfx key={`t${i}`} at={w.tones + 6 + i * 14} name="switch" volume={0.18} />
          ))}
        </div>
      }
    />
  );
}

// --- Playbook ---------------------------------------------------------------------------

export function PlaybookScene() {
  const { frame } = useLocal();
  const accent = ACCENT.playbook;
  const w = {
    personas: wordFrame("playbook", "personas", 99) - 2,
    talking: wordFrame("playbook", "talking", 127),
    tough: wordFrame("playbook", "proven", 157),
    plan: wordFrame("playbook", "open", 213),
    checklist: wordFrame("playbook", "checklist", 250),
    follow: wordFrame("playbook", "follow", 272),
  };
  const slide = (at: number, from = 60) => ({
    opacity: io(frame, at - 4, at + 8),
    translate: `${(1 - io(frame, at - 4, at + 16)) * from}px 0`,
  });
  return (
    <FeatureScene
      tab="playbook"
      title="Your private showing-day kit."
      accentWords={["showing-day"]}
      points={[
        { label: "Buyer personas", at: w.personas },
        { label: "Talking points", at: w.talking },
        { label: "Proven answers to tough questions", at: w.tough },
        { label: "Open house plan & checklist", at: w.plan },
        { label: "Follow-ups", at: w.follow },
      ]}
      visual={
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
          <div style={{ position: "absolute", left: 30, top: 20, width: 470, ...slide(w.personas) }}>
            <Card style={{ padding: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <IconTile icon={UserRoundIcon} accent={accent} size={60} solid />
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Likely buyer</div>
                  <div style={{ fontSize: 28, fontWeight: 750, letterSpacing: "-0.02em" }}>Young family, upsizing</div>
                </div>
              </div>
              <div style={{ marginTop: 16, fontSize: 21, color: C.muted, lineHeight: 1.4 }}>Wants a walkable street, a strong school and an easy GO commute.</div>
            </Card>
          </div>
          <div style={{ position: "absolute", left: 530, top: 60, width: 440, ...slide(w.talking) }}>
            <Card style={{ padding: 26 }}>
              <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>Talking points</div>
              {["Lake trail at the end of the street", "Grocery, café & pharmacy on foot", "Grade 3 EQAO above the province"].map((t, i) => (
                <div key={t} style={{ fontSize: 20, padding: "7px 0", display: "flex", gap: 10, opacity: io(frame, w.talking + i * 5, w.talking + i * 5 + 8) }}>
                  <SparklesIcon size={22} color={accent} /> {t}
                </div>
              ))}
            </Card>
          </div>
          <div style={{ position: "absolute", left: 60, top: 330, width: 560, ...slide(w.tough, -60) }}>
            <Card style={{ padding: 28 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 18, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <MessageSquareQuoteIcon size={22} color={accent} /> Tough question
              </div>
              <div style={{ marginTop: 12, fontSize: 27, fontWeight: 700 }}>“Isn’t the highway noisy?”</div>
              <div style={{ marginTop: 12, fontSize: 21, color: C.muted, lineHeight: 1.4, opacity: io(frame, w.tough + 12, w.tough + 24) }}>
                The nearest highway is 1.8 km away, and the nearest rail line is 900 m. Here’s the map.
              </div>
            </Card>
          </div>
          <div style={{ position: "absolute", left: 640, top: 360, width: 340, ...slide(w.checklist) }}>
            <Card style={{ padding: 26 }}>
              <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Open house plan</div>
              {["Before", "Day of", "After"].map((t, i) => {
                const done = frame > w.checklist + 6 + i * 8;
                return (
                  <div key={t} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", fontSize: 22, fontWeight: 600 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, border: `2.5px solid ${accent}`, background: done ? accent : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {done && <CheckIcon size={20} color="#fff" strokeWidth={3} />}
                    </div>
                    <span style={{ color: done ? C.ink : C.muted }}>{t}</span>
                  </div>
                );
              })}
            </Card>
          </div>
          <div style={{ position: "absolute", left: 120, top: 640, width: 520, ...slide(w.follow, -60) }}>
            <Card style={{ padding: 24, display: "flex", alignItems: "center", gap: 16 }}>
              <IconTile icon={MailIcon} accent={accent} size={52} />
              <div style={{ fontSize: 22, fontWeight: 650 }}>Follow-up to send the morning after</div>
            </Card>
          </div>
          {[0, 1, 2].map((i) => (
            <Sfx key={i} at={w.checklist + 6 + i * 8} name="mouse-click" volume={0.2} />
          ))}
        </div>
      }
    />
  );
}

// --- Video ------------------------------------------------------------------------------

export function VideoScene() {
  const { frame } = useLocal();
  const accent = ACCENT.video;
  const tour = wordFrame("video", "map", 75) - 10;
  const voice = wordFrame("video", "voiceover", 106);
  const captions = wordFrame("video", "captions", 128);
  const reels = wordFrame("video", "Reels", 171);
  const tiktok = wordFrame("video", "TikTok", 192);
  const stories = wordFrame("video", "Stories", 211);
  const play = pop(frame, 20, 12);
  return (
    <FeatureScene
      tab="video"
      title="A 30-second map tour, made for you."
      accentWords={["30-second"]}
      points={[
        { label: "Narrated voiceover", at: voice },
        { label: "Captions on every scene", at: captions },
        { label: "Your branded closing card", at: captions + 20 },
      ]}
      extraLeft={
        <div style={{ display: "flex", gap: 14, marginTop: 34 }}>
          {[
            { t: "Reels", at: reels },
            { t: "TikTok", at: tiktok },
            { t: "Stories", at: stories },
          ].map((p) => {
            const s = pop(frame, p.at);
            return (
              <div key={p.t} style={{ scale: String(0.5 + 0.5 * s), opacity: Math.min(1, s * 1.5) }}>
                <Chip accent={accent} filled size={26}>{p.t}</Chip>
              </div>
            );
          })}
        </div>
      }
      visual={
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div data-round style={{ width: 420, height: 800, borderRadius: 60, background: C.ink, padding: 14, boxShadow: "0 60px 120px -40px rgba(22,22,20,0.55)", scale: String(0.85 + 0.15 * play), opacity: Math.min(1, play * 1.5) }}>
            <div data-round style={{ position: "relative", width: "100%", height: "100%", borderRadius: 48, overflow: "hidden" }}>
              <StylizedMap
                homeAt={tour - 10}
                zoom={[1.5, 1.9]}
                pins={[
                  { x: 610, y: 330, color: "#16a34a", at: tour + 10 },
                  { x: 420, y: 250, color: "#7c3aed", at: tour + 26 },
                  { x: 380, y: 520, color: "#155dfc", at: tour + 42 },
                ]}
                routes={[
                  { d: `M ${HOME.x} ${HOME.y} L 560 ${HOME.y} L 560 330 L 610 330`, color: "#16a34a", at: tour, dur: 18, width: 7 },
                  { d: `M ${HOME.x} ${HOME.y} L ${HOME.x} 250 L 420 250`, color: "#7c3aed", at: tour + 16, dur: 18, width: 7 },
                  { d: `M ${HOME.x} ${HOME.y} L ${HOME.x} 520 L 380 520`, color: "#155dfc", at: tour + 32, dur: 18, width: 7 },
                ]}
              />
              <div style={{ position: "absolute", left: 22, right: 22, top: 30, display: "flex", gap: 6 }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div data-round key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: "rgba(22,22,20,0.15)", overflow: "hidden" }}>
                    <div style={{ height: "100%", background: C.ink, width: `${io(frame, tour + i * 30, tour + i * 30 + 30) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div style={{ position: "absolute", left: 24, right: 24, bottom: 120, textAlign: "center", opacity: io(frame, captions - 4, captions + 8) }}>
                <span data-round style={{ background: C.ink, color: "#fff", fontSize: 30, fontWeight: 800, padding: "8px 14px", borderRadius: 12, lineHeight: 1.6, boxDecorationBreak: "clone" }}>
                  Groceries, a 4-min walk
                </span>
              </div>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", gap: 5, opacity: io(frame, voice - 4, voice + 8) }}>
                {Array.from({ length: 22 }, (_, i) => (
                  <div data-round key={i} style={{ width: 6, borderRadius: 3, background: accent, height: 10 + Math.abs(Math.sin(frame / 3 + i * 0.9)) * 34 }} />
                ))}
              </div>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - io(frame, tour - 14, tour - 4) }}>
                <div data-round style={{ width: 120, height: 120, borderRadius: 999, background: accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <PlayIcon size={56} color="#fff" fill="#fff" />
                </div>
              </div>
            </div>
          </div>
          <Sfx at={tour - 12} name="switch" volume={0.3} />
        </AbsoluteFill>
      }
    />
  );
}
