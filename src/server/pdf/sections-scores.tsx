// The scores and overview pages: the sell / rent / buy score as dials with
// the reasons beside them, what goes into it, the six section scores as
// bars, then every factor and the closest everyday places as charts.
import { Text, View } from "@react-pdf/renderer";
import {
  AlertTriangleIcon,
  BusIcon,
  GaugeIcon,
  GraduationCapIcon,
  type LucideIcon,
  MapPinnedIcon,
  StoreIcon,
  TrophyIcon,
} from "lucide-react";
import { AMENITY_ICONS } from "@/components/globals/report/amenity-icons";
import { TRANSIT_ICONS } from "@/components/globals/report/transit-icons";
import {
  formatRating,
  levelFor,
  MARKET_LEVELS,
  type MarketFactor,
  type MarketScore,
  ratingFor,
} from "@/lib/market-score";
import {
  AMENITY_CATEGORIES,
  type NearbyPlace,
  TRANSIT_KINDS,
} from "@/lib/report-sections";
import type { TravelMode } from "@/lib/travel";
import { CHART, Gauge, StackedBar } from "./charts";
import type { PdfData } from "./data";
import {
  H2,
  Icon,
  IconChip,
  km,
  MODE_ICONS,
  MODE_LABELS,
  MODES,
  ModeTime,
  placeTimes,
  ReportPage,
  scoreColor,
  SectionHead,
  tint,
} from "./primitives";
import { C, s, themed } from "./theme";

const nearestOf = <T extends { distanceMeters: number }>(places: T[]) =>
  [...places].sort((a, b) => a.distanceMeters - b.distanceMeters)[0];

/** Plain-language band for a 1–5 section score. */
const scoreWord = (score: number) =>
  score >= 4.5
    ? "Excellent"
    : score >= 3.5
      ? "Strong"
      : score >= 2.5
        ? "Fair"
        : score >= 1.5
          ? "Weak"
          : "Poor";

const BANDS = [
  [4.6, "4.5–5 Excellent"],
  [3.8, "3.5–4.4 Strong"],
  [3, "2.5–3.4 Fair"],
  [2, "1.5–2.4 Weak"],
  [1.2, "1–1.4 Poor"],
] as const;

/** What each section score measures (mirrors lib/section-scores.ts). */
const SECTIONS = [
  {
    id: "amenities",
    label: "Amenities",
    icon: StoreIcon,
    measures:
      "How quickly you reach the nearest grocery store (counts double), pharmacy, café, restaurant, park and gym, plus other places like healthcare and banks.",
  },
  {
    id: "commute",
    label: "Commute",
    icon: BusIcon,
    measures:
      "How easily you get on transit near home (rapid transit counts more than a bus), plus trip times to downtowns and airports by the faster of transit or the mode shown.",
  },
  {
    id: "schools",
    label: "Schools",
    icon: GraduationCapIcon,
    measures:
      "The closest schools and how far away they are, with test results against the provincial average where they're published (EQAO in Ontario, FSA in BC). Attendance boundaries aren't scored; confirm with the board or district.",
  },
  {
    id: "safety",
    label: "Safety",
    icon: AlertTriangleIcon,
    measures:
      "Police-reported crime against the province (or the neighbourhood's ranking in its city, where police publish one), plus flood regulation, highway, rail and airport noise, and air quality where available.",
  },
  {
    id: "neighbourhood",
    label: "Neighbourhood",
    icon: MapPinnedIcon,
    measures:
      "Variety of home types and a mix of owners and renters, which widen the pool of buyers and tenants. Never based on who lives there.",
  },
  {
    id: "upside",
    label: "Future upside",
    icon: TrophyIcon,
    measures:
      "Transit under construction, major projects and development applications nearby. About 2.6 (neutral) when nothing is planned.",
  },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];
const TRAVEL = new Set<SectionId>(["amenities", "commute", "schools"]);

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);

/** A 1–5 value as a rounded bar on a 0–5 track, in the given colour. */
function RatingBar({
  value,
  color,
  height = 6,
}: {
  value: number | null;
  color: string;
  height?: number;
}) {
  const share = value == null ? 0 : Math.max(0, Math.min(1, value / 5));
  return (
    <View style={{ flex: 1, height, backgroundColor: CHART.track, borderRadius: height / 2 }}>
      {share > 0 ? (
        <View style={{ width: `${share * 100}%`, height, backgroundColor: color, borderRadius: height / 2 }} />
      ) : null}
    </View>
  );
}

/** A factor's 1–5 rating on the market ease scale. */
const factorLevel = (f: MarketFactor) => levelFor(f.score);

