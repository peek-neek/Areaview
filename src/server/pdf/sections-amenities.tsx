// Amenities: the headline numbers and the map, one chart of how close the
// nearest place in every category is (grouped by theme), then every place
// found, by category, in compact blocks (name, address, distance, rating,
// walking and car times, and the photo where there is one). Same data as the
// old card per place, in fewer pages.
import { Image, Text, View } from "@react-pdf/renderer";
import { ListIcon, type LucideIcon, MapPinnedIcon, StarIcon } from "lucide-react";
import { AMENITY_ICONS } from "@/components/globals/report/amenity-icons";
import {
  AMENITY_CATEGORIES,
  CORE_AMENITY_CATEGORIES,
  type AmenityCategoryId,
  FEATURED_AMENITY_CATEGORIES,
  type NearbyPlace,
} from "@/lib/report-sections";
import { CHART } from "./charts";
import type { PdfData, PdfImage, PdfImages } from "./data";
import {
  date,
  H2,
  km,
  Icon,
  IconChip,
  MODE_ICONS,
  ModeTime,
  Note,
  placeTimes,
  ReportPage,
  SectionHead,
  subAnchor,
  tint,
} from "./primitives";
import { MapFrame } from "./sections-location";
import { C, PAGE, s, themed } from "./theme";

/** Themes for the 36 categories, in reading order. */
const GROUPS: { label: string; ids: AmenityCategoryId[] }[] = [
  { label: "Food and drink", ids: ["groceries", "convenience", "bakeries", "cafes", "restaurants", "liquor"] },
  { label: "Health", ids: ["doctors", "pharmacies", "dentists", "healthcare", "vets"] },
  { label: "Family and learning", ids: ["childcare", "playgrounds", "libraries", "universities", "activities"] },
  { label: "Outdoors and fitness", ids: ["parks", "trails", "dogParks", "gyms", "recreation"] },
  {
    label: "Shopping and services",
    ids: ["shopping", "departmentStores", "homeImprovement", "banks", "postOffices", "governmentServices", "laundromats", "spas"],
  },
  { label: "Car", ids: ["gas", "evCharging", "carRepair"] },
  { label: "Culture and community", ids: ["entertainment", "cinemas", "worship", "fireStations"] },
];

/** Walking minutes the bars run to; anything further fills the bar. */
const WALK_SCALE = 30;
const COL = (PAGE.content - 18) / 2;
/** Place thumbnail size (pt). */
const THUMB = 20;
/** The map's width beside the stats (its frame keeps the base map's shape). */
const MAP_W = PAGE.content - 150 - 10 - 2;

const tiny = themed((c) => ({ fontSize: 6.8, color: c.muted, lineHeight: 1.3 }) as const);
const catOf = (id: AmenityCategoryId) => AMENITY_CATEGORIES.find((c) => c.id === id)!;

/** Split the groups into two columns of about the same height. */
function balance<T extends { ids: unknown[] }>(groups: T[]): [T[], T[]] {
  const rows = (list: T[]) => list.reduce((sum, g) => sum + g.ids.length + 1.6, 0);
  let best: [T[], T[]] = [groups, []];
  for (let i = 1; i < groups.length; i++) {
    const pair: [T[], T[]] = [groups.slice(0, i), groups.slice(i)];
    if (Math.abs(rows(pair[0]) - rows(pair[1])) < Math.abs(rows(best[0]) - rows(best[1]))) best = pair;
  }
  return best;
}

const byDistance = (list: NearbyPlace[]) => [...list].sort((a, b) => a.distanceMeters - b.distanceMeters);

/** One category's row: nearest walking time as a bar, and how many were found. */
function NearestRow({ id, places }: { id: AmenityCategoryId; places: NearbyPlace[] }) {
  const cat = catOf(id);
  const near = byDistance(places)[0];
  const walk = near ? placeTimes(near).walk?.minutes ?? null : null;
  return (
    <View style={[s.row, { alignItems: "center", gap: 6, minHeight: 11.5 }]}>
      <Icon icon={AMENITY_ICONS[id]} size={8} color={cat.color} />
      <Text style={{ width: 92, fontSize: 7.4, color: near ? C.body : C.faint, lineHeight: 1.2 }}>
        {cat.label}
      </Text>
      <View style={{ flex: 1, height: 6, backgroundColor: CHART.track, borderRadius: 3 }}>
        {walk != null ? (
          <View
            style={{
              width: `${Math.max(4, Math.min(1, walk / WALK_SCALE) * 100)}%`,
              height: 6,
              borderRadius: 3,
              backgroundColor: CHART.focus,
            }}
          />
        ) : null}
      </View>
      {walk == null ? (
        <Text style={{ width: 38, textAlign: "right", fontSize: 7.4, fontWeight: 700, color: C.faint, lineHeight: 1.2 }}>None</Text>
      ) : (
        <ModeTime mode="walk" minutes={walk} size={7.4} width={38} />
      )}
      <Text style={[tiny, { width: 14, textAlign: "right", lineHeight: 1.2 }]}>{places.length || ""}</Text>
    </View>
  );
}

