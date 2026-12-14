// Schools: the headline numbers beside the school map, every school's test
// average (EQAO in Ontario, FSA in BC) against the province as one chart,
// then each school in full (Street View photo, map label, address, grades,
// enrolment, board, distance, walking and car times, and every test result
// as a bar beside the provincial average), grouped by school system and
// level. The provincial averages close it.
import { Image, Text, View } from "@react-pdf/renderer";
import { BarChart3Icon, GraduationCapIcon } from "lucide-react";
import {
  type ResultFieldId,
  SCHOOL_SYSTEMS,
  type School,
  type SchoolTest,
  schoolMapLabels,
  schoolTest,
} from "@/lib/report-sections";
import { eqaoMean } from "@/lib/section-scores";
import { BarList, CHART } from "./charts";
import type { PdfData, PdfImages } from "./data";
import {
  date,
  H2,
  Icon,
  km,
  MODE_ICONS,
  Note,
  placeTimes,
  ReportPage,
  SectionHead,
  Times,
  TimesLegend,
} from "./primitives";
import { MapFrame } from "./sections-location";
import { C, PAGE, s, themed } from "./theme";

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);
const MAP_W = PAGE.content - 150 - 10 - 2;
const PHOTO = 58;

const shortField = (label: string) => label.replace("Grade ", "Gr ").replace(" (OSSLT)", "");
/** Bars run to 100% for EQAO; FSA scores sit around 300–650. */
const barMax = (test: SchoolTest) => (test.id === "FSA" ? 650 : 100);
const byDistance = (list: School[]) => [...list].sort((a, b) => a.distanceMeters - b.distanceMeters);
const nearestOf = (list: School[]) => byDistance(list)[0];

/** A square label badge, as on the map. */
function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ minWidth: 11, height: 11, paddingHorizontal: 2, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 6.5, fontWeight: 700, color: "#ffffff", lineHeight: 1 }}>{label}</Text>
    </View>
  );
}

