// Charts for the PDF, drawn with react-pdf's own SVG and views (no chart
// library: the PDF is laid out on the server, and vector marks stay sharp in
// print). Marks carry colour; every label, value and legend stays in the
// text inks. Sizes are in points (the page's content box is PAGE.content).
import { Circle, Line, Path, Polyline, Svg, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/stylesheet";
import type { ReactNode } from "react";
import { scoreColor } from "./primitives";
import { C, s, themed } from "./theme";

/**
 * Chart colours. `focus` is this property or area, `compare` the city,
 * province or Canada beside it. `series` is the fixed categorical order
 * (validated for colour-blind separation); assign it in order, never cycled.
 */
export const CHART = themed((c) => ({
  focus: "#257de0",
  compare: c.compare,
  track: c.track,
  grid: c.grid,
  series: [
    "#257de0",
    "#f47230",
    "#00b894",
    "#f2a600",
    "#ee7fac",
    "#008a17",
    "#6a4ce2",
    "#ec4647",
  ],
}) as const);

const label = themed((c) => ({ fontSize: 7.5, color: c.body, lineHeight: 1.25 }) as const);
const value = themed((c) => ({ fontSize: 7.5, fontWeight: 600, color: c.ink, lineHeight: 1.25 }) as const);
const axis = themed((c) => ({ fontSize: 6.5, color: c.muted, lineHeight: 1.2 }) as const);

/** Swatch + name, one per series. Always shown for two or more series. */
export function ChartLegend({
  items,
  line,
}: {
  items: { label: string; color: string }[];
  /** Line keys (trend charts) instead of square swatches. */
  line?: boolean;
}) {
  return (
    <View style={[s.row, { flexWrap: "wrap", gap: 10, marginTop: 6 }]}>
      {items.map((it) => (
        <View key={it.label} style={[s.row, { alignItems: "center", gap: 4 }]}>
          <View
            style={
              line
                ? { width: 10, height: 2, borderRadius: 1, backgroundColor: it.color }
                : { width: 7, height: 7, borderRadius: 1.5, backgroundColor: it.color }
            }
          />
          <Text style={axis}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Score gauge: a 1–5 score as a half dial.
// ---------------------------------------------------------------------------

/** Point on a circle, angle in degrees from 9 o'clock clockwise over the top. */
function polar(cx: number, cy: number, r: number, deg: number) {
  const a = Math.PI - (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/**
 * Half-dial gauge for a 1–5 score: the filled arc and the number carry the
 * score; the word under it (e.g. "Easy") names the band.
 */
export function Gauge({
  score,
  band,
  size = 96,
  color,
}: {
  score: number | null;
  band?: string;
  size?: number;
  color?: string;
}) {
  const stroke = size * 0.11;
  const r = size / 2 - stroke / 2;
  const cx = size / 2;
  const cy = size / 2;
  const share = score == null ? 0 : Math.max(0, Math.min(1, (score - 1) / 4));
  const fill = color ?? scoreColor(score);
  return (
    <View style={{ width: size, alignItems: "center" }}>
      <Svg width={size} height={size / 2 + stroke / 2} viewBox={`0 0 ${size} ${size / 2 + stroke / 2}`}>
        <Path d={arc(cx, cy, r, 0, 180)} stroke={CHART.track} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        {share > 0 ? (
          <Path
            d={arc(cx, cy, r, 0, Math.max(2, share * 180))}
            stroke={fill}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      <View style={{ marginTop: -size * 0.3, alignItems: "center" }}>
        <Text style={{ fontSize: size * 0.27, fontWeight: 700, color: C.ink, lineHeight: 1 }}>
          {score == null ? "—" : Number.isInteger(score) ? String(score) : score.toFixed(1)}
          <Text style={{ fontSize: size * 0.11, fontWeight: 500, color: C.muted }}> /5</Text>
        </Text>
        {band ? (
          <Text style={{ fontSize: Math.max(7, size * 0.09), fontWeight: 600, color: C.body, marginTop: size * 0.07 }}>
            {band}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Horizontal bars: one named row each, value at the bar's tip.
// ---------------------------------------------------------------------------

export type BarRow = {
  label: string;
  value: number | null;
  /** Shown at the tip; defaults to the number. */
  display?: string;
  color?: string;
  /** A muted note under the label (e.g. the place's name). */
  note?: string;
  /** This row's comparison marker (e.g. the Ontario average for it). */
  ref?: number | null;
};

/**
 * Bars on one shared scale (0 → `max`, or the largest value). A thin ink
 * marker shows each row's `ref` (or `reference.value` on every row), named
 * once under the bars by `reference.label`.
 */
export function BarList({
  rows,
  max,
  labelWidth = 120,
  valueWidth = 46,
  thickness = 8,
  color = CHART.focus,
  reference,
  gap = 7,
}: {
  rows: BarRow[];
  max?: number;
  labelWidth?: number;
  valueWidth?: number;
  thickness?: number;
  color?: string;
  reference?: { value?: number; label: string };
  gap?: number;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => Math.max(r.value ?? 0, r.ref ?? 0)), reference?.value ?? 0);
  return (
    <View>
      {rows.map((r, i) => {
        const share = r.value == null ? 0 : Math.max(0, Math.min(1, r.value / top));
        const mark = r.ref ?? reference?.value;
        return (
          <View key={`${r.label}-${i}`} style={[s.row, { alignItems: "center", marginTop: i === 0 ? 0 : gap }]}>
            <View style={{ width: labelWidth, paddingRight: 8 }}>
              <Text style={label}>{r.label}</Text>
              {r.note ? <Text style={[axis, { marginTop: 1 }]}>{r.note}</Text> : null}
            </View>
            <View style={{ flex: 1, height: thickness + 4, justifyContent: "center" }}>
              <View style={{ height: thickness, backgroundColor: CHART.track, borderRadius: thickness / 2 }}>
                {share > 0 ? (
                  <View
                    style={{
                      width: `${Math.max(share * 100, 2)}%`,
                      height: thickness,
                      backgroundColor: r.color ?? color,
                      borderRadius: thickness / 2,
                    }}
                  />
                ) : null}
              </View>
              {mark != null ? (
                <View
                  style={{
                    position: "absolute",
                    left: `${Math.min(1, mark / top) * 100}%`,
                    top: 0,
                    width: 1.2,
                    height: thickness + 4,
                    backgroundColor: C.ink,
                  }}
                />
              ) : null}
            </View>
            <Text style={[value, { width: valueWidth, textAlign: "right" }]}>
              {r.value == null ? "—" : (r.display ?? String(r.value))}
            </Text>
          </View>
        );
      })}
      {reference ? (
        <View style={[s.row, { alignItems: "center", gap: 4, marginTop: 6, marginLeft: labelWidth }]}>
          <View style={{ width: 1.2, height: 8, backgroundColor: C.ink }} />
          <Text style={axis}>{reference.label}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Paired bars: this area beside the city, row by row.
// ---------------------------------------------------------------------------

export type CompareRow = {
  label: string;
  a: number | null;
  b: number | null;
  format: (v: number) => string;
};

/** Two thin bars per row on one shared scale, with a legend. */
export function CompareBars({
  rows,
  aLabel,
  bLabel,
  max,
  labelWidth = 104,
  valueWidth = 44,
  legend = true,
}: {
  rows: CompareRow[];
  aLabel: string;
  bLabel: string;
  max?: number;
  labelWidth?: number;
  valueWidth?: number;
  /** Off when another chart in the same panel already shows it. */
  legend?: boolean;
}) {
  const top = max ?? Math.max(1, ...rows.flatMap((r) => [r.a ?? 0, r.b ?? 0]));
  const bar = (v: number | null, color: string) => (
    <View style={{ height: 6 }}>
      {v != null && v > 0 ? (
        <View
          style={{
            width: `${Math.max((v / top) * 100, 1.5)}%`,
            height: 6,
            backgroundColor: color,
            borderTopRightRadius: 3,
            borderBottomRightRadius: 3,
          }}
        />
      ) : null}
    </View>
  );
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.label} style={[s.row, { alignItems: "center", marginTop: i === 0 ? 0 : 6 }]}>
          <Text style={[label, { width: labelWidth, paddingRight: 8 }]}>{r.label}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            {bar(r.a, CHART.focus)}
            {bar(r.b, CHART.compare)}
          </View>
          <View style={{ width: valueWidth, alignItems: "flex-end" }}>
            <Text style={value}>{r.a == null ? "—" : r.format(r.a)}</Text>
            <Text style={[axis, { marginTop: 1 }]}>{r.b == null ? "—" : r.format(r.b)}</Text>
          </View>
        </View>
      ))}
      {legend ? (
        <ChartLegend
          items={[
            { label: aLabel, color: CHART.focus },
            { label: bLabel, color: CHART.compare },
          ]}
        />
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Parts of a whole: a 100% bar, or a donut.
// ---------------------------------------------------------------------------

export type Part = { label: string; value: number; color?: string };

const partColor = (p: Part, i: number) => p.color ?? CHART.series[i % CHART.series.length];

/** Shares as one bar split into segments (2pt gaps), legend with % below. */
export function StackedBar({
  parts,
  height = 12,
  format = (share) => `${Math.round(share * 100)}%`,
  legend = true,
}: {
  parts: Part[];
  height?: number;
  format?: (share: number) => string;
  legend?: boolean;
}) {
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((sum, p) => sum + p.value, 0) || 1;
  return (
    <View>
      <View style={[s.row, { height, gap: 2 }]}>
        {shown.map((p, i) => (
          <View
            key={p.label}
            style={{
              flexGrow: p.value / total,
              flexBasis: 0,
              height,
              backgroundColor: partColor(p, parts.indexOf(p)),
              borderTopLeftRadius: i === 0 ? 3 : 0,
              borderBottomLeftRadius: i === 0 ? 3 : 0,
              borderTopRightRadius: i === shown.length - 1 ? 3 : 0,
              borderBottomRightRadius: i === shown.length - 1 ? 3 : 0,
            }}
          />
        ))}
      </View>
      {legend ? (
        <View style={[s.row, { flexWrap: "wrap", columnGap: 12, rowGap: 4, marginTop: 7 }]}>
          {parts.map((p, i) => (
            <View key={p.label} style={[s.row, { alignItems: "center", gap: 4 }]}>
              <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: partColor(p, i) }} />
              <Text style={axis}>
                {p.label} <Text style={{ fontWeight: 600, color: C.ink }}>{format(p.value / total)}</Text>
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Donut with the headline share in the middle. Segments are separated by a
 * 2pt surface gap (drawn as white strokes).
 */
export function Donut({
  parts,
  size = 80,
  center,
  caption,
}: {
  parts: Part[];
  size?: number;
  center?: string;
  caption?: string;
}) {
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.value), 0) || 1;
  const stroke = size * 0.16;
  const r = size / 2 - stroke / 2;
  const c = size / 2;
  // Each segment's start and end angle (degrees clockwise from 12 o'clock).
  const shown = parts
    .map((p, i) => ({ p, i, share: Math.max(0, p.value) / total }))
    .filter((x) => x.share > 0);
  const segs = shown.map((x, k) => {
    const from = shown.slice(0, k).reduce((sum, y) => sum + y.share * 360, 0);
    return { ...x, from, to: from + x.share * 360 };
  });
  // Full-circle arcs from angle a to b (0 = 12 o'clock, clockwise).
  const pt = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
  };
  const ring = (from: number, to: number) => {
    const a = pt(from);
    const b = pt(to);
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  };
  const gapDeg = segs.length > 1 ? (2 / (2 * Math.PI * r)) * 360 : 0;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={c} cy={c} r={r} stroke={CHART.track} strokeWidth={stroke} fill="none" />
        {segs.map((x) =>
          x.share >= 0.999 ? (
            <Circle key={x.p.label} cx={c} cy={c} r={r} stroke={partColor(x.p, x.i)} strokeWidth={stroke} fill="none" />
          ) : (
            <Path
              key={x.p.label}
              d={ring(x.from + gapDeg / 2, x.to - gapDeg / 2)}
              stroke={partColor(x.p, x.i)}
              strokeWidth={stroke}
              fill="none"
            />
          ),
        )}
      </Svg>
      {center ? (
        <View style={{ position: "absolute", top: 0, left: 0, width: size, height: size, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: size * 0.2, fontWeight: 700, color: C.ink, lineHeight: 1 }}>{center}</Text>
          {caption ? <Text style={[axis, { marginTop: 2 }]}>{caption}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Trend lines over years.
// ---------------------------------------------------------------------------

export type Series = { label: string; values: (number | null)[]; color: string; dashed?: boolean };

const niceStep = (span: number, ticks: number) => {
  const raw = span / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
};

/**
 * Lines on one y-axis (never two). The first series is the story: it gets
 * the end dot and the end value; the rest are context. Axis labels and the
 * end value are views over the drawing, so text uses the page's fonts.
 */
export function TrendChart({
  series,
  labels,
  width = 300,
  height = 120,
  format = (v) => String(Math.round(v)),
  zero = true,
}: {
  series: Series[];
  labels: string[];
  width?: number;
  height?: number;
  format?: (v: number) => string;
  /** Start the y-axis at 0. */
  zero?: boolean;
}) {
  return (
    <View>
      <TrendPlot series={series} labels={labels} width={width} height={height} format={format} zero={zero} />
      {series.length > 1 ? (
        <ChartLegend line items={series.map((x) => ({ label: x.label, color: x.color }))} />
      ) : null}
    </View>
  );
}

function TrendPlot({
  series,
  labels,
  width,
  height,
  format,
  zero,
}: {
  series: Series[];
  labels: string[];
  width: number;
  height: number;
  format: (v: number) => string;
  zero: boolean;
}) {
  const left = 26;
  const right = 34;
  const top = 8;
  const bottom = 14;
  const w = width - left - right;
  const h = height - top - bottom;
  const all = series.flatMap((x) => x.values).filter((v): v is number => v != null);
  const lo0 = zero ? 0 : Math.min(...all);
  const hi0 = Math.max(...all, 1);
  const step = niceStep(hi0 - lo0 || 1, 3);
  const lo = Math.floor(lo0 / step) * step;
  const hi = Math.ceil(hi0 / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(t);
  const n = Math.max(labels.length, 2);
  const x = (i: number) => left + (labels.length <= 1 ? w / 2 : (i / (n - 1)) * w);
  const y = (v: number) => top + h - ((v - lo) / (hi - lo || 1)) * h;
  const lead = series[0];
  const lastIdx = lead ? lead.values.map((v, i) => (v == null ? -1 : i)).reduce((a, b) => Math.max(a, b), -1) : -1;
  const every = labels.length > 8 ? 2 : 1;
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {ticks.map((t) => (
          <Line key={t} x1={left} x2={left + w} y1={y(t)} y2={y(t)} stroke={CHART.grid} strokeWidth={0.6} />
        ))}
        {[...series].reverse().map((sr) => {
          const pts = sr.values
            .map((v, i) => (v == null ? null : `${x(i).toFixed(2)},${y(v).toFixed(2)}`))
            .filter(Boolean)
            .join(" ");
          return (
            <Polyline
              key={sr.label}
              points={pts}
              stroke={sr.color}
              strokeWidth={sr === lead ? 1.8 : 1.2}
              strokeDasharray={sr.dashed ? "3 2" : undefined}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}
        {lead && lastIdx >= 0 ? (
          <Circle cx={x(lastIdx)} cy={y(lead.values[lastIdx]!)} r={3.2} fill={lead.color} stroke={C.surface} strokeWidth={1.4} />
        ) : null}
      </Svg>
      {ticks.map((t) => (
        <Text key={t} style={[axis, { position: "absolute", left: 0, width: left - 5, textAlign: "right", top: y(t) - 4 }]}>
          {format(t)}
        </Text>
      ))}
      {labels.map((l, i) =>
        i % every === 0 || i === labels.length - 1 ? (
          <Text key={l} style={[axis, { position: "absolute", top: top + h + 4, left: x(i) - 14, width: 28, textAlign: "center" }]}>
            {l}
          </Text>
        ) : null,
      )}
      {lead && lastIdx >= 0 ? (
        <Text style={[value, { position: "absolute", left: x(lastIdx) + 6, top: y(lead.values[lastIdx]!) - 5 }]}>
          {format(lead.values[lastIdx]!)}
        </Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Layout helpers for chart blocks.
// ---------------------------------------------------------------------------

/** A titled chart panel: the title states the finding, the note the source. */
export function ChartPanel({
  title,
  note,
  children,
  style,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  style?: Style;
}) {
  return (
    <View wrap={false} style={[{ borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 12 }, style ?? {}]}>
      <Text style={{ fontSize: 9.5, fontWeight: 600, color: C.ink, marginBottom: 9, lineHeight: 1.3 }}>{title}</Text>
      {children}
      {note ? <Text style={[axis, { marginTop: 8 }]}>{note}</Text> : null}
    </View>
  );
}

/** A big number with a short label: the figure people read first. */
export function BigStat({
  value: v,
  label: l,
  sub,
  color = C.ink,
}: {
  value: string;
  label: string;
  sub?: string;
  color?: string;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, padding: 10 }}>
      <Text style={{ fontSize: 7, color: C.muted, lineHeight: 1.2 }}>{l}</Text>
      <Text style={{ fontSize: 17, fontWeight: 700, color, marginTop: 3, lineHeight: 1.1 }}>{v}</Text>
      {sub ? <Text style={[axis, { marginTop: 3 }]}>{sub}</Text> : null}
    </View>
  );
}

/** Tinted dot used beside text to carry a series' identity. */
export function Swatch({ color, size = 7 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

