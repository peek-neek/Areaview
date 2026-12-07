import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { AGENT_TABS, type TabId } from "./tabs";
import { ACCENT, alpha, Backdrop, C, IconTile, io, pop, SceneShell, Sfx, useLocal, Words } from "./kit";

// The frame every tab scene shares: the report's 12 tabs along the top (the
// underline slides from the previous tab), the tab's name, a headline and
// the points the narration lists on the left, and the tab's visual right.

export const TAB_ORDER = AGENT_TABS.map((t) => t.id);

export function TabRail({ active, dark = false }: { active: TabId | null; dark?: boolean }) {
  const { frame } = useLocal();
  const idx = active ? TAB_ORDER.indexOf(active) : -1;
  const prev = Math.max(0, idx - 1);
  const pos = io(frame, 2, 20, prev, idx);
  const cell = 1700 / TAB_ORDER.length;
  return (
    <div style={{ position: "absolute", left: 110, top: 44, width: 1700, height: 64 }}>
      <div style={{ display: "flex", height: 52 }}>
        {AGENT_TABS.map((t, i) => {
          const on = i === idx;
          const Icon = t.icon;
          const color = on ? ACCENT[t.id] : dark ? "rgba(255,255,255,0.4)" : alpha(C.ink, 0.38);
          return (
            <div key={t.id} style={{ width: cell, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, color, fontSize: 16, fontWeight: on ? 700 : 500, whiteSpace: "nowrap" }}>
              <Icon size={18} color={color} strokeWidth={2.2} style={{ flexShrink: 0 }} />
              {t.label}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 56, height: 2, background: dark ? C.nightBorder : C.border }} />
      {idx >= 0 && (
        <div
          style={{
            position: "absolute",
            top: 54,
            height: 5,
            borderRadius: 4,
            width: cell - 24,
            left: pos * cell + 12,
            background: ACCENT[active!],
          }}
        />
      )}
    </div>
  );
}

export type Point = { label: string; at: number };

export function FeatureScene({
  tab,
  title,
  accentWords = [],
  points,
  visual,
  extraLeft,
  children,
}: {
  tab: TabId;
  title: string;
  accentWords?: string[];
  points: Point[];
  visual: ReactNode;
  extraLeft?: ReactNode;
  children?: ReactNode;
}) {
  const { frame, dur } = useLocal();
  const def = AGENT_TABS.find((t) => t.id === tab)!;
  const accent = ACCENT[tab];
  const index = TAB_ORDER.indexOf(tab) + 1;
  const tilt = io(frame, 0, dur, -7, -2, (t) => t);
  const lift = io(frame, 0, 26);
  return (
    <SceneShell>
      <Backdrop glow={accent} glowAt="78% 55%" />
      <TabRail active={tab} />
      <AbsoluteFill style={{ left: 110, top: 190, width: 660 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: io(frame, 0, 14), translate: `${(1 - io(frame, 0, 18)) * -30}px 0` }}>
          <IconTile icon={def.icon} accent={accent} size={64} solid />
          <div>
            <div style={{ fontSize: 20, fontWeight: 600, color: C.muted, letterSpacing: "0.08em" }}>
              {String(index).padStart(2, "0")} / 12
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: accent, letterSpacing: "-0.02em" }}>{def.label}</div>
          </div>
        </div>
        <Words
          text={title}
          at={4}
          accentWords={accentWords}
          accent={accent}
          style={{ marginTop: 30, fontSize: 74, lineHeight: 1.02, fontWeight: 750, letterSpacing: "-0.045em", color: C.ink }}
        />
        <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 14 }}>
          {points.map((p) => {
            const s = pop(frame, p.at);
            return (
              <div key={p.label} style={{ display: "flex", alignItems: "center", gap: 16, opacity: Math.min(1, s * 1.5), translate: `${(1 - s) * -24}px 0` }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: accent, display: "flex", alignItems: "center", justifyContent: "center", scale: String(0.4 + 0.6 * s) }}>
                  <CheckIcon size={21} color="#fff" strokeWidth={3} />
                </div>
                <div style={{ fontSize: 31, fontWeight: 600, color: C.ink, letterSpacing: "-0.015em" }}>{p.label}</div>
              </div>
            );
          })}
        </div>
        {extraLeft}
      </AbsoluteFill>
      <AbsoluteFill style={{ left: 840, top: 160, width: 1000, height: 860, perspective: 2200 }}>
        <div
          style={{
            width: "100%",
            height: "100%",
            rotate: `0 1 0 ${tilt}deg`,
            opacity: lift,
            translate: `${(1 - lift) * 80}px ${(1 - lift) * 30}px`,
            transformStyle: "preserve-3d",
          }}
        >
          {visual}
        </div>
      </AbsoluteFill>
      {points.map((p) => (
        <Sfx key={p.label} at={p.at} name="mouse-click" volume={0.22} />
      ))}
      {children}
    </SceneShell>
  );
}
