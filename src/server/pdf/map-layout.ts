// The PDF's maps: a plain Google base map (no markers) with our own pins
// drawn on top in the PDF, styled like the web page's map (a square in the
// category colour with its white icon, a small label badge, and a house
// for the home). Pins are placed with the same Web Mercator projection
// Google uses, from the centre and zoom we ask for.
import {
  GraduationCapIcon,
  HardHatIcon,
  type LucideIcon,
} from "lucide-react";
import { AMENITY_ICONS } from "@/components/globals/report/amenity-icons";
import { TRANSIT_ICONS } from "@/components/globals/report/transit-icons";
import { PROJECT_ICONS } from "@/components/globals/report/upside-icons";
import {
  amenitiesSchema,
  APPLICATION_STAGES,
  commuteSchema,
  FEATURED_AMENITY_CATEGORIES,
  PROJECT_CATEGORIES,
  type ProjectCategory,
  SCHOOL_SYSTEMS,
  SECTION_KEYS,
  schoolMapLabels,
  schoolsSchema,
  TRANSIT_KINDS,
  upsideMapLabels,
  upsideSchema,
} from "@/lib/report-sections";
import { baseMapUrl } from "../static-maps";

export type PdfMapName = "cover" | "overview" | "transit" | "schools" | "upside";

export type PdfMapPin = {
  /** Position as a fraction of the frame (0–1), left and top. */
  x: number;
  y: number;
  color: string;
  icon: LucideIcon;
  label?: string;
};

export type PdfMapLayout = {
  url: URL;
  /** The home, as a fraction of the frame. */
  home: { x: number; y: number };
  pins: PdfMapPin[];
};

type ReportForMap = {
  property: { latitude: number | null; longitude: number | null } | null;
  sections: { key: string; data: unknown }[];
};

type Place = { lat: number; lng: number; color: string; icon: LucideIcon; label?: string };

/** The PDF frames' sizes in Google's logical pixels (2× scale on top). */
export const PDF_MAP_SIZE: Record<PdfMapName, { width: number; height: number }> = {
  // 524 × 400 pt on the cover; 524 × 200 pt in a section.
  cover: { width: 640, height: 488 },
  overview: { width: 640, height: 244 },
  transit: { width: 640, height: 244 },
  schools: { width: 640, height: 244 },
  upside: { width: 640, height: 244 },
};

/** Room around the outermost pins (logical px): a pin and its badge fit. */
const PAD = 24;
const COVER_ZOOM = 16;
/** The Amenities map: places within this distance (the nearest three each). */
const OVERVIEW_RADIUS_M = 1500;
const MIN_ZOOM = 10;
const MAX_ZOOM = 17;

// Web Mercator, as a fraction of the world (0–1).
const mx = (lng: number) => (lng + 180) / 360;
const my = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};
const unmy = (y: number) =>
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

function places(report: ReportForMap, map: PdfMapName): Place[] | null {
  const section = (key: string) =>
    report.sections.find((s) => s.key === key)?.data;

  if (map === "cover") return [];

  if (map === "overview") {
    const amenities = amenitiesSchema.safeParse(section(SECTION_KEYS.amenities));
    if (!amenities.success) return null;
    // Everyday categories, the nearest three of each: readable, not a wall.
    return FEATURED_AMENITY_CATEGORIES.flatMap((cat) =>
      [...(amenities.data.categories[cat.id] ?? [])]
        // Close by only: one far place would zoom the whole map out.
        .filter((p) => p.distanceMeters <= OVERVIEW_RADIUS_M)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 3)
        .map((p) => ({ lat: p.lat, lng: p.lng, color: cat.color, icon: AMENITY_ICONS[cat.id] })),
    );
  }

  if (map === "transit") {
    const commute = commuteSchema.safeParse(section(SECTION_KEYS.commute));
    if (!commute.success) return null;
    // Numbered in list order: the PDF's stop list uses the same numbers.
    return commute.data.stations.map((s, i) => ({
      lat: s.lat,
      lng: s.lng,
      color: TRANSIT_KINDS[s.kind].color,
      icon: TRANSIT_ICONS[s.kind],
      label: String(i + 1),
    }));
  }

  if (map === "schools") {
    const schools = schoolsSchema.safeParse(section(SECTION_KEYS.schools));
    if (!schools.success) return null;
    const labels = schoolMapLabels(schools.data);
    const seen = new Set<string>();
    return schools.data.systems.flatMap((system) => {
      const color = SCHOOL_SYSTEMS.find((s) => s.id === system.id)!.color;
      return [...system.elementary, ...system.secondary].flatMap((school) => {
        const label = labels.get(school.id);
        if (!label || seen.has(school.id)) return [];
        seen.add(school.id);
        return [{ lat: school.lat, lng: school.lng, color, icon: GraduationCapIcon, label }];
      });
    });
  }

  const upside = upsideSchema.safeParse(section(SECTION_KEYS.upside));
  if (!upside.success) return null;
  const labels = upsideMapLabels(upside.data);
  return [
    ...(upside.data.development?.applications ?? []).flatMap((a) => {
      const label = labels.get(a.id);
      return label
        ? [{ lat: a.lat, lng: a.lng, color: APPLICATION_STAGES[a.stage].color, icon: HardHatIcon, label }]
        : [];
    }),
    ...upside.data.projects.flatMap((p) => {
      const label = labels.get(p.id);
      return label
        ? [
            {
              lat: p.lat,
              lng: p.lng,
              color: PROJECT_CATEGORIES[p.category as ProjectCategory]?.color ?? "#525252",
              icon: PROJECT_ICONS[p.category] ?? HardHatIcon,
              label,
            },
          ]
        : [];
    }),
  ];
}

/**
 * One PDF map: the base map's URL (centred and zoomed so the home and every
 * pin fit with room to spare) and where to draw each pin. Null when there's
 * nothing to show or Maps isn't configured.
 */
export function pdfMapLayout(
  report: ReportForMap,
  map: PdfMapName,
  /** A dark PDF gets a dark base map. */
  dark = false,
): PdfMapLayout | null {
  const lat = report.property?.latitude;
  const lng = report.property?.longitude;
  if (lat == null || lng == null) return null;
  const list = places(report, map);
  if (!list || (map !== "cover" && list.length === 0)) return null;

  const { width, height } = PDF_MAP_SIZE[map];
  const xs = [mx(lng), ...list.map((p) => mx(p.lng))];
  const ys = [my(lat), ...list.map((p) => my(p.lat))];
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];

  // The largest whole zoom at which everything fits inside the padding.
  const fit = (span: number, px: number) =>
    span > 0 ? Math.log2((px - 2 * PAD) / (span * 256)) : Infinity;
  const zoom =
    list.length === 0
      ? COVER_ZOOM
      : Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, Math.floor(Math.min(fit(x1 - x0, width), fit(y1 - y0, height)))),
        );
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const world = 256 * 2 ** zoom;
  const at = (x: number, y: number) => ({
    x: ((x - cx) * world + width / 2) / width,
    y: ((y - cy) * world + height / 2) / height,
  });

  const url = baseMapUrl({ center: { lat: unmy(cy), lng: ((cx * 360) - 180) }, zoom, width, height, dark });
  if (!url) return null;
  return {
    url,
    home: at(mx(lng), my(lat)),
    pins: list.map((p) => ({ ...at(mx(p.lng), my(p.lat)), color: p.color, icon: p.icon, label: p.label })),
  };
}