/** A place's Google photo, or its category icon on a tint (as the app does). */
export function Thumb({ photo, icon, color }: { photo?: PdfImage; icon: LucideIcon; color: string }) {
  return (
    <View style={{ width: THUMB, height: THUMB, borderRadius: 3, overflow: "hidden", backgroundColor: tint(color, 0.12), alignItems: "center", justifyContent: "center" }}>
      {photo ? (
        // eslint-disable-next-line jsx-a11y/alt-text -- PDF image, no alt prop
        <Image src={photo} style={{ width: THUMB, height: THUMB, objectFit: "cover" }} />
      ) : (
        <Icon icon={icon} size={THUMB * 0.5} color={color} />
      )}
    </View>
  );
}

/**
 * Every place found in a category, nearest first: name, address, distance,
 * Google rating, walking and car times.
 */
function CategoryBlock({
  id,
  places,
  photos,
}: {
  id: AmenityCategoryId;
  places: NearbyPlace[];
  photos: PdfImages["places"];
}) {
  const cat = catOf(id);
  return (
    <View
      {...subAnchor("amenities", cat.label)}
      style={{ width: COL, borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }}
    >
      <View style={[s.row, { alignItems: "center", gap: 5, marginBottom: 1 }]}>
        <IconChip icon={AMENITY_ICONS[id]} color={cat.color} size={12} />
        <Text style={{ flex: 1, fontSize: 8.2, fontWeight: 600, color: C.ink, lineHeight: 1.25 }}>{cat.label}</Text>
        <Text style={[tiny, { lineHeight: 1.2 }]}>{`${places.length} nearby`}</Text>
      </View>
      {byDistance(places).map((p, i) => {
        const t = placeTimes(p);
        return (
          <View
            key={p.id}
            style={[s.row, { alignItems: "center", gap: 5, paddingVertical: 2, borderTopWidth: i ? 0.5 : 0, borderTopColor: C.line }]}
          >
            <Thumb photo={photos[p.id]} icon={AMENITY_ICONS[id]} color={cat.color} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 7.2, fontWeight: 600, color: C.ink, lineHeight: 1.2 }}>
                {p.name}
              </Text>
              <Text style={[tiny, { fontSize: 6.4, lineHeight: 1.2 }]}>
                {[p.address, km(p.distanceMeters)].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <View style={[s.row, { width: 42, height: 9, alignItems: "center", gap: 2, justifyContent: "flex-end" }]}>
              {p.rating != null ? (
                <>
                  <Icon icon={StarIcon} size={5.5} color="#f2a600" fill="#f2a600" />
                  <Text style={{ fontSize: 6.8, fontWeight: 600, color: C.ink, lineHeight: 1.2 }}>{p.rating.toFixed(1)}</Text>
                  {p.ratingCount ? <Text style={[tiny, { lineHeight: 1.2 }]}>{`(${p.ratingCount > 999 ? `${Math.round(p.ratingCount / 100) / 10}k` : p.ratingCount})`}</Text> : null}
                </>
              ) : null}
            </View>
            <ModeTime mode="walk" minutes={t.walk?.minutes} estimated={t.walk?.estimated} width={37} />
            <ModeTime mode="drive" minutes={t.drive?.minutes} estimated={t.drive?.estimated} width={33} size={6.8} muted />
          </View>
        );
      })}
    </View>
  );
}

