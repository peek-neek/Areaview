import { CheckIcon, ClockIcon, MapPinIcon, SearchIcon } from "lucide-react";
import { AbsoluteFill, Easing } from "remotion";
import { AGENT_TABS } from "../tabs";
import { ACCENT, alpha, Backdrop, BrandMark, C, Card, IconTile, io, pop, SceneShell, Sfx, useLocal, Words } from "../kit";
import { wordFrame } from "../timeline";

// --- 1. Hook: the questions every listing gets, one per beat ------------------

const QUESTIONS = [
  { text: "Is the street safe?", word: "Is", fb: 8, rest: { x: -560, y: -300, r: -6 } },
  { text: "How far is the school?", word: "How", fb: 73, rest: { x: 520, y: -330, r: 5 } },
  { text: "What's the commute?", word: "What's", fb: 133, nth: 0, rest: { x: -600, y: 320, r: 4 } },
  { text: "What's being built next door?", word: "What's", fb: 175, nth: 1, rest: null },
];

export function HookScene() {
  const { frame } = useLocal();
  const starts = QUESTIONS.map((q) => wordFrame("hook", q.word, q.fb, q.nth ?? 0) - 3);
  return (
    <SceneShell exit={5}>
      <Backdrop dark glow={C.red} glowAt="50% 50%" />
      {QUESTIONS.map((q, i) => {
        const at = starts[i];
        const next = starts[i + 1] ?? Infinity;
        const enter = pop(frame, at, 14);
        // When the next question arrives, this one flies off to the side.
        const leave = q.rest ? io(frame, next - 2, next + 16) : 0;
        const x = q.rest ? q.rest.x * leave : 0;
        const y = q.rest ? q.rest.y * leave : 0;
        const scale = (0.7 + 0.3 * enter) * (1 - 0.55 * leave);
        if (frame < at) return null;
        return (
          <AbsoluteFill key={q.text} style={{ alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                translate: `${x}px ${y}px`,
                scale: String(scale),
                rotate: `${(q.rest?.r ?? 0) * leave}deg`,
                opacity: Math.min(1, enter * 1.4) * (1 - 0.6 * leave),
                filter: leave > 0 ? `blur(${leave * 3}px)` : undefined,
                fontSize: 120,
                fontWeight: 800,
                letterSpacing: "-0.05em",
                color: "#fff",
                whiteSpace: "nowrap",
                textAlign: "center",
              }}
            >
              {q.text.split(" ").map((w, wi, all) => (
                <span key={wi} style={{ color: wi === all.length - 1 || (i === 3 && wi >= 3) ? C.red : undefined }}>
                  {w}{" "}
                </span>
              ))}
            </div>
          </AbsoluteFill>
        );
      })}
      {starts.map((s, i) => (
        <Sfx key={i} at={s} name="whoosh" volume={0.45} />
      ))}
    </SceneShell>
  );
}

// --- 2. Problem: a hundred questions, hours of digging ----------------------------

const BUBBLES = Array.from({ length: 100 }, (_, i) => ({
  x: ((i * 37) % 20) * 96 + 10 + ((i * 13) % 7) * 4,
  y: Math.floor(i / 20) * 216 + 20 + ((i * 29) % 11) * 9,
  d: (i * 53) % 100,
}));

