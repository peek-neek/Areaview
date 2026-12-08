// Neighbourhood (census): the headline numbers, then the four groups of
// census figures as charts, each comparing this area with the city: ages
// and households as paired bars, income and education as paired bars,
// owners and renters as donuts, home types as stacked bars. All 21 figures
// for both areas stay on the page, as numbers beside their marks.
import { Text, View } from "@react-pdf/renderer";
import { HomeIcon, UsersIcon, WalletIcon } from "lucide-react";
import { CENSUS_FIELDS, type CensusFieldId } from "@/lib/report-sections";
import { CHART, CompareBars, Donut } from "./charts";
import type { PdfData } from "./data";
import { date, H2, money, Note, ReportPage, SectionHead } from "./primitives";
import { C, PAGE, s, themed } from "./theme";

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);
const COL = (PAGE.content - 12) / 2;
const panel = themed((c) => ({ width: COL, borderWidth: 1, borderColor: c.line, borderRadius: 6, padding: 10 }) as const);

function census(id: CensusFieldId, v: number | null | undefined) {
  if (v == null) return "—";
  const f = CENSUS_FIELDS.find((x) => x.id === id)!;
  switch (f.format) {
    case "percent":
      return `${v.toFixed(1)}%`;
    case "currency":
      return money(v);
    case "decimal":
      return v.toFixed(1);
    default:
      return Math.round(v).toLocaleString("en-CA");
  }
}
const label = (id: CensusFieldId) => CENSUS_FIELDS.find((f) => f.id === id)!.label;

const HOMES: CensusFieldId[] = ["singleDetached", "semiDetached", "rowHouse", "duplex", "lowRise", "highRise"];

/** One whole split into home types, 2pt gaps between segments. */
function HomesBar({ values, title }: { values: Partial<Record<CensusFieldId, number | null>>; title: string }) {
  const parts = HOMES.map((id, i) => ({ id, v: values[id] ?? 0, color: CHART.series[i] })).filter((p) => p.v > 0);
  const total = parts.reduce((sum, p) => sum + p.v, 0) || 1;
  return (
    <View style={{ marginBottom: 7 }}>
      <Text style={[tiny, { marginBottom: 2 }]}>{title}</Text>
      <View style={[s.row, { height: 10, gap: 2 }]}>
        {parts.map((p, i) => (
          <View
            key={p.id}
            style={{
              flexGrow: p.v / total,
              flexBasis: 0,
              height: 10,
              backgroundColor: p.color,
              borderTopLeftRadius: i === 0 ? 3 : 0,
              borderBottomLeftRadius: i === 0 ? 3 : 0,
              borderTopRightRadius: i === parts.length - 1 ? 3 : 0,
              borderBottomRightRadius: i === parts.length - 1 ? 3 : 0,
            }}
          />
        ))}
      </View>
    </View>
  );
}

/** A figure shown as two numbers (this area, then the city). */
function Pair({ id, a, b }: { id: CensusFieldId; a: number | null | undefined; b: number | null | undefined }) {
  return (
    <View style={[s.row, { alignItems: "baseline", gap: 6, marginBottom: 6 }]}>
      <Text style={{ flex: 1, fontSize: 7.5, color: C.body }}>{label(id)}</Text>
      <Text style={{ fontSize: 9, fontWeight: 700, color: C.ink }}>{census(id, a)}</Text>
      <Text style={[tiny, { width: 54, textAlign: "right" }]}>{census(id, b)}</Text>
    </View>
  );
}

