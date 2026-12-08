// Safety and environment: the headline numbers, the Crime Severity Index as
// a trend line with the province and Canada beside it and the three indexes
// as paired bars, Toronto's neighbourhood crime (rate against the city, with
// counts and trends), flood regulation, and noise sources and air quality
// drawn as distances and a scale. Every figure the old page had is kept.
import { Text, View } from "@react-pdf/renderer";
import { DropletsIcon, ShieldIcon, Volume2Icon, WindIcon } from "lucide-react";
import { CRIME_TYPES } from "@/lib/report-sections";
import { CHART, ChartLegend, TrendChart } from "./charts";
import type { PdfData } from "./data";
import {
  date,
  H2,
  Icon,
  km,
  Note,
  ReportPage,
  SectionHead,
  shortDate,
  Sparkbars,
  tint,
} from "./primitives";
import { C, s, themed } from "./theme";

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);
const n0 = (v: number | null | undefined) =>
  v == null ? "—" : v.toLocaleString("en-CA", { maximumFractionDigits: 0 });

const compare = (local: number | null, reference: number | null, region: string) =>
  local == null || reference == null
    ? null
    : local <= reference
      ? { text: `${Math.round((1 - local / reference) * 100)}% below ${region}`, good: true }
      : { text: `${Math.round((local / reference - 1) * 100)}% above ${region}`, good: false };

const FLOOD = themed((c) => ({
  inside: { label: "Inside a regulated area", short: "Check", color: c.warn },
  nearby: { label: "Near a regulated area", short: "Check", color: c.warn },
  clear: { label: "Not in a regulated area", short: "Clear", color: c.good },
  unknown: { label: "Not checked", short: "—", color: c.muted },
}) as const);

const panel = themed((c) => ({ borderWidth: 1, borderColor: c.line, borderRadius: 6, padding: 10 }) as const);

/** A headline tile: label, big value, a line under it. */
function Tile({ label, value, sub, color = C.ink }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, padding: 9 }}>
      <Text style={tiny}>{label}</Text>
      <Text style={{ fontSize: 15, fontWeight: 700, color, lineHeight: 1.15, marginTop: 2 }}>{value}</Text>
      {sub ? <Text style={tiny}>{sub}</Text> : null}
    </View>
  );
}

/**
 * How far a noise source is: a dot on a track from 0 to `scale`, the near
 * zone (where it's usually heard) tinted. Off the scale or none: no dot.
 */
function Distance({
  label,
  meters,
  scale,
  near,
  value,
  sub,
}: {
  label: string;
  meters: number | null;
  scale: number;
  near: number;
  value: string;
  sub?: string;
}) {
  const at = meters == null ? null : Math.min(1, meters / scale);
  return (
    <View style={[s.row, { alignItems: "center", gap: 10, paddingVertical: 3 }]}>
      <View style={{ width: 96 }}>
        <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{label}</Text>
        {sub ? <Text style={tiny}>{sub}</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: CHART.track }}>
          <View style={{ position: "absolute", left: 0, top: 0, height: 6, width: `${(near / scale) * 100}%`, borderRadius: 3, backgroundColor: tint("#7c3aed", 0.18) }} />
          {at != null ? (
            <View
              style={{
                position: "absolute",
                top: -2,
                left: `${at * 100}%`,
                marginLeft: -5,
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: "#7c3aed",
                borderWidth: 1.5,
                // A ring in the page colour.
                borderColor: C.surface,
              }}
            />
          ) : null}
        </View>
        <View style={[s.row, { justifyContent: "space-between", marginTop: 3 }]}>
          <Text style={tiny}>Home</Text>
          <Text style={tiny}>{`${km(scale)}+`}</Text>
        </View>
      </View>
      <Text style={{ width: 70, textAlign: "right", fontSize: 8.4, fontWeight: 700, color: C.ink }}>{value}</Text>
    </View>
  );
}

