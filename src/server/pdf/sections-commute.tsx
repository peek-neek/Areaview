// Commute and transit: the headline times beside the stop map, trips to
// downtowns and airports as bars (car, transit, and walking when it's
// realistic), and the stops as a compact numbered list matching the map.
import { Text, View } from "@react-pdf/renderer";
import { type LucideIcon, MapPinnedIcon, RouteIcon } from "lucide-react";
import { TRANSIT_ICONS } from "@/components/globals/report/transit-icons";
import { TRANSIT_KINDS, type TransitKind } from "@/lib/report-sections";
import { destinationTime } from "@/lib/travel";
import { CHART, ChartLegend } from "./charts";
import type { PdfData, PdfImages } from "./data";
import {
  date,
  fmtMin,
  H2,
  Icon,
  km,
  MODE_ICONS,
  ModeTime,
  Note,
  placeTimes,
  ReportPage,
  SectionHead,
  TransitIcon,
} from "./primitives";
import { Thumb } from "./sections-amenities";
import { MapFrame } from "./sections-location";
import { C, PAGE, s, themed } from "./theme";

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);
const MAP_W = PAGE.content - 150 - 10 - 2;
const COL = (PAGE.content - 18) / 2;
/** Walks longer than this would flatten the chart: printed as text instead. */
const MAX_WALK = 60;

/** Trip modes on the chart, in a fixed colour order. */
const TRIP = [
  { key: "drive", label: "Car", color: CHART.series[0], icon: MODE_ICONS.drive },
  { key: "transit", label: "Transit", color: CHART.series[2], icon: TransitIcon },
  { key: "walk", label: "Walk", color: CHART.series[1], icon: MODE_ICONS.walk },
] as const;

const nearestOf = <T extends { distanceMeters: number }>(places: T[]) =>
  [...places].sort((a, b) => a.distanceMeters - b.distanceMeters)[0];