export function ProblemScene() {
  const { frame } = useLocal();
  const hundred = wordFrame("problem", "hundred", 54);
  const hours = wordFrame("problem", "hours", 132);
  const answering = wordFrame("problem", "answering", 99);
  const swap = io(frame, answering - 4, answering + 10);
  const spin = io(frame, answering, answering + 70, 0, 1440, Easing.inOut(Easing.cubic));
  return (
    <SceneShell>
      <Backdrop dark glow={C.red} glowAt="50% 55%" />
      {BUBBLES.map((b, i) => {
        const at = 6 + (b.d / 100) * (hundred + 6);
        const s = pop(frame, at, 12);
        return (
          <div data-round
            key={i}
            style={{
              position: "absolute",
              left: b.x,
              top: b.y,
              width: 70,
              height: 44,
              borderRadius: 16,
              borderBottomLeftRadius: 4,
              background: i % 9 === 0 ? alpha(C.red, 0.55) : "rgba(255,255,255,0.09)",
              scale: String(s),
              opacity: 0.9 - swap * 0.55,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "rgba(255,255,255,0.6)",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            ?
          </div>
        );
      })}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `radial-gradient(700px 400px at 50% 50%, ${alpha(C.night, 0.92)}, transparent)` }}>
        <div style={{ opacity: 1 - swap, scale: String(1 - swap * 0.1), position: "absolute", textAlign: "center" }}>
          <div style={{ fontSize: 260, fontWeight: 800, color: "#fff", letterSpacing: "-0.06em", lineHeight: 1 }}>
            {Math.round(io(frame, 10, hundred + 14, 1, 100, Easing.out(Easing.quad)))}
          </div>
          <div style={{ fontSize: 50, fontWeight: 600, color: "rgba(255,255,255,0.7)", letterSpacing: "-0.02em" }}>questions per listing</div>
        </div>
        <div style={{ opacity: swap, scale: String(0.9 + swap * 0.1), position: "absolute", display: "flex", alignItems: "center", gap: 44 }}>
          <div style={{ position: "relative", width: 190, height: 190 }}>
            <ClockIcon size={190} color={C.red} strokeWidth={1.6} />
            <div data-round style={{ position: "absolute", left: 93, top: 40, width: 5, height: 58, borderRadius: 3, background: C.red, transformOrigin: "50% 100%", rotate: `${spin}deg` }} />
          </div>
          <Words text="Hours of digging." at={answering} color="#fff" accentWords={["Hours"]} style={{ fontSize: 130, fontWeight: 800, letterSpacing: "-0.05em" }} />
        </div>
      </AbsoluteFill>
      <Sfx at={answering - 2} name="whip" volume={0.35} />
      <Sfx at={hours} name="shutter-modern" volume={0.15} />
    </SceneShell>
  );
}

// --- 3. Reveal: the logo, an address, the report building ------------------------

const ADDRESS = "42 Willow Harbour Ln, Maple Cove, ON";
const STEPS = ["Amenities", "Commute", "Schools", "Safety", "Neighbourhood", "Upside", "AI insights"] as const;
const STEP_TAB = ["amenities", "commute", "schools", "safety", "neighbourhood", "upside", "marketing"] as const;

