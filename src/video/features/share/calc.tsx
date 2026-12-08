import { ArrowLeftRightIcon, BuildingIcon, CalculatorIcon, CheckIcon, HandCoinsIcon, HouseIcon, LandmarkIcon, type LucideIcon, ReceiptTextIcon, RefreshCcwIcon, TrendingDownIcon, WalletCardsIcon } from "lucide-react";
import type { ReactNode } from "react";
import { alpha, io, T, useLocal } from "../../howto/ui";
import { fontFamily } from "../../launch/kit";
import { Glow, PAGE } from "./parts";

// The buyer's Calculators tab on a shared link (calculators-tab.tsx with
// mortgage-calculator.tsx): prefilled from the listing's price, open to edit,
// nothing saved. Figures come from src/lib/finance (amortize) at the app's
// defaults: 4.49% fixed, 5-year term, 25 years, monthly.

const PRICE = 1_349_000;
/** The two down payments shown: the default 20%, then what the buyer types. */
const STATES = [
  { down: 270_000, loan: 1_079_000, payment: 5965.98, termInterest: 226_125, balance: 947_166, totalInterest: 710_793, totalPaid: 1_789_793 },
  { down: 350_000, loan: 999_000, payment: 5523.64, termInterest: 209_359, balance: 876_941, totalInterest: 658_093, totalPaid: 1_657_093 },
];
const MIN_DOWN = 109_900;
const BLUE = "#2563eb";