export function SafetyPage({ d, n }: { d: PdfData; n: number }) {
  const sf = d.safety;
  if (!sf) return null;
  const area = sf.areaCrime;
  const crime = sf.crime;
  const province = area?.level === "province";
  const overall = area && !province ? compare(area.csi, area.province.csi, area.province.name) : null;
  const flood = FLOOD[sf.flood.status];
  const service = area
    ? `${area.service}${area.policing === "opp" ? " (OPP)" : area.policing === "sq" ? " (SQ)" : area.policing === "rcmp" ? " (RCMP)" : ""}`
    : "";
  const years = area ? area.trend.map((_, i) => String(area.firstYear + i)) : [];
  const indexes = area
    ? ([
        ["Overall", area.csi, area.province.csi],
        ["Violent", area.violentCsi, area.province.violentCsi],
        ["Non-violent", area.nonViolentCsi, area.province.nonViolentCsi],
      ] as const)
    : [];
  const indexMax = Math.max(1, ...indexes.flatMap(([, a, b]) => [a ?? 0, b ?? 0]), area?.canadaCsi ?? 0);
  const noiseValue = (x: { meters: number } | null) =>
    x ? km(x.meters) : sf.noise.roadsCovered ? "None nearby" : "Not available";

  return (
    <ReportPage section="Safety & environment" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="safety"
        number={n}
        eyebrow="Safety & environment"
        title="Safety, noise and environment"
        lede="Police-reported crime, flood regulation, distance to major noise sources, and air quality."
      />

      <View style={[s.row, { gap: 8 }]}>
        {area ? (
          <Tile
            label="Crime Severity Index"
            value={n0(area.csi)}
            sub={overall?.text ?? (province ? `${area.province.name} overall` : undefined)}
            color={overall ? (overall.good ? C.good : C.warn) : C.ink}
          />
        ) : null}
        <Tile label="Flood regulation" value={flood.short} sub={flood.label} color={flood.color} />
        <Tile label="Nearest rail line" value={sf.noise.railway ? km(sf.noise.railway.meters) : "None near"} />
        {sf.airQuality ? (
          <Tile label="Air quality" value={String(sf.airQuality.aqi)} sub={sf.airQuality.category} />
        ) : null}
      </View>

      {area && (
        <View wrap={false}>
          <H2 nav={{ section: "safety", record: d.recordSub }} icon={ShieldIcon} color={C.accent}>
            {`Crime Severity Index, ${area.year}`}
          </H2>
          <View style={panel}>
            <Text style={[tiny, { marginBottom: 8 }]}>
              {province
                ? `${area.province.name} overall (no separate police figures for ${area.municipality ?? "this municipality"}).`
                : `${service}: covers the whole police service area.`}
            </Text>
            <View style={[s.row, { gap: 14 }]}>
              <View style={{ width: 250 }}>
                <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink, marginBottom: 4 }}>
                  {`Overall index, ${area.firstYear}–${area.year}`}
                </Text>
                <TrendChart
                  width={250}
                  height={92}
                  labels={years.map((y) => `’${y.slice(2)}`)}
                  series={[
                    { label: province ? area.province.name : area.service, values: area.trend, color: CHART.focus },
                    ...(!province && area.province.csi != null
                      ? [{ label: `${area.province.name}, ${area.year}`, values: area.trend.map(() => area.province.csi), color: CHART.compare, dashed: true }]
                      : []),
                    ...(area.canadaCsi != null
                      ? [{ label: `Canada, ${area.year}`, values: area.trend.map(() => area.canadaCsi), color: "#8a8580", dashed: true }]
                      : []),
                  ]}
                />
                <Text style={[tiny, { marginTop: 4 }]}>
                  {`Per year: ${area.trend.map((v, i) => `${years[i]} ${v?.toFixed(0) ?? "n/a"}`).join(" · ")}`}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink, marginBottom: 6 }}>
                  {province ? "The three indexes" : `This area against ${area.province.name}`}
                </Text>
                {indexes.map(([label, local, reference]) => {
                  const cmp = province ? null : compare(local, reference, area.province.name);
                  const bars = [
                    { v: local, color: CHART.focus, bold: true },
                    ...(province ? [] : [{ v: reference, color: CHART.compare, bold: false }]),
                  ];
                  return (
                    <View key={label} style={[s.row, { alignItems: "center", gap: 8, paddingVertical: 4, borderTopWidth: 0.5, borderTopColor: C.line }]}>
                      <View style={{ width: 72 }}>
                        <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{label}</Text>
                        {cmp ? (
                          <Text style={{ fontSize: 6.6, fontWeight: 600, color: cmp.good ? C.good : C.warn, lineHeight: 1.25 }}>{cmp.text}</Text>
                        ) : null}
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        {bars.map((b, i) => (
                          <View key={i} style={{ height: 5 }}>
                            {b.v != null ? (
                              <View style={{ width: `${Math.max(2, (b.v / indexMax) * 100)}%`, height: 5, borderRadius: 2.5, backgroundColor: b.color }} />
                            ) : null}
                          </View>
                        ))}
                      </View>
                      <View style={{ width: 22, alignItems: "flex-end" }}>
                        {bars.map((b, i) => (
                          <Text key={i} style={{ fontSize: b.bold ? 7.4 : 6.8, fontWeight: b.bold ? 700 : 400, color: b.bold ? C.ink : C.muted, lineHeight: 1.1 }}>
                            {n0(b.v)}
                          </Text>
                        ))}
                      </View>
                    </View>
                  );
                })}
                {!province ? (
                  <ChartLegend
                    items={[
                      { label: "This police service area", color: CHART.focus },
                      { label: area.province.name, color: CHART.compare },
                    ]}
                  />
                ) : null}
              </View>
            </View>
          </View>
          <Note>
            The index weighs police-reported crime by seriousness (100 = Canada in 2006). Canada: {n0(area.canadaCsi)}.
            Dashed lines show {province ? "" : `${area.province.name} and `}Canada for {area.year} only (yearly figures
            for them aren&apos;t in the analysis). {area.source}.
          </Note>
        </View>
      )}

      {crime ? (
        // The table may run onto the next page; its heading never sits alone.
        <View>
          <H2 nav={{ section: "safety", record: d.recordSub }} icon={ShieldIcon} color={C.accent}>
            {`Neighbourhood crime: ${crime.neighbourhood}`}
          </H2>
          <Text minPresenceAhead={80} style={[tiny, { marginBottom: 6 }]}>
            {crime.year} counts and rates per 100,000 residents
            {crime.population != null ? ` · ${crime.population.toLocaleString("en-CA")} residents` : ""}
            {crime.lowerRateThanShare != null
              ? ` · Lower overall rate than ${Math.round(crime.lowerRateThanShare * 100)}% of the city's neighbourhoods`
              : ""}
          </Text>
          <View style={panel}>
            <View style={[s.row, { gap: 8, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: C.line }]}>
              <Text style={[tiny, { width: 110, fontWeight: 600 }]}>Type</Text>
              <Text style={[tiny, { width: 36, textAlign: "right", fontWeight: 600 }]}>Count</Text>
              <Text style={[tiny, { flex: 1, fontWeight: 600 }]}>Rate per 100,000: here and the city</Text>
              <Text style={[tiny, { width: 76, textAlign: "right", fontWeight: 600 }]}>{`Trend ${crime.firstYear}–${crime.year}`}</Text>
            </View>
            {(() => {
              const max = Math.max(1, ...crime.types.flatMap((t) => [t.rate ?? 0, t.cityRate ?? 0]));
              return crime.types.map((t) => (
                <View key={t.id} wrap={false} style={[s.row, { gap: 8, alignItems: "center", paddingVertical: 2.5, borderBottomWidth: 0.5, borderBottomColor: C.line }]}>
                  <Text style={{ width: 110, fontSize: 7.4, color: C.ink, lineHeight: 1.2 }}>{CRIME_TYPES.find((c) => c.id === t.id)?.label ?? t.id}</Text>
                  <Text style={{ width: 36, textAlign: "right", fontSize: 7.4, fontWeight: 600, color: C.ink, lineHeight: 1.2 }}>{n0(t.count)}</Text>
                  <View style={{ flex: 1, gap: 1 }}>
                    {[
                      [t.rate, CHART.focus, true],
                      [t.cityRate, CHART.compare, false],
                    ].map(([v, color, bold], i) => (
                      <View key={i} style={[s.row, { alignItems: "center", gap: 4 }]}>
                        <View style={{ flex: 1, height: 4 }}>
                          {(v as number | null) != null ? (
                            <View style={{ width: `${Math.max(1.5, ((v as number) / max) * 100)}%`, height: 4, borderRadius: 2, backgroundColor: color as string }} />
                          ) : null}
                        </View>
                        <Text style={{ width: 28, textAlign: "right", fontSize: 6.6, fontWeight: bold ? 700 : 400, color: bold ? C.ink : C.muted, lineHeight: 1.1 }}>
                          {n0(v as number | null)}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <View style={{ width: 76, alignItems: "flex-end" }}>
                    <Sparkbars values={t.trend} width={70} height={12} />
                  </View>
                </View>
              ));
            })()}
            <ChartLegend
              items={[
                { label: crime.neighbourhood, color: CHART.focus },
                { label: "City", color: CHART.compare },
              ]}
            />
          </View>
          <Note>{crime.source}.</Note>
        </View>
      ) : sf.crimeNote ? (
        <Note>{sf.crimeNote}</Note>
      ) : null}

      <View wrap={false}>
        <H2 nav={{ section: "safety", record: d.recordSub }} icon={DropletsIcon} color="#0891b2">
          Flood regulation
        </H2>
        <View style={[panel, s.row, { gap: 12, borderLeftWidth: 3, borderLeftColor: flood.color }]}>
          <View style={{ width: 150 }}>
            <Text style={tiny}>Status</Text>
            <Text style={{ fontSize: 11, fontWeight: 700, color: flood.color, lineHeight: 1.25 }}>{flood.label}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={tiny}>Conservation authority</Text>
            <Text style={{ fontSize: 8.4, fontWeight: 600, color: C.ink }}>{sf.flood.authority ?? "—"}</Text>
            {sf.flood.criteria.length ? (
              <>
                <Text style={[tiny, { marginTop: 4 }]}>Regulated for</Text>
                <Text style={{ fontSize: 8.4, fontWeight: 600, color: C.ink }}>{sf.flood.criteria.join(", ")}</Text>
              </>
            ) : null}
            <Text style={[tiny, { marginTop: 4 }]}>{sf.flood.note}</Text>
          </View>
        </View>
      </View>

      <View wrap={false}>
        <H2 nav={{ section: "safety", record: d.recordSub }} icon={Volume2Icon} color="#7c3aed">
          Noise and air quality
        </H2>
        <View style={[s.row, { gap: 10 }]}>
          <View style={[panel, { flex: 1.35, paddingVertical: 6 }]}>
            <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink }}>How far the noise sources are</Text>
            <Distance label="Nearest highway" meters={sf.noise.highway?.meters ?? null} scale={2000} near={300} value={noiseValue(sf.noise.highway)} />
            <Distance label="Nearest rail line" meters={sf.noise.railway?.meters ?? null} scale={2000} near={300} value={noiseValue(sf.noise.railway)} />
            <Distance
              label="Nearest airport"
              sub={sf.noise.airport?.name}
              meters={sf.noise.airport ? sf.noise.airport.km * 1000 : null}
              scale={30000}
              near={10000}
              value={sf.noise.airport ? `${sf.noise.airport.km.toFixed(1)} km` : "None nearby"}
            />
            <Text style={tiny}>Tinted: the close range where noise is usually noticed (300 m road and rail, 10 km airport).</Text>
          </View>
          <View style={[panel, { flex: 1 }]}>
            <View style={[s.row, { alignItems: "center", gap: 4 }]}>
              <Icon icon={WindIcon} size={8} color={C.good} />
              <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink }}>Air quality</Text>
            </View>
            {sf.airQuality ? (
              <>
                <View style={[s.row, { alignItems: "flex-end", gap: 5, marginTop: 6 }]}>
                  <Text style={{ fontSize: 20, fontWeight: 700, color: C.ink, lineHeight: 1 }}>{sf.airQuality.aqi}</Text>
                  <Text style={[tiny, { marginBottom: 2 }]}>Air Quality Index</Text>
                </View>
                <Text style={{ fontSize: 8, fontWeight: 600, color: C.ink, marginTop: 2 }}>{sf.airQuality.category}</Text>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: CHART.track, marginTop: 6 }}>
                  <View style={{ width: `${Math.max(2, Math.min(100, sf.airQuality.aqi))}%`, height: 6, borderRadius: 3, backgroundColor: sf.airQuality.color?.startsWith("#") ? sf.airQuality.color : C.good }} />
                </View>
                <View style={[s.row, { justifyContent: "space-between", marginTop: 2 }]}>
                  <Text style={tiny}>0</Text>
                  <Text style={tiny}>100</Text>
                </View>
                <Text style={[tiny, { marginTop: 4 }]}>
                  {`Main pollutant: ${sf.airQuality.dominantPollutant?.toUpperCase() ?? "—"}`}
                </Text>
                <Text style={tiny}>{`Observed ${shortDate(sf.airQuality.observedAt)}: a snapshot, not a long-term average`}</Text>
              </>
            ) : (
              <Text style={[tiny, { marginTop: 6 }]}>{sf.airQualityNote ?? "Not available."}</Text>
            )}
            <Text style={[tiny, { marginTop: 2 }]}>Air quality from Google; updated {date(sf.fetchedAt)}.</Text>
          </View>
        </View>
      </View>
    </ReportPage>
  );
}