export function RevealScene() {
  const { frame } = useLocal();
  const type = wordFrame("reveal", "Type", 60) - 4;
  const minutes = wordFrame("reveal", "minutes", 119);
  const flash = 1 - io(frame, 0, 16);
  // The logo starts centred and large, then moves up as the search arrives.
  const up = io(frame, type - 14, type + 10);
  const typed = Math.floor(io(frame, type + 6, type + 50, 0, ADDRESS.length, (t) => t));
  const card = pop(frame, type - 6, 15);
  const stepAt = (i: number) => minutes - 10 + i * 9;
  const caret = Math.floor(frame / 8) % 2 === 0;
  return (
    <SceneShell>
      <Backdrop glow={C.red} glowAt="50% 40%" />
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: 400 - up * 270, display: "flex", alignItems: "center", gap: 26 * (1 - up * 0.4), scale: String(1 - up * 0.42) }}>
          <BrandMark size={170} at={2} />
          <Words text="Areaview" at={10} stagger={0} style={{ fontSize: 150, fontWeight: 750, letterSpacing: "-0.05em", color: C.ink }} />
        </div>
        <div style={{ position: "absolute", top: 630 - up * 280, opacity: io(frame, 26, 40) * (1 - up), fontSize: 40, color: C.muted, fontWeight: 500 }}>
          AI property analysis for Canadian real estate agents
        </div>
        <div style={{ position: "absolute", top: 330, width: 1240, opacity: Math.min(1, card * 1.5), scale: String(0.85 + 0.15 * card) }}>
          <Card style={{ borderRadius: 999, padding: "26px 34px", display: "flex", alignItems: "center", gap: 22 }}>
            <SearchIcon size={40} color={C.muted} />
            <div style={{ fontSize: 42, fontWeight: 500, color: C.ink, flex: 1, letterSpacing: "-0.015em", whiteSpace: "nowrap" }}>
              {ADDRESS.slice(0, typed)}
              <span style={{ opacity: caret ? 1 : 0, color: C.red }}>|</span>
            </div>
            <div style={{ background: C.red, color: "#fff", borderRadius: 999, padding: "16px 30px", fontSize: 30, fontWeight: 700, scale: String(1 - 0.08 * io(frame, type + 54, type + 58) + 0.08 * io(frame, type + 58, type + 66)) }}>
              Get analysis
            </div>
          </Card>
        </div>
        <div style={{ position: "absolute", top: 500, display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", width: 1500 }}>
          {STEPS.map((label, i) => {
            const s = pop(frame, stepAt(i));
            const accent = ACCENT[STEP_TAB[i]];
            return (
              <div key={label} style={{ opacity: Math.min(1, s * 1.5), scale: String(0.6 + 0.4 * s), display: "flex", alignItems: "center", gap: 12, background: C.card, border: `1px solid ${C.border}`, borderRadius: 999, padding: "14px 24px 14px 14px", fontSize: 30, fontWeight: 600, boxShadow: "0 16px 40px -20px rgba(22,22,20,0.3)" }}>
                <div style={{ width: 38, height: 38, borderRadius: 999, background: accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckIcon size={24} color="#fff" strokeWidth={3} />
                </div>
                {label}
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 700, display: "flex", alignItems: "center", gap: 14, opacity: io(frame, stepAt(6) + 6, stepAt(6) + 20) }}>
          <MapPinIcon size={34} color={C.red} />
          <Words text="A complete property analysis, in minutes." at={stepAt(6) + 6} accentWords={["minutes"]} style={{ fontSize: 58, fontWeight: 700, letterSpacing: "-0.035em", color: C.ink }} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {Array.from({ length: 11 }, (_, i) => (
        <Sfx key={i} at={type + 6 + i * 4} name="mouse-click" volume={0.12} />
      ))}
      <Sfx at={type + 56} name="switch" volume={0.35} />
      {STEPS.map((_, i) => (
        <Sfx key={i} at={stepAt(i)} name="mouse-click" volume={0.2} />
      ))}
      <Sfx at={stepAt(6) + 4} name="ding" volume={0.25} />
    </SceneShell>
  );
}

// --- 4. Twelve tabs -----------------------------------------------------------------

export function TabsScene() {
  const { frame } = useLocal();
  const everything = wordFrame("tabs", "everything", 57);
  const look = wordFrame("tabs", "Let's", 161);
  const zoom = io(frame, look + 6, look + 40, 1, 1.06, Easing.inOut(Easing.cubic));
  return (
    <SceneShell>
      <Backdrop glow={C.red} glowAt="50% 30%" />
      <AbsoluteFill style={{ alignItems: "center", scale: String(zoom) }}>
        <div style={{ position: "absolute", top: 120, display: "flex", alignItems: "baseline", gap: 30 }}>
          <div style={{ fontSize: 210, fontWeight: 800, letterSpacing: "-0.06em", color: C.red, lineHeight: 1, scale: String(0.5 + 0.5 * pop(frame, 6, 10)) }}>12</div>
          <Words text="tabs. One analysis." at={18} style={{ fontSize: 110, fontWeight: 800, letterSpacing: "-0.05em", color: C.ink }} />
        </div>
        <div style={{ position: "absolute", top: 420, width: 1680, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 22 }}>
          {AGENT_TABS.map((t, i) => {
            const at = everything - 18 + i * 5;
            const s = pop(frame, at, 12);
            return (
              <div key={t.id} style={{ opacity: Math.min(1, s * 1.6), scale: String(0.5 + 0.5 * s), translate: `0 ${(1 - s) * 40}px` }}>
                <Card style={{ padding: "26px 24px", display: "flex", flexDirection: "column", gap: 18, borderRadius: 26 }}>
                  <IconTile icon={t.icon} accent={ACCENT[t.id]} size={66} />
                  <div style={{ fontSize: 31, fontWeight: 700, letterSpacing: "-0.025em", color: C.ink }}>{t.label}</div>
                </Card>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 860, display: "flex", gap: 40, fontSize: 38, fontWeight: 600, color: C.muted }}>
          <div style={{ opacity: io(frame, everything + 30, everything + 44) }}>Everything buyers ask.</div>
          <div style={{ opacity: io(frame, everything + 60, everything + 74), color: C.ink }}>Everything you need to sell.</div>
        </div>
      </AbsoluteFill>
      {AGENT_TABS.map((_, i) => (
        <Sfx key={i} at={everything - 18 + i * 5} name="mouse-click" volume={0.14} />
      ))}
    </SceneShell>
  );
}