export function CommutePage({ d, images, n }: { d: PdfData; images: PdfImages; n: number }) {
  const c = d.commute;
  if (!c) return null;
  const trips = c.destinations.map((x) => {
    const walk = destinationTime(x, "walk");
    return {
      id: x.id,
      label: x.label,
      kind: x.kind ?? (/airport/i.test(x.label) ? "airport" : "downtown"),
      drive: x.driveMinutes,
      driveKm: x.driveKm,
      transit: x.transitMinutes,
      // Charted only when it's a realistic walk; always printed below.
      walk: walk.minutes != null && walk.minutes <= MAX_WALK ? walk.minutes : null,
      walkAll: walk.minutes,
      walkKm: walk.km,
      walkEstimated: walk.estimated,
    };
  });
  const longWalks = c.destinations.some((x) => {
    const w = destinationTime(x, "walk").minutes;
    return w != null && w > MAX_WALK;
  });
  const tripMax = Math.max(10, ...trips.flatMap((t) => [t.drive ?? 0, t.transit ?? 0, t.walk ?? 0]));
  const rapid = nearestOf(c.stations.filter((x) => ["subway", "train", "light_rail"].includes(x.kind)));
  const bus = nearestOf(c.stations.filter((x) => ["bus", "go_bus"].includes(x.kind)));
  const downtown = trips.find((x) => x.kind === "downtown");
  const kinds = Object.keys(TRANSIT_KINDS).filter((k) => c.stations.some((x) => x.kind === k)) as TransitKind[];
  const map = images.maps.transit;
  // Stops in list order (the map's numbers), split into two columns.
  const half = Math.ceil(c.stations.length / 2);
  const columns = [c.stations.slice(0, half), c.stations.slice(half)];

  type Stat = { label: string; value: string; sub: string; icon: LucideIcon };
  const stats = [
    rapid && { label: "Nearest rapid transit", value: fmtMin(rapid.walkMinutes), sub: rapid.name, icon: MODE_ICONS.walk },
    bus && { label: "Nearest bus stop", value: fmtMin(bus.walkMinutes), sub: bus.name, icon: MODE_ICONS.walk },
    downtown?.transit != null && { label: "Downtown by transit", value: fmtMin(downtown.transit), sub: downtown.label, icon: TransitIcon },
    downtown?.drive != null && { label: "Downtown by car", value: fmtMin(downtown.drive), sub: downtown.label, icon: MODE_ICONS.drive },
  ].filter((x): x is Stat => Boolean(x));

  return (
    <ReportPage section="Commute & transit" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="commute"
        number={n}
        eyebrow="Commute & transit"
        title="Getting around"
        lede={`Car and transit times are for ${c.departureLabel} (rush hour).`}
      />

      <View wrap={false} style={[s.row, { gap: 10, alignItems: "stretch" }]}>
        {stats.length > 0 ? (
          <View style={{ width: 150, gap: 6 }}>
            {stats.map((x) => (
              <View key={x.label} style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, paddingHorizontal: 10, justifyContent: "center" }}>
                <Text style={tiny}>{x.label}</Text>
                <View style={[s.row, { alignItems: "center", gap: 4 }]}>
                  <Icon icon={x.icon} size={11} color={C.muted} />
                  <Text style={{ fontSize: 13, fontWeight: 700, color: C.ink, lineHeight: 1.15 }}>{x.value}</Text>
                </View>
                <Text style={tiny}>{x.sub}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {map ? (
          <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 6, overflow: "hidden" }}>
            <MapFrame map={map} height={MAP_W * (244 / 640)} />
            <View style={[s.row, { flexWrap: "wrap", columnGap: 8, rowGap: 2, paddingHorizontal: 7, paddingVertical: 5 }]}>
              <View style={[s.row, { alignItems: "center", gap: 3 }]}>
                <View style={{ width: 7, height: 7, backgroundColor: C.pin, borderWidth: 0.75, borderColor: C.white }} />
                <Text style={tiny}>The home</Text>
              </View>
              {kinds.map((k) => (
                <View key={k} style={[s.row, { alignItems: "center", gap: 3 }]}>
                  <View style={{ width: 7, height: 7, backgroundColor: TRANSIT_KINDS[k].color }} />
                  <Text style={tiny}>{TRANSIT_KINDS[k].label}</Text>
                </View>
              ))}
              <Text style={tiny}>· numbers match the list below</Text>
            </View>
          </View>
        ) : null}
      </View>

      {trips.length > 0 && (
        <View wrap={false}>
          <H2 nav={{ section: "commute", record: d.recordSub }} icon={RouteIcon} color={C.accent}>
            Trips to downtowns and airports
          </H2>
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 }}>
            {trips.map((t, i) => (
              <View
                key={t.id}
                style={[s.row, { gap: 12, paddingVertical: 6, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.line }]}
              >
                <View style={{ width: 140 }}>
                  <Text style={{ fontSize: 8.4, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{t.label}</Text>
                  <Text style={tiny}>
                    {`${t.kind === "airport" ? "Airport" : "Downtown"}${t.driveKm != null ? ` · ${t.driveKm.toFixed(1)} km by road` : ""}`}
                  </Text>
                  {t.walk == null && t.walkAll != null ? (
                    <View style={[s.row, { alignItems: "center", gap: 3 }]}>
                      <ModeTime mode="walk" minutes={t.walkAll} estimated={t.walkEstimated} size={6.8} muted />
                      {t.walkKm != null ? <Text style={tiny}>{`· ${t.walkKm.toFixed(1)} km`}</Text> : null}
                    </View>
                  ) : null}
                </View>
                <View style={{ flex: 1, gap: 3, justifyContent: "center" }}>
                  {TRIP.map((m) => {
                    const v = t[m.key];
                    if (v == null) return null;
                    return (
                      <View key={m.key} style={[s.row, { alignItems: "center", gap: 6 }]}>
                        <View style={{ flex: 1, height: 6 }}>
                          <View
                            style={{
                              width: `${Math.max(2, (v / tripMax) * 100)}%`,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: m.color,
                            }}
                          />
                        </View>
                        <View style={[s.row, { width: 62, alignItems: "center", gap: 3, justifyContent: "flex-end" }]}>
                          <Icon icon={m.icon} size={7} color={C.muted} />
                          <Text style={{ fontSize: 7.6, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>
                            {`${m.key === "walk" && t.walkEstimated ? "~" : ""}${fmtMin(v)}`}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
            <ChartLegend
              items={TRIP.filter((m) => trips.some((t) => t[m.key] != null)).map((m) => ({ label: m.label, color: m.color }))}
            />
            {longWalks ? (
              <Text style={[tiny, { marginTop: 4 }]}>
                Walks over {MAX_WALK} min are listed under the place name instead of charted. ~ = estimated from distance.
              </Text>
            ) : null}
          </View>
        </View>
      )}

      {c.stations.length > 0 && (
        <View wrap={false}>
          <H2 nav={{ section: "commute", record: d.recordSub }} icon={MapPinnedIcon} color={C.accent}>
            Transit stops nearby
          </H2>
          <View style={[s.row, { justifyContent: "space-between" }]}>
            {columns.map((col, ci) => (
              <View key={ci} style={{ width: COL }}>
                {col.map((st, i) => {
                  const kind = TRANSIT_KINDS[st.kind];
                  const t = placeTimes(st);
                  const number = ci * half + i + 1;
                  return (
                    <View
                      key={st.id}
                      style={[s.row, { alignItems: "center", gap: 6, paddingVertical: 4, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.line }]}
                    >
                      {images.places[st.id] ? (
                        <Thumb photo={images.places[st.id]} icon={TRANSIT_ICONS[st.kind]} color={kind.color} />
                      ) : (
                        <View style={{ width: 20, height: 20, borderRadius: 3, backgroundColor: kind.color, alignItems: "center", justifyContent: "center" }}>
                          <Icon icon={TRANSIT_ICONS[st.kind]} size={10} color="#ffffff" strokeWidth={2.25} />
                        </View>
                      )}
                      <Text style={{ width: 10, fontSize: 7, fontWeight: 700, color: C.muted, lineHeight: 1.2 }}>{number}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>
                          {st.name}
                        </Text>
                        <Text style={tiny}>{`${kind.label} · ${km(st.distanceMeters)}`}</Text>
                        {st.address ? (
                          <Text style={[tiny, { fontSize: 6.4 }]}>{st.address}</Text>
                        ) : null}
                      </View>
                      <ModeTime mode="walk" minutes={t.walk?.minutes} estimated={t.walk?.estimated} size={7.6} width={46} />
                      <ModeTime mode="drive" minutes={t.drive?.minutes} estimated={t.drive?.estimated} size={7} width={38} muted empty="" />
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={[s.row, { alignItems: "center", gap: 8, marginTop: 4 }]}>
            <View style={[s.row, { alignItems: "center", gap: 2 }]}>
              <Icon icon={MODE_ICONS.walk} size={7} color={C.muted} />
              <Text style={tiny}>walking (bold)</Text>
            </View>
            <View style={[s.row, { alignItems: "center", gap: 2 }]}>
              <Icon icon={MODE_ICONS.drive} size={7} color={C.muted} />
              <Text style={tiny}>by car (grey)</Text>
            </View>
          </View>
        </View>
      )}

      {!c.routesAvailable && (
        <Note>Live routing was unavailable when this analysis was made, so times are estimated from distance.</Note>
      )}
      <Note>Stops and routes from Google Maps. Updated {date(c.fetchedAt)}.</Note>
    </ReportPage>
  );
}
