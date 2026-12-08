import { HardHatIcon, type LucideIcon, SchoolIcon, ShieldCheckIcon } from "lucide-react";
import { Freeze } from "remotion";
import { ReportPage } from "../../howto/report";
import { ACCENT, alpha, BrandMark, C } from "../../launch/kit";
import { INK, LINE, RED, SUB, Void } from "./ui";

// YouTube thumbnails for the launch video (1280×720), in the brand film's
// look: warm paper, square corners, the red primary, the real app on the
// right. Two variants for YouTube's thumbnail test:
//   a · the promise    "Any address. Full analysis."
//   b · the hook       the questions buyers ask, answered
//
//   npm run launch:thumbnail

export type ThumbnailProps = { variant?: "a" | "b" };

/** The analysis page, settled (entrances finished), tilted in from the right. */
function App() {
  return (
    <div style={{ position: "absolute", left: 760, top: 96, width: 1920, height: 1080, transform: "perspective(2400px) rotateY(-14deg) scale(0.6)", transformOrigin: "0 0" }}>
      <Freeze frame={240}>
        <ReportPage />
      </Freeze>
    </div>
  );
}

function Lockup() {
  return (
    <div style={{ position: "absolute", left: 64, top: 52, display: "flex", alignItems: "center", gap: 14 }}>
      <BrandMark size={58} draw={false} />
      <div style={{ fontSize: 44, fontWeight: 750, letterSpacing: "-0.05em" }}>Areaview</div>
      <div style={{ marginLeft: 10, padding: "6px 12px", background: RED, color: "#fff", fontSize: 22, fontWeight: 750, letterSpacing: "0.04em" }}>NEW</div>
    </div>
  );
}

const QUESTIONS: { icon: LucideIcon; text: string; color: string }[] = [
  { icon: ShieldCheckIcon, text: "Is the street safe?", color: ACCENT.safety },
  { icon: SchoolIcon, text: "How far is the school?", color: ACCENT.schools },
  { icon: HardHatIcon, text: "What's being built?", color: ACCENT.upside },
];

export function Thumbnail({ variant = "a" }: ThumbnailProps) {
  return (
    <Void>
      <App />
      {/* Paper behind the type, fading into the app */}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, ${C.paper} 0%, ${C.paper} 52%, ${alpha(C.paper, 0)} 72%)` }} />
      <Lockup />
      {variant === "a" ? (
        <>
          <div style={{ position: "absolute", left: 60, top: 196, fontSize: 112, fontWeight: 800, letterSpacing: "-0.06em", lineHeight: 0.98, color: INK }}>
            <div>Any address.</div>
            <div style={{ color: RED }}>Full analysis.</div>
          </div>
          <div style={{ position: "absolute", left: 64, top: 470, display: "flex", gap: 12 }}>
            {(["schools", "safety", "commute", "amenities"] as const).map((id) => (
              <div key={id} style={{ padding: "10px 16px", background: C.card, border: `1px solid ${LINE}`, borderLeft: `5px solid ${ACCENT[id]}`, fontSize: 26, fontWeight: 650, textTransform: "capitalize" }}>
                {id}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 64, top: 560, fontSize: 34, fontWeight: 550, color: SUB, letterSpacing: "-0.02em" }}>For Canadian realtors</div>
        </>
      ) : (
        <>
          <div style={{ position: "absolute", left: 60, top: 168, display: "flex", flexDirection: "column", gap: 16 }}>
            {QUESTIONS.map(({ icon: Icon, text, color }, i) => (
              <div key={text} style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 26px 16px 18px", background: C.card, border: `1px solid ${LINE}`, boxShadow: "0 18px 40px -24px rgba(22,22,20,0.35)", fontSize: 50, fontWeight: 750, letterSpacing: "-0.04em", translate: `${i * 26}px 0` }}>
                <div style={{ width: 62, height: 62, background: alpha(color, 0.12), color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon size={36} strokeWidth={2.2} />
                </div>
                {text}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 64, top: 540, fontSize: 92, fontWeight: 800, letterSpacing: "-0.06em", color: RED, lineHeight: 1 }}>Answered.</div>
        </>
      )}
    </Void>
  );
}