/** One school, everything we know about it, on one row. */
function SchoolRow({
  x,
  color,
  label,
  photo,
  provincial,
  provincialAverage,
  test,
}: {
  x: School;
  color: string;
  label?: string;
  photo?: PdfImages["schools"][string];
  provincial: number | null;
  provincialAverage: Partial<Record<ResultFieldId, number | null>>;
  test: SchoolTest | null;
}) {
  const avg = test ? eqaoMean(x.results) : null;
  const diff = avg != null && provincial != null ? Math.round(avg - provincial) : null;
  const results = test ? test.fields.filter((f) => x.results[f.id] != null) : [];
  const facts = [
    x.gradeRange ? `Grades ${x.gradeRange}` : null,
    x.enrolment != null ? `${x.enrolment.toLocaleString("en-CA")} students` : null,
    x.participation != null ? `${x.participation}% wrote the FSA` : null,
  ].filter(Boolean);
  return (
    <View
      wrap={false}
      style={[s.row, { gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 7, marginTop: 6 }]}
    >
      <View style={{ width: PHOTO, height: PHOTO, borderRadius: 4, overflow: "hidden", backgroundColor: C.wash }}>
        {photo ? (
          // eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt prop
          <Image src={photo} style={{ width: PHOTO, height: PHOTO, objectFit: "cover" }} />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Icon icon={GraduationCapIcon} size={18} color={color} />
          </View>
        )}
        {label ? (
          <View style={{ position: "absolute", top: 3, left: 3 }}>
            <Badge label={label} color={color} />
          </View>
        ) : null}
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 8.4, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{x.name}</Text>
        {x.address ? <Text style={tiny}>{x.address}</Text> : null}
        <Text style={tiny}>{[...facts, x.board].join(" · ")}</Text>
        <View style={[s.row, { alignItems: "center", gap: 8, marginTop: 4 }]}>
          <Times times={placeTimes(x)} size={7.2} />
          <Text style={tiny}>{km(x.distanceMeters)}</Text>
        </View>
        {avg != null && test ? (
          <View style={[s.row, { alignItems: "center", gap: 4, marginTop: 4 }]}>
            <Text style={{ fontSize: 7.6, fontWeight: 700, color: C.ink }}>{`${test.name} ${test.format(avg)}`}</Text>
            {diff != null ? (
              <Text style={{ fontSize: 7, fontWeight: 600, color: diff < 0 ? C.warn : C.good }}>
                {`${test.formatGap(diff)} vs ${test.place}`}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {results.length > 0 && test ? (
        <View style={{ width: 210, justifyContent: "center" }}>
          <BarList
            labelWidth={58}
            valueWidth={24}
            max={barMax(test)}
            thickness={5}
            gap={2.5}
            color={color}
            rows={results.map((f) => ({
              label: shortField(f.label),
              value: x.results[f.id] ?? null,
              display: x.results[f.id] != null ? test.format(x.results[f.id]!) : "—",
              ref: provincialAverage[f.id] ?? null,
            }))}
          />
        </View>
      ) : null}
    </View>
  );
}

export function SchoolsPage({ d, images, n }: { d: PdfData; images: PdfImages; n: number }) {
  const sc = d.schools;
  if (!sc) return null;
  const labels = schoolMapLabels(sc);
  const test = schoolTest(sc);
  const provincial = test ? eqaoMean(sc.provincialAverage) : null;
  const fmt = (v: number | null | undefined) => (v == null || !test ? "—" : test.format(v));
  const all = sc.systems.flatMap((x) => [...x.elementary, ...x.secondary]);
  const nearestElem = nearestOf(all.filter((x) => x.level === "Elementary"));
  const nearestSec = nearestOf(all.filter((x) => x.level === "Secondary"));
  const best = all
    .map((x) => ({ x, avg: test ? eqaoMean(x.results) : null }))
    .filter((r) => r.avg != null && r.x.distanceMeters <= 5000)
    .sort((a, b) => b.avg! - a.avg!)[0];
  const colorOf = (school: School) =>
    SCHOOL_SYSTEMS.find((sys) => sc.systems.find((x) => x.id === sys.id)?.[school.level === "Elementary" ? "elementary" : "secondary"].some((y) => y.id === school.id))?.color ?? C.ink;
  // Every school with results, nearest first, for the at-a-glance chart.
  const withResults = byDistance(
    all.filter((x, i) => all.findIndex((y) => y.id === x.id) === i && test != null && eqaoMean(x.results) != null),
  );
  const systemsShown = SCHOOL_SYSTEMS.filter((sys) => {
    const x = sc.systems.find((y) => y.id === sys.id);
    return x && x.elementary.length + x.secondary.length > 0;
  });
  const map = images.maps.schools;

  type Stat = { label: string; value: string; sub: string; walk?: boolean };
  const stats = [
    { label: "Schools listed", value: String(all.length), sub: "" },
    nearestElem && { label: "Nearest elementary", value: `${nearestElem.walkMinutes} min`, sub: nearestElem.name, walk: true },
    nearestSec && { label: "Nearest secondary", value: `${nearestSec.walkMinutes} min`, sub: nearestSec.name, walk: true },
    best && test && { label: `Top ${test.name} within 5 km`, value: fmt(best.avg), sub: best.x.name },
  ].filter((x): x is Stat => Boolean(x));

  return (
    <ReportPage section="Schools" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="schools"
        number={n}
        eyebrow="Schools"
        title="Schools nearby"
        lede={
          sc.coverage === "canada" && test?.id === "FSA"
            ? "Nearby public and Catholic schools in each school system (English and French), from Statistics Canada's school list, with BC's Foundation Skills Assessment (FSA) average scores for grades 4 and 7."
            : sc.coverage === "canada"
            ? "Nearby public and Catholic schools in each school system (English and French), from Statistics Canada's school list. Test results are shown for Ontario and BC only."
            : sc.coverage === "nearby"
              ? "The nearest schools, from Google Maps."
              : "Nearby schools in each of Ontario's four school systems, with EQAO results (share of students meeting the provincial standard)."
        }
      />

      <View wrap={false} style={[s.row, { gap: 10, alignItems: "stretch" }]}>
        <View style={{ width: 150, gap: 6 }}>
          {stats.map((x) => (
            <View key={x.label} style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, paddingHorizontal: 10, justifyContent: "center" }}>
              <Text style={tiny}>{x.label}</Text>
              <View style={[s.row, { alignItems: "center", gap: 4 }]}>
                {x.walk ? <Icon icon={MODE_ICONS.walk} size={11} color={C.muted} /> : null}
                <Text style={{ fontSize: 13, fontWeight: 700, color: C.ink, lineHeight: 1.15 }}>{x.value}</Text>
              </View>
              {x.sub ? <Text style={tiny}>{x.sub}</Text> : null}
            </View>
          ))}
        </View>
        {map ? (
          <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 6, overflow: "hidden" }}>
            <MapFrame map={map} height={MAP_W * (244 / 640)} />
            <View style={[s.row, { flexWrap: "wrap", columnGap: 8, rowGap: 2, paddingHorizontal: 7, paddingVertical: 5 }]}>
              <View style={[s.row, { alignItems: "center", gap: 3 }]}>
                <View style={{ width: 7, height: 7, backgroundColor: C.pin, borderWidth: 0.75, borderColor: C.white }} />
                <Text style={tiny}>The home</Text>
              </View>
              {systemsShown.map((sys) => (
                <View key={sys.id} style={[s.row, { alignItems: "center", gap: 3 }]}>
                  <View style={{ width: 7, height: 7, backgroundColor: sys.color }} />
                  <Text style={tiny}>{sys.label}</Text>
                </View>
              ))}
              <Text style={tiny}>· labels match each school below</Text>
            </View>
          </View>
        ) : null}
      </View>

      {withResults.length > 0 && test ? (
        <View wrap={false}>
          <H2 nav={{ section: "schools", record: d.recordSub }} icon={BarChart3Icon} color={C.accent}>
            {`${test.name} results at a glance`}
          </H2>
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 10 }}>
            <BarList
              labelWidth={200}
              valueWidth={70}
              max={barMax(test)}
              thickness={6}
              gap={4}
              reference={provincial != null ? { value: provincial, label: `${test.place} average across all tests (${fmt(provincial)})` } : undefined}
              rows={withResults.map((x) => {
                const avg = eqaoMean(x.results)!;
                const diff = provincial != null ? Math.round(avg - provincial) : null;
                return {
                  label: `${labels.get(x.id) ? `${labels.get(x.id)}  ` : ""}${x.name}`,
                  note: `${x.level} · ${km(x.distanceMeters)}`,
                  value: avg,
                  color: colorOf(x),
                  display: `${fmt(avg)}${diff != null ? `  (${test.formatGap(diff)})` : ""}`,
                };
              })}
            />
            <Text style={[tiny, { marginTop: 6 }]}>
              {test.id === "FSA"
                ? "The school's average FSA score across the grade 4 and 7 literacy and numeracy tests. Bars use the school system's colour; the number in brackets is points above or below the BC public average."
                : "Average share of students meeting the provincial standard across the school's EQAO tests. Bars use the school system's colour; the number in brackets is points above or below Ontario."}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={{ marginTop: 10 }}>
        <TimesLegend />
      </View>
      {sc.systems.map((system) => {
        const meta = SCHOOL_SYSTEMS.find((x) => x.id === system.id)!;
        return (["Elementary", "Secondary"] as const).map((level) => {
          const list = level === "Elementary" ? system.elementary : system.secondary;
          if (list.length === 0) return null;
          const [first, ...rest] = byDistance(list);
          const row = (x: School) => (
            <SchoolRow
              key={x.id}
              x={x}
              color={meta.color}
              label={labels.get(x.id)}
              photo={images.schools[x.id]}
              provincial={provincial}
              provincialAverage={sc.provincialAverage}
              test={test}
            />
          );
          return (
            <View key={`${system.id}-${level}`} style={{ marginBottom: 6 }}>
              {/* The heading stays with its first school. */}
              <View wrap={false}>
                <H2
                  nav={{ section: "schools", record: d.recordSub, label: `${meta.label} ${level.toLowerCase()}` }}
                  icon={GraduationCapIcon}
                  color={meta.color}
                  aside={<Text style={tiny}>{`${level} · ${list.length} ${list.length === 1 ? "school" : "schools"}`}</Text>}
                >
                  {meta.label}
                </H2>
                {row(first)}
              </View>
              {rest.map(row)}
            </View>
          );
        });
      })}

      {test && test.fields.some((f) => sc.provincialAverage[f.id] != null) ? (
        <View wrap={false}>
          <H2 nav={{ section: "schools", record: d.recordSub }}>{`${test.place} average, for comparison`}</H2>
          <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 10 }}>
            <BarList
              labelWidth={120}
              valueWidth={30}
              max={barMax(test)}
              thickness={6}
              gap={4}
              color={CHART.compare}
              rows={test.fields.map((f) => ({
                label: f.label,
                value: sc.provincialAverage[f.id] ?? null,
                display: fmt(sc.provincialAverage[f.id]),
              }))}
            />
            <Text style={[tiny, { marginTop: 6 }]}>
              {test.averageNote} The thin dark mark on each school&apos;s bars is this figure for that test.
              {test.id === "FSA" ? " Not every student writes the FSA, so each school shows the share who did." : ""}
            </Text>
          </View>
        </View>
      ) : null}

      <Note>
        {sc.coverage === "canada"
          ? `School list from Statistics Canada's Open Database of Educational Facilities (${sc.dataYear})${test?.id === "FSA" ? `; FSA results for ${test.year} from the BC Ministry of Education and Child Care` : ""}; photos from Google Street View. Updated ${date(sc.fetchedAt)}.`
          : sc.coverage === "nearby"
            ? `Schools from Google Maps; photos from Google Street View. Updated ${date(sc.fetchedAt)}.`
            : `EQAO results for ${sc.dataYear}. School locations from the Ontario Ministry of Education; photos from Google Street View. Updated ${date(sc.fetchedAt)}.`}
      </Note>
    </ReportPage>
  );
}
