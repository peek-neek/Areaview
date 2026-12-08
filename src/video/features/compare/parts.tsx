import { ArrowUpDownIcon, CrownIcon, FileTextIcon, MapPinIcon, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { TOP, WIN } from "../../howto/app";
import { alpha, io, pop, SubmitButton, T, useLocal } from "../../howto/ui";

// The Compare film's pieces of the app: the dashboard's compare search (A/B
// fields, New | Existing analysis source, "Your analyses" list), side chips
// and the gold win crown, as in src/components/globals/compare.

/** Property B's blue (globals.css --compare-b, light theme). */
export const BLUE = "#2563eb";
export const SIDE_COLOR = { a: T.ink, b: BLUE } as const;
export type Side = "a" | "b";

export const ANALYSES = [
  { title: "42 Willow Harbour Ln", subtitle: "Maple Cove, ON", date: "Nov 28" },
  { title: "17 Juniper Hollow Cres", subtitle: "Maple Cove, ON", date: "Dec 2" },
  { title: "88 Birchwood Trail", subtitle: "Cedar Falls, ON", date: "Nov 19" },
  { title: "31 Cedar Glen Rd", subtitle: "Maple Cove, ON", date: "Nov 12" },
];

/** The property's letter on its colour. */
export function SideChip({ side, size = 24, style }: { side: Side; size?: number; style?: CSSProperties }) {
  return (
    <div style={{ width: size, height: size, background: SIDE_COLOR[side], color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.5, fontWeight: 700, flexShrink: 0, ...style }}>
      {side.toUpperCase()}
    </div>
  );
}

/** The comparison's win mark: a gold crown, tilted, springing in at `at`. */
export function Crown({ at, size = 18, style }: { at: number; size?: number; style?: CSSProperties }) {
  const { frame } = useLocal();
  if (frame < at) return null;
  const s = pop(frame, at, 10);
  return (
    <CrownIcon
      size={size}
      fill="#fbbf24"
      color="#d97706"
      strokeWidth={2}
      style={{ rotate: `${30 - (1 - s) * 50}deg`, scale: String(s), flexShrink: 0, ...style }}
    />
  );
}

/** A side's chip with the crown on its top-right corner once it wins. */
export function CrownedChip({ side, at, size = 24 }: { side: Side; at?: number; size?: number }) {
  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <SideChip side={side} size={size} />
      {at != null && <Crown at={at} size={size * 0.62} style={{ position: "absolute", top: -size * 0.3, right: -size * 0.3 }} />}
    </div>
  );
}

// --- Dashboard compare search -------------------------------------------------------

/** The search card on the stage (window content starts at WIN.x, TOP). */
export const CARD = { x: 720, y: 500, w: 760 };
const PAD = 10;
const ROW = 64;
const RIGHT = 108;
const TAB_W = [96, 116];
export const CARD_H = { single: PAD * 2 + ROW, compare: PAD * 2 + ROW * 2 + 1 };
const SRC_W = [134, 172];
const LIST_TOP = 12 + 36 + 38 + 8;
const ITEM = 56;

/** Stage points the cursor aims at. */
export const AIM = {
  compareTab: { x: CARD.x + TAB_W[0] + TAB_W[1] / 2, y: CARD.y - 23 },
  field: (side: Side) => ({ x: CARD.x + 280, y: CARD.y + PAD + ROW / 2 + (side === "b" ? ROW + 1 : 0) }),
  existing: { x: CARD.x + 14 + SRC_W[0] + SRC_W[1] / 2, y: CARD.y + CARD_H.compare + 12 + 18 },
  item: (i: number) => ({ x: CARD.x + 300, y: CARD.y + CARD_H.compare + LIST_TOP + i * ITEM + ITEM / 2 }),
  submit: { x: CARD.x + CARD.w - PAD - 4 - 28, y: CARD.y + CARD_H.compare / 2 },
};

export type FieldState = { value?: ReactNode; badge?: number; placeholder: string };
/** `query`: what is typed while the source is New address (address suggestions show). */
export type PopupState = { open: number; source: number; highlight?: number; items: typeof ANALYSES; query?: string };