/** The two factors that help most and the one or two that hold it back. */
function reasons(factors: MarketFactor[]) {
  const helps = factors
    .filter((f) => f.score >= 0.6)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2);
  const drags = factors
    .filter((f) => f.score < 0.45)
    .sort((a, b) => a.score - b.score || b.weight - a.weight)
    .slice(0, helps.length < 2 ? 2 : 1);
  return [...helps, ...drags];
}

/** One mode's dial with its reasons: what helps (green) and what drags. */
function ModeScore({ mode, score }: { mode: TravelMode; score: MarketScore | null }) {
  const level = score ? MARKET_LEVELS[score.level] : null;
  return (
    <View style={[s.row, { flex: 1, gap: 12, alignItems: "center" }]}>
      <View style={{ alignItems: "center" }}>
        <Gauge score={score?.rating ?? null} band={level?.label ?? "Not enough data"} color={level?.color} size={92} />
        <View style={[s.row, { alignItems: "center", gap: 3, marginTop: 4 }]}>
          <Icon icon={MODE_ICONS[mode]} size={8} color={C.muted} />
          <Text style={tiny}>{MODE_LABELS[mode]}</Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        {(score ? reasons(score.factors) : []).map((f) => {
          const lv = factorLevel(f);
          return (
            <View key={f.id} style={[s.row, { gap: 5 }]}>
              <View
                style={{
                  width: 15,
                  paddingVertical: 1,
                  borderRadius: 2,
                  alignSelf: "flex-start",
                  backgroundColor: tint(MARKET_LEVELS[lv].color, 0.14),
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 6.5, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>{formatRating(ratingFor(f.score))}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{f.label}</Text>
                <Text style={tiny}>{f.detail}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Scores
// ---------------------------------------------------------------------------

export function ScoresPage({ d, n }: { d: PdfData; n: number }) {
  // Factor weights, from the score itself so the page never drifts from it.
  const weights = (MODES.map((m) => d.market[m]).find(Boolean)?.factors ?? []).filter(
    (f, i, all) => all.findIndex((g) => g.id === f.id) === i,
  );
  const sectionScore = (id: SectionId, m: TravelMode) =>
    TRAVEL.has(id)
      ? d.scores[m][id as "amenities" | "commute" | "schools"]
      : d.fixedScores[id as "safety" | "neighbourhood" | "upside"];

  return (
    <ReportPage section="Scores" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="scores"
        number={n}
        eyebrow="Scores"
        title="How this location scores"
        lede="Every score runs from 1 to 5, where 5 is best, for walking and for driving."
      />

      {/* The headline: one dial per mode, with its reasons. */}
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 12 }}>
        <Text style={{ fontSize: 10, fontWeight: 600, color: C.ink }}>
          How easy the location and price make it to sell, rent or buy
        </Text>
        <Text style={[tiny, { marginTop: 2, marginBottom: 10 }]}>
          1 = hard, 5 = very easy. Each reason shows its own 1–5 rating: high ones help the sale, low ones hold it back.
        </Text>
        <View style={[s.row, { gap: 18 }]}>
          {MODES.map((m) => (
            <ModeScore key={m} mode={m} score={d.market[m]} />
          ))}
        </View>
        {weights.length > 0 ? (
          <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 0.75, borderTopColor: C.line }}>
            <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, marginBottom: 6 }}>
              What goes into it
            </Text>
            <StackedBar
              height={9}
              parts={[...weights]
                .sort((a, b) => b.weight - a.weight)
                .map((f) => ({ label: f.label, value: f.weight }))}
            />
            <Text style={[tiny, { marginTop: 5 }]}>
              Price is judged by how many buyers can afford it, not against recent sales. Condition and the
              market matter too.
            </Text>
          </View>
        ) : null}
      </View>

      {/* The six section scores as bars, walk and car where it matters. */}
      <H2 nav={{ section: "scores", record: d.recordSub }} icon={GaugeIcon} color={C.accent}>
        Section scores
      </H2>
      <View style={[s.row, { flexWrap: "wrap", gap: 8 }]}>
        {SECTIONS.map((row) => {
          const travel = TRAVEL.has(row.id);
          const lines = travel
            ? MODES.map((m) => ({ key: m, icon: MODE_ICONS[m], label: MODE_LABELS[m], value: sectionScore(row.id, m) }))
            : [{ key: "any", icon: null, label: "Any way", value: sectionScore(row.id, "walk") }];
          const lead = lines[0].value;
          return (
            <View
              key={row.id}
              wrap={false}
              style={{
                width: (524 - 16) / 3,
                borderWidth: 1,
                borderColor: C.line,
                borderRadius: 6,
                padding: 9,
              }}
            >
              <View style={[s.row, { alignItems: "center", gap: 5 }]}>
                <IconChip icon={row.icon} color={C.ink} size={15} />
                <Text style={{ flex: 1, fontSize: 8.6, fontWeight: 600, color: C.ink }}>{row.label}</Text>
                {lead != null ? <Text style={{ fontSize: 6.8, color: C.muted }}>{scoreWord(lead)}</Text> : null}
              </View>
              <View style={{ gap: 4, marginTop: 8 }}>
                {lines.map((x) => (
                  <View key={x.key} style={[s.row, { alignItems: "center", gap: 5 }]}>
                    <View style={[s.row, { width: 30, alignItems: "center", gap: 2 }]}>
                      {x.icon ? <Icon icon={x.icon} size={7} color={C.muted} /> : null}
                      <Text style={tiny}>{x.label}</Text>
                    </View>
                    <RatingBar value={x.value} color={scoreColor(x.value)} />
                    <Text style={{ width: 16, textAlign: "right", fontSize: 8, fontWeight: 700, color: C.ink }}>
                      {x.value == null ? "—" : x.value.toFixed(1)}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={[tiny, { marginTop: 7 }]}>{row.measures}</Text>
            </View>
          );
        })}
      </View>
      <View style={[s.row, { gap: 12, marginTop: 8, flexWrap: "wrap" }]}>
        {BANDS.map(([v, label]) => (
          <View key={label} style={[s.row, { gap: 3, alignItems: "center" }]}>
            <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: scoreColor(v) }} />
            <Text style={tiny}>{label}</Text>
          </View>
        ))}
      </View>
    </ReportPage>
  );
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

type Essential = { label: string; icon: LucideIcon; color: string; place: NearbyPlace };

function essentialsOf(d: PdfData): Essential[] {
  const out: Essential[] = [];
  for (const id of ["groceries", "pharmacies", "parks", "healthcare"] as const) {
    const place = nearestOf(d.amenities?.categories[id] ?? []);
    const cat = AMENITY_CATEGORIES.find((c) => c.id === id)!;
    if (place) out.push({ label: cat.label, icon: AMENITY_ICONS[id], color: cat.color, place });
  }
  for (const kinds of [["subway", "train", "light_rail"], ["bus", "go_bus"]] as const) {
    const place = nearestOf(
      d.commute?.stations.filter((x) => (kinds as readonly string[]).includes(x.kind)) ?? [],
    );
    if (place) {
      out.push({
        label: kinds[0] === "bus" ? "Bus stop" : "Rapid transit",
        icon: TRANSIT_ICONS[place.kind],
        color: TRANSIT_KINDS[place.kind].color,
        place,
      });
    }
  }
  const schools = d.schools?.systems.flatMap((x) => [...x.elementary, ...x.secondary]) ?? [];
  for (const level of ["Elementary", "Secondary"] as const) {
    const school = nearestOf(schools.filter((x) => x.level === level));
    if (school) {
      out.push({
        label: `${level} school`,
        icon: GraduationCapIcon,
        color: "#7c3aed",
        place: school as unknown as NearbyPlace,
      });
    }
  }
  return out;
}

export function OverviewPage({ d, n }: { d: PdfData; n: number }) {
  const factorIds = Array.from(new Set(MODES.flatMap((m) => d.market[m]?.factors.map((f) => f.id) ?? [])));
  const factor = (m: TravelMode, id: string) => d.market[m]?.factors.find((f) => f.id === id) ?? null;
  const essentials = essentialsOf(d)
    .map((e) => ({ ...e, times: placeTimes(e.place) }))
    .sort((a, b) => (a.times.walk?.minutes ?? 999) - (b.times.walk?.minutes ?? 999));
  // Walking minutes on one scale, capped so one far place doesn't flatten the rest.
  const walkMax = Math.min(
    40,
    Math.max(10, ...essentials.map((e) => e.times.walk?.minutes ?? 0)),
  );

  return (
    <ReportPage section="Overview" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="overview"
        number={n}
        eyebrow="Overview"
        title="The location at a glance"
        lede="Every factor behind the sell / rent / buy score, and how close the everyday places are."
      />

      {d.insights?.headline ? (
        <View style={{ backgroundColor: C.wash, borderRadius: 6, borderLeftWidth: 3, borderLeftColor: C.accent, padding: 11 }}>
          <Text style={{ fontSize: 11.5, fontWeight: 500, color: C.ink, lineHeight: 1.4 }}>{d.insights.headline}</Text>
        </View>
      ) : null}

      {factorIds.length === 0 && essentials.length === 0 ? (
        <View style={{ backgroundColor: C.wash, borderRadius: 6, padding: 14, marginTop: 10 }}>
          <Text style={{ fontSize: 9, fontWeight: 600, color: C.ink }}>Not enough data for the overview yet</Text>
          <Text style={[tiny, { marginTop: 3, fontSize: 7.5 }]}>
            It fills in once the amenities, commute and schools sections are ready. Regenerate those sections in
            the app, then download the PDF again.
          </Text>
        </View>
      ) : null}

      {factorIds.length > 0 && (
        <>
          <H2 nav={{ section: "overview", record: d.recordSub }} icon={TrophyIcon} color={C.accent}>
            Sell / rent / buy score, factor by factor
          </H2>
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 4 }}>
            <View style={[s.row, { paddingVertical: 5, gap: 10 }]}>
              <View style={{ width: 150 }} />
              {MODES.map((m) => (
                <View key={m} style={[s.row, { flex: 1, alignItems: "center", gap: 3 }]}>
                  <Icon icon={MODE_ICONS[m]} size={8} color={C.muted} />
                  <Text style={[tiny, { fontWeight: 600 }]}>{MODE_LABELS[m]}</Text>
                </View>
              ))}
            </View>
            {factorIds.map((id) => {
              const per = MODES.map((m) => factor(m, id));
              const first = per.find(Boolean)!;
              const same = per.every((f) => f?.detail === first.detail);
              return (
                <View
                  key={id}
                  wrap={false}
                  style={[s.row, { gap: 10, paddingVertical: 4, borderTopWidth: 0.5, borderTopColor: C.line }]}
                >
                  <View style={{ width: 150 }}>
                    <Text style={{ fontSize: 8.2, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{first.label}</Text>
                    {same ? <Text style={tiny}>{first.detail}</Text> : null}
                  </View>
                  {per.map((f, i) => (
                    <View key={MODES[i]} style={{ flex: 1, justifyContent: "center" }}>
                      {f ? (
                        <>
                          <View style={[s.row, { alignItems: "center", gap: 6 }]}>
                            <RatingBar value={factorLevel(f)} color={MARKET_LEVELS[factorLevel(f)].color} height={7} />
                            <Text style={{ width: 20, fontSize: 8, fontWeight: 700, color: C.ink }}>
                              {factorLevel(f)}/5
                            </Text>
                          </View>
                          {!same ? <Text style={[tiny, { marginTop: 2 }]}>{f.detail}</Text> : null}
                        </>
                      ) : (
                        <Text style={tiny}>—</Text>
                      )}
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
          <View style={[s.row, { gap: 10, marginTop: 6, flexWrap: "wrap" }]}>
            {([1, 2, 3, 4, 5] as const).map((l) => (
              <View key={l} style={[s.row, { gap: 3, alignItems: "center" }]}>
                <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: MARKET_LEVELS[l].color }} />
                <Text style={tiny}>{`${l} ${MARKET_LEVELS[l].label.toLowerCase()}`}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {essentials.length > 0 && (
        // Heading and panel move together: never a heading alone at the foot.
        <View wrap={false}>
          <H2 nav={{ section: "overview", record: d.recordSub }} icon={MapPinnedIcon} color={C.accent}>
            Closest essentials
          </H2>
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 }}>
            <View style={[s.row, { flexWrap: "wrap", columnGap: 20 }]}>
              {essentials.map((e, i) => {
                const walk = e.times.walk?.minutes ?? null;
                const drive = e.times.drive?.minutes ?? null;
                return (
                  <View
                    key={e.label}
                    style={[
                      s.row,
                      {
                        width: (524 - 24 - 2 - 20) / 2,
                        alignItems: "center",
                        gap: 7,
                        paddingVertical: 5,
                        borderTopWidth: i > 1 ? 0.5 : 0,
                        borderTopColor: C.line,
                      },
                    ]}
                  >
                    <IconChip icon={e.icon} color={e.color} size={15} />
                    <View style={{ width: 98 }}>
                      <Text style={{ fontSize: 7.8, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{e.label}</Text>
                      <Text style={tiny}>{e.place.name}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ height: 6, backgroundColor: CHART.track, borderRadius: 3 }}>
                        {walk != null ? (
                          <View
                            style={{
                              width: `${Math.max(4, Math.min(1, walk / walkMax) * 100)}%`,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: CHART.focus,
                            }}
                          />
                        ) : null}
                      </View>
                      <View style={[s.row, { alignItems: "center", gap: 4, marginTop: 2 }]}>
                        <Text style={tiny}>{km(e.place.distanceMeters)}</Text>
                        {drive != null ? (
                          <ModeTime mode="drive" minutes={drive} estimated={e.times.drive?.estimated} size={6.8} muted />
                        ) : null}
                      </View>
                    </View>
                    <ModeTime mode="walk" minutes={walk} estimated={e.times.walk?.estimated} size={8.5} width={46} />
                  </View>
                );
              })}
            </View>
            <Text style={[tiny, { marginTop: 5 }]}>
              Bars show walking time{walkMax === 40 ? " (capped at 40 min)" : ""}; car time is under each bar.
            </Text>
          </View>
        </View>
      )}
    </ReportPage>
  );
}