export function NeighbourhoodPage({ d, n }: { d: PdfData; n: number }) {
  const dm = d.demographics;
  if (!dm) return null;
  const v = dm.area.values;
  const cv = dm.city?.values ?? {};
  const areaName = dm.area.level === "tract" ? "This area" : "Area";
  const cityName = dm.city?.label ?? "City (not available)";
  const pct = (x: number) => `${x.toFixed(1)}%`;
  const row = (id: CensusFieldId, format = pct) => ({ label: label(id), a: v[id] ?? null, b: cv[id] ?? null, format });
  const vs = (id: CensusFieldId) => (dm.city && cv[id] != null ? `${dm.city.label}: ${census(id, cv[id])}` : undefined);
  const tiles: CensusFieldId[] = ["population", "medianAge", "owners", "density"];
  const nav = { section: "neighbourhood", record: d.recordSub };

  return (
    <ReportPage section="Neighbourhood" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="neighbourhood"
        number={n}
        eyebrow="Neighbourhood"
        title="The neighbourhood in numbers"
        lede={`Statistics Canada ${dm.censusYear} Census for ${dm.area.label}${dm.city ? `, compared with ${dm.city.label}` : ""}.`}
      />

      <View style={[s.row, { gap: 8 }]}>
        {tiles.map((id) => (
          <View key={id} style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, padding: 9 }}>
            <Text style={tiny}>{label(id)}</Text>
            <Text style={{ fontSize: 15, fontWeight: 700, color: C.ink, lineHeight: 1.15, marginTop: 2 }}>{census(id, v[id])}</Text>
            {vs(id) ? <Text style={tiny}>{vs(id)}</Text> : null}
          </View>
        ))}
      </View>

      <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
        <View style={{ width: COL }}>
          <H2 nav={nav} icon={UsersIcon} color={C.accent}>
            People
          </H2>
          <View style={[panel, { width: COL }]} wrap={false}>
            <View style={[s.row, { marginBottom: 4 }]}>
              <Text style={[tiny, { flex: 1 }]} />
              <Text style={[tiny, { fontWeight: 600 }]}>{areaName}</Text>
              <Text style={[tiny, { width: 54, textAlign: "right", fontWeight: 600 }]}>{dm.city?.label ?? "City"}</Text>
            </View>
            <Pair id="population" a={v.population} b={cv.population} />
            <Pair id="density" a={v.density} b={cv.density} />
            <Pair id="medianAge" a={v.medianAge} b={cv.medianAge} />
            <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, marginTop: 2, marginBottom: 6 }}>Ages</Text>
            <CompareBars
              labelWidth={92}
              aLabel={areaName}
              bLabel={cityName}
              rows={[row("age0to14"), row("age15to64"), row("age65plus")]}
            />
          </View>
        </View>
        <View style={{ width: COL }}>
          <H2 nav={nav} icon={UsersIcon} color={C.accent}>
            Households
          </H2>
          <View style={[panel, { width: COL }]} wrap={false}>
            <View style={[s.row, { marginBottom: 4 }]}>
              <Text style={[tiny, { flex: 1 }]} />
              <Text style={[tiny, { fontWeight: 600 }]}>{areaName}</Text>
              <Text style={[tiny, { width: 54, textAlign: "right", fontWeight: 600 }]}>{dm.city?.label ?? "City"}</Text>
            </View>
            <Pair id="householdSize" a={v.householdSize} b={cv.householdSize} />
            <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, marginTop: 2, marginBottom: 6 }}>Household types</Text>
            <CompareBars
              labelWidth={92}
              aLabel={areaName}
              bLabel={cityName}
              rows={[row("coupleWithChildren"), row("coupleNoChildren"), row("oneParent"), row("onePerson")]}
            />
          </View>
        </View>
      </View>

      <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
        <View style={{ width: COL }}>
          <H2 nav={nav} icon={WalletIcon} color={C.accent}>
            Income, tenure and education
          </H2>
          <View style={[panel, { width: COL }]} wrap={false}>
            <CompareBars
              labelWidth={92}
              valueWidth={52}
              legend={false}
              aLabel={areaName}
              bLabel={cityName}
              rows={[row("medianIncome", (x) => money(x))]}
            />
            <View style={{ marginTop: 6 }}>
              <CompareBars labelWidth={92} aLabel={areaName} bLabel={cityName} rows={[row("bachelorPlus")]} />
            </View>
            <Text style={{ fontSize: 7.6, fontWeight: 600, color: C.ink, marginTop: 8, marginBottom: 6 }}>Owners and renters</Text>
            <View style={[s.row, { gap: 14, justifyContent: "center" }]}>
              {[
                { name: areaName, vals: v },
                ...(dm.city ? [{ name: dm.city.label, vals: cv }] : []),
              ].map((x) => (
                <View key={x.name} style={{ alignItems: "center" }}>
                  <Donut
                    size={62}
                    center={x.vals.owners != null ? `${Math.round(x.vals.owners)}%` : "—"}
                    caption="own"
                    parts={[
                      { label: "Owners", value: x.vals.owners ?? 0, color: CHART.focus },
                      { label: "Renters", value: x.vals.renters ?? 0, color: CHART.compare },
                    ]}
                  />
                  <Text style={[tiny, { fontWeight: 600, marginTop: 3 }]}>{x.name}</Text>
                  <Text style={tiny}>{`Owners ${census("owners", x.vals.owners)} · Renters ${census("renters", x.vals.renters)}`}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
        <View style={{ width: COL }}>
          <H2 nav={nav} icon={HomeIcon} color={C.accent}>
            Housing types
          </H2>
          <View style={[panel, { width: COL }]} wrap={false}>
            <HomesBar title={areaName} values={v} />
            {dm.city ? <HomesBar title={dm.city.label} values={cv} /> : null}
            <View style={[s.row, { marginTop: 2, marginBottom: 2 }]}>
              <Text style={[tiny, { flex: 1 }]} />
              <Text style={[tiny, { width: 46, textAlign: "right", fontWeight: 600 }]}>{areaName}</Text>
              <Text style={[tiny, { width: 54, textAlign: "right", fontWeight: 600 }]}>{dm.city?.label ?? "City"}</Text>
            </View>
            {HOMES.map((id, i) => (
              <View key={id} style={[s.row, { alignItems: "center", gap: 5, paddingVertical: 2, borderTopWidth: 0.5, borderTopColor: C.line }]}>
                <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: CHART.series[i] }} />
                <Text style={{ flex: 1, fontSize: 7.4, color: C.body, lineHeight: 1.2 }}>{label(id)}</Text>
                <Text style={{ width: 46, textAlign: "right", fontSize: 7.6, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>{census(id, v[id])}</Text>
                <Text style={[tiny, { width: 54, textAlign: "right", lineHeight: 1.2 }]}>{census(id, cv[id])}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Note>
        Factual census figures for context only. Under the Ontario Human Rights Code, don&apos;t use them to describe or
        steer buyers by age, family status or income. Updated {date(dm.fetchedAt)}.
      </Note>
    </ReportPage>
  );
}