/** The heading, Single | Compare tabs, the search card and its popup. */
export function CompareSearch({ mode, a, b, popup, pressed = 0 }: { mode: number; a: FieldState; b: FieldState; popup?: PopupState; pressed?: number }) {
  const left = CARD.x - WIN.x;
  const top = CARD.y - TOP;
  const h = CARD_H.single + (CARD_H.compare - CARD_H.single) * mode;
  const showCompare = mode > 0.5;
  // The old rows fade out, the new ones rise in, as the card eases to size.
  const swap = showCompare ? io(mode, 0.5, 1) : 1 - io(mode, 0, 0.5);
  return (
    <>
      <div style={{ position: "absolute", left, width: CARD.w, top: top - 150, textAlign: "center", fontSize: 46, fontWeight: 650, letterSpacing: "-0.035em" }}>
        Hey, beauty day to sell, eh?
      </div>
      {/* Single | Compare: each tab's underline grows from its middle. */}
      <div style={{ position: "absolute", left, top: top - 46, height: 46, display: "flex", background: T.card, padding: "6px 6px 0" }}>
        {["Single", "Compare"].map((m, i) => {
          const on = i === 1 ? mode : 1 - mode;
          return (
            <div key={m} style={{ width: TAB_W[i] - (i ? 6 : 0), position: "relative", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 500, color: on > 0.5 ? T.ink : T.sub }}>
              {m}
              <div style={{ position: "absolute", left: 8, right: 8, bottom: 0, height: 2.5, background: T.red, scale: `${on} 1` }} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left, top, width: CARD.w, height: h, background: T.card, boxShadow: "0 30px 60px -30px rgba(28,28,26,0.25)", padding: PAD, overflow: "hidden" }}>
        <div style={{ opacity: swap, translate: `0 ${(1 - swap) * 6}px` }}>
          {showCompare ? (
            <div style={{ display: "flex", alignItems: "stretch" }}>
              <div style={{ flex: 1, position: "relative", minWidth: 0 }}>
                {/* The dotted rail joining the two chips. */}
                <div style={{ position: "absolute", left: 29, top: ROW / 2 + 15, height: ROW - 29, borderLeft: `2px dotted ${alpha(T.ink, 0.25)}` }} />
                <Field side="a" {...a} />
                <div style={{ marginLeft: 44, height: 1, background: T.border }} />
                <Field side="b" {...b} />
              </div>
              <div style={{ width: RIGHT, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, paddingRight: 4 }}>
                <div style={{ width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", color: T.sub }}>
                  <ArrowUpDownIcon size={20} />
                </div>
                <SubmitButton size={56} pressed={pressed} />
              </div>
            </div>
          ) : (
            <div style={{ height: ROW, display: "flex", alignItems: "center", gap: 14, padding: "0 4px 0 18px" }}>
              <MapPinIcon size={24} color={T.red} />
              <div style={{ flex: 1, fontSize: 21, color: T.faint }}>Enter a property address</div>
              <SubmitButton size={56} />
            </div>
          )}
        </div>
      </div>
      {popup && popup.open > 0 && <Popup {...popup} top={top + CARD_H.compare} left={left} />}
    </>
  );
}

function Field({ side, value, badge, placeholder }: FieldState & { side: Side }) {
  const { frame } = useLocal();
  const b = badge == null ? 0 : pop(frame, badge, 14);
  return (
    <div style={{ height: ROW, display: "flex", alignItems: "center", gap: 14, padding: "0 12px 0 18px" }}>
      <SideChip side={side} />
      <div style={{ flex: 1, fontSize: 21, color: value ? T.ink : T.faint, whiteSpace: "nowrap", overflow: "hidden" }}>{value || placeholder}</div>
      {b > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, height: 28, padding: "0 10px", border: `1px solid ${T.border}`, fontSize: 14, fontWeight: 550, color: T.sub, scale: String(0.6 + 0.4 * b), opacity: Math.min(1, b * 1.5) }}>
          <FileTextIcon size={13} /> Existing
        </div>
      )}
    </div>
  );
}

function Popup({ open, source, highlight, items, query, top, left }: PopupState & { top: number; left: number }) {
  const existing = source > 0.5;
  return (
    <div style={{ position: "absolute", left, top, width: CARD.w, background: T.card, boxShadow: "0 40px 70px -30px rgba(28,28,26,0.35)", borderTop: `1px solid ${T.border}`, opacity: open, translate: `0 ${(1 - open) * -8}px`, paddingBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 12px 0" }}>
        <div style={{ display: "flex", background: T.muted, padding: 2, position: "relative" }}>
          {/* The pressed item's white face slides with the choice. */}
          <div style={{ position: "absolute", top: 2, bottom: 2, left: 2 + SRC_W[0] * source, width: SRC_W[0] + (SRC_W[1] - SRC_W[0]) * source, background: T.card, boxShadow: "0 1px 3px rgba(28,28,26,0.12)" }} />
          {(
            [
              ["New address", MapPinIcon],
              ["Existing analysis", FileTextIcon],
            ] as [string, LucideIcon][]
          ).map(([label, Icon], i) => {
            const on = i ? source : 1 - source;
            return (
              <div key={label} style={{ width: SRC_W[i], height: 32, display: "flex", alignItems: "center", justifyContent: "center", gap: 7, fontSize: 15, fontWeight: 500, color: on > 0.5 ? T.ink : T.sub, position: "relative" }}>
                <Icon size={15} /> {label}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 14, color: T.sub, opacity: source }}>Free: no new analysis</div>
      </div>
      {existing ? (
        <div style={{ opacity: io(source, 0.5, 1) }}>
          <div style={{ padding: "14px 20px 4px", fontSize: 14, fontWeight: 550, color: T.sub, height: 38 }}>Your analyses</div>
          <div style={{ padding: "8px 8px 0" }}>
            {items.map((it, i) => (
              <div key={it.title} style={{ height: ITEM, display: "flex", alignItems: "center", gap: 14, padding: "0 12px", background: highlight === i ? T.muted : undefined }}>
                <div style={{ width: 34, height: 34, background: T.muted, display: "flex", alignItems: "center", justifyContent: "center", color: T.sub }}>
                  <FileTextIcon size={17} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 18, fontWeight: 550 }}>{it.title}</div>
                  <div style={{ fontSize: 14, color: T.sub }}>{it.subtitle}</div>
                </div>
                <div style={{ fontSize: 14, color: T.sub }}>{it.date}</div>
              </div>
            ))}
          </div>
        </div>
      ) : query && query.length > 2 ? (
        <div style={{ padding: "12px 8px 0", opacity: 1 - source * 2 }}>
          {SUGGESTIONS.map(([main, place], i) => (
            <div key={main} style={{ height: ITEM, display: "flex", alignItems: "center", gap: 14, padding: "0 12px", background: i === 0 ? T.muted : undefined }}>
              <MapPinIcon size={19} color={T.sub} />
              <div>
                <div style={{ fontSize: 18 }}>
                  <b style={{ fontWeight: 650 }}>{main.slice(0, query.length)}</b>
                  {main.slice(query.length)}
                </div>
                <div style={{ fontSize: 14, color: T.sub }}>{place}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: "20px 20px 14px", fontSize: 16, color: T.faint, opacity: 1 - source * 2 }}>Start typing an address</div>
      )}
    </div>
  );
}

/** Address suggestions for a typed "42 Willow Harbour" (made-up places). */
const SUGGESTIONS = [
  ["42 Willow Harbour Ln", "Maple Cove, ON, Canada"],
  ["42 Willow Harbour Rd", "Port Elgin, ON, Canada"],
] as const;

/** A check-marked promise pill for the dark overlay. */
export function Promise({ at, children }: { at: number; children: ReactNode }) {
  const { frame } = useLocal();
  const s = pop(frame, at, 12);
  if (frame < at) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 28px 16px 18px", background: T.ink, color: "#fff", fontSize: 38, fontWeight: 650, letterSpacing: "-0.02em", scale: String(0.7 + 0.3 * s), opacity: Math.min(1, s * 1.6), translate: `0 ${(1 - s) * 30}px`, boxShadow: "0 30px 60px -20px rgba(0,0,0,0.45)" }}>
      <div style={{ width: 40, height: 40, borderRadius: 99, background: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - io(frame, at + 3, at + 12)} />
        </svg>
      </div>
      {children}
    </div>
  );
}
