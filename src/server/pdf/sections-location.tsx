import { condoFeeCheck, formatFeePerSqFt } from "@/lib/condo-fee";
import { formatPerSqFt, formatSqFt, pricePerSqFt } from "@/lib/finance/size";
import { formatOpenHouse, upcomingOpenHouses } from "@/lib/open-house";
import { Image, Link, Path, Svg, Text, View } from "@react-pdf/renderer";
import {
  AlertTriangleIcon,
  CheckIcon,
  HouseIcon,
  type LucideIcon,
  MapPinnedIcon,
} from "lucide-react";
import { formatDuration } from "@/components/globals/report/report-format";
import { AREAVIEW } from "@/lib/branding";
import type { TravelMode } from "@/lib/travel";
import type { PdfData, PdfImage, PdfImages, PdfMap } from "./data";
import {
  Card,
  date,
  Facts,
  Grid,
  H2,
  Icon,
  IconChip,
  money,
  Note,
  Para,
  ReportPage,
  SectionHead,
  tint,
} from "./primitives";
import { C, s } from "./theme";

const MODE_GERUND: Record<TravelMode, string> = {
  walk: "walking",
  drive: "driving",
};

/** One entry on the contents page (and the section's number). */
export type TocEntry = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

function Picture({ image, height }: { image?: PdfImage; height: number }) {
  return image ? (
    // eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt prop
    <Image src={image} style={{ width: "100%", height, objectFit: "cover" }} />
  ) : (
    <View
      style={{
        height,
        backgroundColor: C.wash,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={s.small}>No image available</Text>
    </View>
  );
}

/** Pin sizes (pt), like the web map's pins scaled to the page. */
const PIN = 13;
const HOME_PIN = 17;

/**
 * A map frame: the plain base map with the pins drawn on top, styled like
 * the web page's map (a square in the category colour with a white border
 * and icon, a small label badge; the home a dark square with a house).
 */
export function MapFrame({
  map,
  height,
  homeSize = HOME_PIN,
}: {
  map: PdfMap;
  height: number;
  /** The house marker's size (pt): larger on the cover. */
  homeSize?: number;
}) {
  const square = (x: number, y: number, size: number) => ({
    position: "absolute" as const,
    left: `${(x * 100).toFixed(3)}%`,
    top: `${(y * 100).toFixed(3)}%`,
    marginLeft: -size / 2,
    marginTop: -size / 2,
    width: size,
    height: size,
    borderWidth: 1.5,
    borderColor: "#ffffff",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  });
  return (
    <View style={{ position: "relative", height, overflow: "hidden" }}>
      {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt prop */}
      <Image
        src={map.image}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height,
          objectFit: "cover",
        }}
      />
      {map.pins.map((p, i) => (
        <View
          key={i}
          style={[square(p.x, p.y, PIN), { backgroundColor: p.color }]}
        >
          <Icon icon={p.icon} size={7.5} color="#ffffff" strokeWidth={2.25} />
          {p.label && (
            <View
              style={{
                position: "absolute",
                top: -5,
                right: -5.5,
                minWidth: 7.5,
                height: 7.5,
                paddingHorizontal: 1,
                backgroundColor: "#ffffff",
                borderWidth: 0.5,
                borderColor: "#d4d4d4",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 5,
                  fontWeight: 700,
                  color: C.ink,
                  lineHeight: 1,
                }}
              >
                {p.label}
              </Text>
            </View>
          )}
        </View>
      ))}
      {/* The home last, on top. */}
      <View
        style={[
          square(map.home.x, map.home.y, homeSize),
          {
            backgroundColor: C.pin,
            borderWidth: homeSize > HOME_PIN ? 2 : 1.5,
          },
        ]}
      >
        {/* Areaview's mark: red pin, white house (on the ink square). */}
        <Svg
          viewBox="0 0 24 24"
          style={{ width: homeSize * 0.66, height: homeSize * 0.66 }}
        >
          {AREAVIEW.markPaths.map(({ d, tone }) => (
            <Path
              key={d}
              d={d}
              fill="none"
              stroke={tone === "pin" ? C.accent : "#ffffff"}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      </View>
    </View>
  );
}

export function MapImage({ map, caption }: { map?: PdfMap; caption: string }) {
  if (!map) return null;
  return (
    <View
      style={{ marginBottom: 14, borderWidth: 0.75, borderColor: C.line }}
      wrap={false}
    >
      <MapFrame map={map} height={200} />
      <View
        style={[
          s.row,
          { alignItems: "center", gap: 4, padding: 5, backgroundColor: C.wash },
        ]}
      >
        <Icon icon={MapPinnedIcon} size={8} color={C.muted} />
        <Text style={s.small}>{caption}</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Cover: photos and the property's details, nothing else
// ---------------------------------------------------------------------------

export function CoverPage({ d, images }: { d: PdfData; images: PdfImages }) {
  const l = d.listing;
  const p = d.property;
  const fee = condoFeeCheck({
    fee: l?.condoFee,
    squareFeet: l?.squareFeet,
    covers: l?.condoFeeIncludes,
  });
  const details = [
    { label: "Address", value: d.street },
    {
      label: "Municipality",
      value: [p?.city, p?.province].filter(Boolean).join(", ") || d.place,
    },
    p?.postalCode && { label: "Postal code", value: p.postalCode },
    l?.propertyType && { label: "Property type", value: l.propertyType },
    p?.unitNumber && { label: "Unit", value: p.unitNumber },
    l?.bedrooms != null && { label: "Bedrooms", value: String(l.bedrooms) },
    l?.bathrooms != null && { label: "Bathrooms", value: String(l.bathrooms) },
    l?.squareFeet != null && {
      label: "Size",
      value: `${formatSqFt(l.squareFeet)}${
        pricePerSqFt(l.listPrice, l.squareFeet)
          ? ` (${formatPerSqFt(pricePerSqFt(l.listPrice, l.squareFeet)!)})`
          : ""
      }`,
    },
    l?.listPrice != null && { label: "List price", value: money(l.listPrice) },
    fee && {
      label: "Condo fee",
      value: [
        `${money(fee.fee)}/mo`,
        fee.perSqFt != null && fee.band
          ? `(${formatFeePerSqFt(fee.perSqFt)}, ${fee.band.label.toLowerCase()})`
          : null,
        fee.included.length > 0
          ? `· covers ${fee.included.join(", ").toLowerCase()}`
          : null,
      ]
        .filter(Boolean)
        .join(" "),
    },
    // Open houses are selling content (Pro).
    ...(d.seller ? upcomingOpenHouses(l?.openHouses) : []).map((slot, i, all) => ({
      label: all.length > 1 ? `Open house ${i + 1}` : "Open house",
      value: formatOpenHouse(slot),
    })),
    p?.pin && { label: "Land Registry PIN", value: p.pin },
    p?.rollNumber && { label: "MPAC roll number", value: p.rollNumber },
  ].filter(Boolean) as { label: string; value: string }[];
  const cover = images.maps.cover;

  return (
    <ReportPage
      section="Property analysis"
      bookmark="Cover"
      address={d.address}
      brand={d.brand}
    >
      <View id="cover" style={[s.row, { alignItems: "center", gap: 6 }]}>
        <View style={{ width: 18, height: 3, backgroundColor: C.accent }} />
        <Text style={s.eyebrow}>Property analysis</Text>
      </View>
      <Text style={[s.h1, { fontSize: 28, marginTop: 6 }]}>{d.street}</Text>
      <Text style={s.lede}>
        {d.place || "Canada"} · Prepared {date(d.report.createdAt)}
        {d.report.buildSeconds != null &&
          ` · Built in ${formatDuration(d.report.buildSeconds)}`}
      </Text>

      {/* The home on a street map (no satellite photo). */}
      <View style={{ marginTop: 14, borderWidth: 0.75, borderColor: C.line }}>
        {cover ? (
          <MapFrame map={cover} height={400} homeSize={26} />
        ) : (
          <Picture height={400} />
        )}
      </View>
      {cover ? (
        <Text style={[s.small, { marginTop: 4 }]}>
          Map: Google Maps. The Areaview pin marks the home.
        </Text>
      ) : null}

      <Card style={{ marginTop: 12 }}>
        <View
          style={[s.row, { alignItems: "center", gap: 6, marginBottom: 9 }]}
        >
          <IconChip icon={HouseIcon} color={C.accent} size={18} />
          <Text style={[s.h3, { marginBottom: 0 }]}>Property details</Text>
        </View>
        <Facts items={details} columns={3} />
        {p?.legalDescription ? (
          <View style={{ marginTop: 9 }}>
            <Text style={s.small}>Legal description</Text>
            <Text style={[s.strong, { fontSize: 8.5, marginTop: 1 }]}>
              {p.legalDescription}
            </Text>
          </View>
        ) : null}
        {l?.features ? (
          <View style={{ marginTop: 9 }}>
            <Text style={s.small}>Standout features</Text>
            <Text style={[s.strong, { fontSize: 8.5, marginTop: 1 }]}>
              {l.features}
            </Text>
          </View>
        ) : null}
      </Card>
    </ReportPage>
  );
}

// ---------------------------------------------------------------------------
// Contents
// ---------------------------------------------------------------------------

/** A subsection line on the contents page (from the first layout pass). */
export type TocSub = { id: string; title: string; page: number };

/**
 * Every section with its page, and under it each subsection as a link with
 * its own page, so a reader can jump to e.g. "Flood regulation" directly.
 * Rows are separated by hairlines (no boxes). The same tree is in the PDF
 * viewer's sidebar as bookmarks.
 */
export function ContentsPage({
  d,
  entries,
  pages,
  subs,
}: {
  d: PdfData;
  entries: TocEntry[];
  /** Page per section id, from the first layout pass (empty on that pass). */
  pages: Record<string, number>;
  /** Subsections per section id, in page order (empty on the first pass). */
  subs: Record<string, TocSub[]>;
}) {
  return (
    <ReportPage section="Contents" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="contents"
        eyebrow="Contents"
        title="What's in this analysis"
        lede="Tap a section or subsection to jump to it. The same list is in your PDF viewer's sidebar."
      />
      <View style={{ borderTopWidth: 0.75, borderTopColor: C.line }}>
        {entries.map((e, i) => {
          const list = subs[e.id] ?? [];
          return (
            <View
              key={e.id}
              wrap={false}
              style={{
                flexDirection: "row",
                gap: 9,
                paddingVertical: 4,
                borderBottomWidth: 0.75,
                borderBottomColor: C.line,
              }}
            >
              <Text
                style={{
                  width: 16,
                  fontSize: 9,
                  fontWeight: 700,
                  color: C.accent,
                  paddingTop: 2.5,
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </Text>
              <IconChip icon={e.icon} color={C.ink} size={16} />
              <View style={{ flex: 1 }}>
                <Link src={`#${e.id}`} style={{ textDecoration: "none" }}>
                  <View
                    style={[s.row, { alignItems: "center", minHeight: 16 }]}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 10,
                        fontWeight: 600,
                        color: C.ink,
                        lineHeight: 1.2,
                      }}
                    >
                      {e.title}
                    </Text>
                    <Text
                      style={{ fontSize: 9, fontWeight: 600, color: C.ink }}
                    >
                      {pages[e.id] ? String(pages[e.id]) : "—"}
                    </Text>
                  </View>
                </Link>
                {list.length > 0 ? (
                  <View
                    style={[
                      s.row,
                      {
                        flexWrap: "wrap",
                        columnGap: 12,
                        rowGap: 2,
                        marginTop: 1,
                      },
                    ]}
                  >
                    {list.map((x) => (
                      <Link
                        key={x.id}
                        src={`#${x.id}`}
                        style={{ textDecoration: "none" }}
                      >
                        <Text
                          style={{
                            fontSize: 7.3,
                            color: C.body,
                            lineHeight: 1.3,
                          }}
                        >
                          {x.title}{" "}
                          <Text style={{ color: C.faint }}>{x.page}</Text>
                        </Text>
                      </Link>
                    ))}
                  </View>
                ) : (
                  <Text style={[s.small, { marginTop: 1 }]}>
                    {e.description}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </ReportPage>
  );
}

// ---------------------------------------------------------------------------
// Neighbourhood story (AI)
// ---------------------------------------------------------------------------

export function StoryPage({ d, n }: { d: PdfData; n: number }) {
  const i = d.insights;
  if (!i) return null;
  return (
    <ReportPage
      section="Neighbourhood story"
      address={d.address}
      brand={d.brand}
    >
      <SectionHead
        record={d.recordPage}
        id="story"
        number={n}
        eyebrow="Neighbourhood story"
        title={i.headline}
      />
      <Card accent={C.accent} style={{ marginBottom: 4 }}>
        <Text style={{ fontSize: 10, color: C.ink, lineHeight: 1.55 }}>
          {i.summary}
        </Text>
      </Card>

      <H2 nav={{ section: "story", record: d.recordSub }}>
        A day in the neighbourhood
      </H2>
      <Para>{i.dayInTheLife}</Para>

      {/* Selling is Pro: without it, the facts to look into, no scripts. */}
      {d.seller && (
        <>
          <H2
            nav={{ section: "story", record: d.recordSub }}
            icon={CheckIcon}
            color={C.good}
          >
            Selling points
          </H2>
          <Grid columns={2}>
            {i.highlights.map((h, k) => (
              <Card key={k} style={{ minHeight: 70 }}>
                <View style={[s.row, { gap: 6, alignItems: "flex-start" }]}>
                  <Text
                    style={{
                      fontSize: 8,
                      fontWeight: 700,
                      color: C.white,
                      backgroundColor: C.good,
                      paddingHorizontal: 4,
                      paddingVertical: 1.5,
                    }}
                  >
                    {k + 1}
                  </Text>
                  <Text style={[s.h3, { flex: 1 }]}>{h.title}</Text>
                </View>
                <Text style={[s.p, { fontSize: 8.2 }]}>{h.detail}</Text>
              </Card>
            ))}
          </Grid>
        </>
      )}

      <H2
        nav={{ section: "story", record: d.recordSub }}
        icon={AlertTriangleIcon}
        color={C.warn}
      >
        {d.seller ? "What buyers may ask about" : "Worth looking into"}
      </H2>
      <View style={{ gap: 7 }}>
        {i.watchOuts.map((w, k) => (
          <View key={k} wrap={false}>
            <Card accent={C.warn}>
              <Text style={s.h3}>{w.title}</Text>
              <Text style={s.p}>{w.detail}</Text>
              {d.seller && (
                <View
                  style={{
                    marginTop: 5,
                    backgroundColor: tint(C.good, 0.07),
                    padding: 6,
                  }}
                >
                  <Text style={[s.p, { fontSize: 8.2 }]}>
                    <Text style={[s.strong, { color: C.good }]}>
                      How to address it:{" "}
                    </Text>
                    {w.reframe}
                  </Text>
                </View>
              )}
            </Card>
          </View>
        ))}
      </View>
      <Note>Travel times in this copy use {MODE_GERUND[d.copyMode]}.</Note>
    </ReportPage>
  );
}