const cad = (v: number, cents = false) => `$${v.toLocaleString("en-CA", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;

const GROUPS: { label: string; color: string; items: [LucideIcon, string][] }[] = [
  {
    label: "Buying",
    color: BLUE,
    items: [
      [CalculatorIcon, "Payment"],
      [HandCoinsIcon, "Affordability"],
      [ReceiptTextIcon, "Closing costs"],
      [LandmarkIcon, "Land transfer tax"],
    ],
  },
  {
    label: "Owning",
    color: "#0f766e",
    items: [
      [WalletCardsIcon, "Monthly cost"],
      [BuildingIcon, "Property tax"],
      [TrendingDownIcon, "Prepayment"],
      [RefreshCcwIcon, "Renewal"],
    ],
  },
  {
    label: "Selling",
    color: "#ea580c",
    items: [
      [HouseIcon, "Net sheet"],
      [ArrowLeftRightIcon, "Bridge"],
    ],
  },
];

/** Card geometry in stage coordinates (the page starts at x 200, y 570). */
const X0 = 160 + PAGE.left;
const Y0 = 234 + PAGE.contentTop;
const CARD_TOP = 70;
const IN_W = 620;
export const CALC = {
  price: { x: X0 + IN_W / 2, y: Y0 + CARD_TOP + 70 },
  down: { x: X0 + IN_W / 2, y: Y0 + CARD_TOP + 158 },
  result: { x: X0 + IN_W + 20 + 440, y: Y0 + CARD_TOP + 90 },
  inputs: { x: X0 + IN_W / 2, y: Y0 + CARD_TOP + 180 },
};

function Label({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 20, fontSize: 15, fontWeight: 550 }}>
      {children}
      {right}
    </div>
  );
}

function Field({ children, focus = false, glow = 0 }: { children: ReactNode; focus?: boolean; glow?: number }) {
  return (
    <div style={{ position: "relative", marginTop: 6, height: 44, border: `1px solid ${focus ? alpha(T.ink, 0.55) : T.border}`, boxShadow: focus ? `0 0 0 3px ${alpha(T.ink, 0.08)}` : undefined, background: T.card, display: "flex", alignItems: "center", padding: "0 12px", fontSize: 17, fontVariantNumeric: "tabular-nums" }}>
      <Glow on={glow} inset={-6} />
      {children}
    </div>
  );
}

/**
 * `priceGlow` rings the list price; the down payment is typed from `typeAt`
 * (one digit every 3 frames), and the results move once it's in.
 */
export function BuyerCalculators({ priceGlow = 0, typeAt, resultGlow = 0 }: { priceGlow?: number; typeAt?: number; resultGlow?: number }) {
  const { frame } = useLocal();
  const digits = "350000";
  const typing = typeAt != null && frame >= typeAt - 4;
  const n = typeAt == null ? 0 : Math.max(0, Math.min(digits.length, Math.floor((frame - typeAt) / 3) + 1));
  const doneAt = typeAt == null ? Infinity : typeAt + digits.length * 3 + 2;
  const t = io(frame, doneAt, doneAt + 16);
  const lerp = (k: keyof (typeof STATES)[number]) => STATES[0][k] + (STATES[1][k] - STATES[0][k]) * t;
  const downShown = typing ? (n === 0 ? "" : Number(digits.slice(0, n)).toLocaleString("en-CA")) : STATES[0].down.toLocaleString("en-CA");
  const down = frame >= doneAt ? STATES[1].down : STATES[0].down;
  const focus = typing && frame < doneAt + 20;
  const caret = focus && Math.floor(frame / 8) % 2 === 0;
  const stats: [string, string, string?][] = [
    ["Mortgage amount", cad(Math.round(lerp("loan"))), "Price less down payment"],
    ["Interest over 5-yr term", cad(Math.round(lerp("termInterest")))],
    ["Balance at end of term", cad(Math.round(lerp("balance"))), "After 5 years"],
    ["Total interest", cad(Math.round(lerp("totalInterest"))), "Over 25 years"],
    ["Total cost", cad(Math.round(lerp("totalPaid"))), "Mortgage plus interest"],
    ["Payments (monthly)", "300", "12 a year"],
  ];
  return (
    <div style={{ position: "absolute", left: PAGE.left, width: PAGE.width, top: PAGE.contentTop, fontFamily, color: T.ink }}>
      {/* The calculator groups */}
      <div style={{ display: "flex", gap: 20, height: 60, overflow: "hidden" }}>
        {GROUPS.map((g) => (
          <div key={g.label}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 650, letterSpacing: "0.06em", color: alpha(T.ink, 0.5) }}>
              <span style={{ width: 8, height: 8, background: g.color }} />
              {g.label.toUpperCase()}
            </div>
            <div style={{ marginTop: 6, display: "flex" }}>
              {g.items.map(([Icon, label], i) => {
                const on = g.label === "Buying" && i === 0;
                return (
                  <div key={label} style={{ height: 36, padding: "0 12px 0 6px", marginLeft: i ? -1 : 0, border: `1px solid ${on ? g.color : T.border}`, background: on ? g.color : T.card, color: on ? "#fff" : T.ink, display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 550, whiteSpace: "nowrap" }}>
                    <span style={{ width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", background: on ? alpha("#ffffff", 0.18) : alpha(g.color, 0.12), color: on ? "#fff" : g.color }}>
                      <Icon size={14} />
                    </span>
                    {label}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Inputs */}
      <div style={{ position: "absolute", left: 0, top: CARD_TOP, width: IN_W, height: 370, background: T.card, border: `1px solid ${T.border}`, padding: 22 }}>
        <Label
          right={
            <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: "#059669", fontWeight: 550 }}>
              <CheckIcon size={13} /> List price
            </span>
          }
        >
          Purchase price
        </Label>
        <Field glow={priceGlow}>
          <span style={{ color: T.faint, marginRight: 4 }}>$</span>
          {PRICE.toLocaleString("en-CA")}
        </Field>
        <div style={{ height: 18 }} />
        <Label>Down payment</Label>
        <Field focus={focus}>
          <span style={{ color: T.faint, marginRight: 4 }}>$</span>
          {downShown}
          {caret && <span style={{ width: 2, height: 22, background: T.ink, marginLeft: 1 }} />}
        </Field>
        <div style={{ marginTop: 6, fontSize: 13, color: T.faint }}>
          {Math.round((down / PRICE) * 1000) / 10}% of the price · minimum {cad(MIN_DOWN)}
        </div>
        <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
          {["Minimum", "10%", "20%"].map((c) => (
            <div key={c} style={{ height: 28, padding: "0 10px", border: `1px solid ${T.border}`, display: "flex", alignItems: "center", fontSize: 12, fontWeight: 550 }}>
              {c}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <Label>Interest rate</Label>
            <Field>4.49%</Field>
          </div>
          <div>
            <Label>Term</Label>
            <Field>5 years</Field>
          </div>
        </div>
      </div>

      {/* Results */}
      <div style={{ position: "absolute", left: IN_W + 20, top: CARD_TOP, width: PAGE.width - IN_W - 20, height: 370, background: T.card, border: `1px solid ${T.border}`, padding: 26 }}>
        <div style={{ position: "relative", width: "fit-content" }}>
          <Glow on={resultGlow} inset={-10} />
          <div style={{ fontSize: 15, fontWeight: 600, color: T.sub }}>Monthly payment</div>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: "-0.04em", color: BLUE, fontVariantNumeric: "tabular-nums", lineHeight: 1.15 }}>{cad(lerp("payment"), true)}</div>
        </div>
        <div style={{ marginTop: 4, fontSize: 15, color: T.sub }}>
          On a {cad(Math.round(lerp("loan")))} mortgage at 4.49% fixed, over 25 years.
        </div>
        <div style={{ marginTop: 22, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {stats.map(([label, value, hint]) => (
            <div key={label} style={{ padding: "12px 14px", border: `1px solid ${T.border}`, background: T.bg }}>
              <div style={{ fontSize: 13, color: T.sub }}>{label}</div>
              <div style={{ marginTop: 2, fontSize: 22, fontWeight: 650, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>{value}</div>
              {hint && <div style={{ fontSize: 12, color: T.faint }}>{hint}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