export function AmenitiesPage({ d, images, n }: { d: PdfData; images: PdfImages; n: number }) {
  const a = d.amenities;
  if (!a) return null;
  const list = (id: AmenityCategoryId) => a.categories[id] ?? [];
  // Every looked-up category with places (on-demand ones only once opened).
  const found = AMENITY_CATEGORIES.filter((c) => list(c.id).length > 0);
  // Counted over the core, which every analysis has.
  const coreFound = CORE_AMENITY_CATEGORIES.filter((c) => list(c.id).length > 0);
  // A place in two categories counts once.
  const all = [...new Map(found.flatMap((c) => list(c.id)).map((p) => [p.id, p])).values()];
  const rated = all.filter((p) => p.rating != null);
  const avgRating = rated.length ? rated.reduce((sum, p) => sum + p.rating!, 0) / rated.length : null;
  const within10 = all.filter((p) => p.walkMinutes <= 10).length;
  const [left, right] = balance(GROUPS);
  // Blocks for the categories with places, two per row, in theme order.
  const withPlaces = GROUPS.flatMap((g) => g.ids).filter((id) => list(id).length > 0);
  const pairs = Array.from({ length: Math.ceil(withPlaces.length / 2) }, (_, i) => withPlaces.slice(i * 2, i * 2 + 2));
  const map = images.maps.overview;

  const column = (groups: typeof GROUPS) => (
    <View style={{ width: COL, gap: 5 }}>
      {groups.map((g) => (
        <View key={g.label}>
          <Text style={{ fontSize: 7.4, fontWeight: 700, color: C.ink, marginBottom: 1 }}>{g.label}</Text>
          {g.ids.map((id) => (
            <NearestRow key={id} id={id} places={list(id)} />
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <ReportPage section="Amenities" address={d.address} brand={d.brand}>
      <SectionHead
        record={d.recordPage}
        id="amenities"
        number={n}
        eyebrow="Amenities"
        title="What's nearby"
        lede="How close the nearest place is in every category, then every place found, with its address and times."
      />
      {/* Headline numbers beside the map (the map keeps its true shape, so
          Google's attribution stays in frame). */}
      <View wrap={false} style={[s.row, { gap: 10, alignItems: "stretch" }]}>
        <View style={{ width: 150, gap: 6 }}>
          {[
            { label: "Places found", value: String(all.length) },
            { label: "Categories with places", value: `${coreFound.length} of ${CORE_AMENITY_CATEGORIES.length}` },
            { label: "Within a 10-min walk", value: String(within10) },
            avgRating != null ? { label: "Average Google rating", value: `${avgRating.toFixed(1)} / 5` } : null,
          ]
            .filter((x): x is { label: string; value: string } => x != null)
            .map((x) => (
              <View key={x.label} style={{ flex: 1, backgroundColor: C.wash, borderRadius: 6, paddingHorizontal: 10, justifyContent: "center" }}>
                <Text style={tiny}>{x.label}</Text>
                <Text style={{ fontSize: 15, fontWeight: 700, color: C.ink, lineHeight: 1.15 }}>{x.value}</Text>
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
              {FEATURED_AMENITY_CATEGORIES.map((c) => (
                <View key={c.id} style={[s.row, { alignItems: "center", gap: 3 }]}>
                  <View style={{ width: 7, height: 7, backgroundColor: c.color }} />
                  <Text style={tiny}>{c.label}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      <View wrap={false}>
        <H2 nav={{ section: "amenities", record: d.recordSub }} icon={MapPinnedIcon} color={C.accent}>
          Nearest in each category
        </H2>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          {column(left)}
          {column(right)}
        </View>
        <View style={[s.row, { alignItems: "center", gap: 4, marginTop: 6 }]}>
          <Icon icon={MODE_ICONS.walk} size={7} color={C.muted} />
          <Text style={tiny}>
            Walking time to the nearest place (bars run to {WALK_SCALE} min). The small number is how many were found.
          </Text>
        </View>
      </View>

      {pairs.length > 0 ? (
        <>
          <View wrap={false}>
            <H2 nav={{ section: "amenities", record: d.recordSub }} icon={ListIcon} color={C.accent}>
              Every place, by category
            </H2>
            <View style={[s.row, { alignItems: "center", gap: 10, marginBottom: 6 }]}>
              <Text style={tiny}>Nearest first: address and distance, Google rating, then minutes (~ = estimated from distance)</Text>
              <View style={[s.row, { alignItems: "center", gap: 2 }]}>
                <Icon icon={MODE_ICONS.walk} size={7} color={C.muted} />
                <Text style={tiny}>walking</Text>
              </View>
              <View style={[s.row, { alignItems: "center", gap: 2 }]}>
                <Icon icon={MODE_ICONS.drive} size={7} color={C.muted} />
                <Text style={tiny}>by car (grey)</Text>
              </View>
            </View>
            <View style={[s.row, { justifyContent: "space-between" }]}>
              {pairs[0].map((id) => (
                <CategoryBlock key={id} id={id} places={list(id)} photos={images.places} />
              ))}
            </View>
          </View>
          {pairs.slice(1).map((pair) => (
            <View key={pair.join()} wrap={false} style={[s.row, { justifyContent: "space-between", marginTop: 6 }]}>
              {pair.map((id) => (
                <CategoryBlock key={id} id={id} places={list(id)} photos={images.places} />
              ))}
            </View>
          ))}
        </>
      ) : null}

      <Note>Places and ratings from Google Maps. Updated {date(a.fetchedAt)}.</Note>
    </ReportPage>
  );
}
