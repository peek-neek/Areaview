import { Document, renderToBuffer } from "@react-pdf/renderer";
import {
  BookOpenIcon,
  CalculatorIcon,
  BusIcon,
  ClipboardListIcon,
  FileTextIcon,
  GaugeIcon,
  GraduationCapIcon,
  MegaphoneIcon,
  ShieldIcon,
  SparklesIcon,
  StoreIcon,
  TrendingUpIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react";
import { cloneElement, type ReactElement } from "react";
import type { PdfSectionId } from "@/lib/pdf-sections";
import type { TravelMode } from "@/lib/travel";
import { streetViewImage } from "../street-view";
import { type PdfMapName, pdfMapLayout } from "./map-layout";
import {
  type PdfData,
  type PdfImage,
  type PdfImages,
  type PdfReport,
  pdfData,
} from "./data";
import {
  CampaignPage,
  DetailsPage,
  MarketingPage,
  PlaybookPage,
  UpsidePage,
} from "./sections-area";
import {
  ContentsPage,
  CoverPage,
  StoryPage,
  type TocEntry,
  type TocSub,
} from "./sections-location";
import { AmenitiesPage } from "./sections-amenities";
import { CommutePage } from "./sections-commute";
import { FinancePage } from "./sections-finance";
import { OverviewPage, ScoresPage } from "./sections-scores";
import { NeighbourhoodPage } from "./sections-neighbourhood";
import { SafetyPage } from "./sections-safety";
import { SchoolsPage } from "./sections-schools";
import type { PdfBrand } from "./primitives";
import { type PdfTheme, registerFonts, withPdfTheme } from "./theme";

async function toImage(res: Response | null): Promise<PdfImage | undefined> {
  if (!res?.ok) return undefined;
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return undefined;
  return {
    data: Buffer.from(await res.arrayBuffer()),
    format: type.includes("png") ? "png" : "jpg",
  };
}

/** Runs `fn` over `items`, at most `limit` at a time. */
async function pool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

/** Thumbnails are shown at ~20 pt: 240 px stays sharp in print. */
const PHOTO_PX = 240;
/** Places with a Google photo (each one is a billed request). */
const PDF_PHOTOS_PER_CATEGORY = 1;
const PDF_STATION_PHOTOS = 3;

function placePhoto(name: string) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return Promise.resolve(undefined);
  const url = new URL(`https://places.googleapis.com/v1/${name}/media`);
  url.searchParams.set("maxWidthPx", String(PHOTO_PX));
  url.searchParams.set("maxHeightPx", String(PHOTO_PX));
  url.searchParams.set("key", key);
  return fetch(url, { cache: "no-store" })
    .then(toImage)
    .catch(() => undefined);
}

/**
 * The cover and section maps (drawn pins on a plain base map), a photo for
 * the nearest amenity in each category and the nearest transit stops
 * (Google Places), and a Street View photo per school. Fetched in parallel
 * with a cap; anything missing falls back to an icon tile.
 */
async function loadImages(
  d: PdfData,
  include: (id: PdfSectionId) => boolean,
  theme: PdfTheme,
): Promise<PdfImages> {
  const { report } = d;
  const lat = report.property?.latitude;
  const lng = report.property?.longitude;
  const empty: PdfImages = { maps: {}, places: {}, schools: {} };
  if (lat == null || lng == null) return empty;

  // The cover's map (the home alone) and one per section; a left-out
  // section's map isn't fetched.
  const maps = (
    ["cover", "overview", "transit", "schools", "upside"] as const satisfies readonly PdfMapName[]
  ).filter(
    (m) =>
      m === "cover" ||
      include(m === "overview" ? "amenities" : m === "transit" ? "commute" : m),
  );
  // Google bills every place photo, so only the nearest place in each
  // amenity category and the nearest few transit stops get one; the rest
  // show their category icon.
  const nearest = <T extends { distanceMeters: number; photo?: unknown }>(
    list: T[],
    count: number,
  ) =>
    list
      .filter((p) => p.photo)
      .sort((x, y) => x.distanceMeters - y.distanceMeters)
      .slice(0, count);
  // Billed photos only for the sections in this PDF.
  const places = [
    ...(include("amenities")
      ? Object.values(d.amenities?.categories ?? {}).flatMap((list) =>
          nearest(list, PDF_PHOTOS_PER_CATEGORY),
        )
      : []),
    ...(include("commute")
      ? nearest(d.commute?.stations ?? [], PDF_STATION_PHOTOS)
      : []),
  ].filter((p, i, all) => all.findIndex((x) => x.id === p.id) === i);
  console.log("[pdf] place photos", { reportId: report.id, count: places.length });
  const schools = Array.from(
    new Map(
      (include("schools") ? (d.schools?.systems ?? []) : [])
        .flatMap((x) => [...x.elementary, ...x.secondary])
        .map((x) => [x.id, x]),
    ).values(),
  );

  const [mapImages, placeImages, schoolImages] = await Promise.all([
    Promise.all(
      maps.map(async (m) => {
        // Same shape as the PDF frame; the pins are drawn in the PDF.
        const layout = pdfMapLayout(report, m, theme === "dark");
        if (!layout) return undefined;
        const { url, ...rest } = layout;
        const image = await fetch(url, { cache: "no-store" })
          .then(toImage)
          .catch(() => undefined);
        return image ? { ...rest, image } : undefined;
      }),
    ),
    pool(places, 16, (p) => placePhoto(p.photo!.name)),
    pool(schools, 8, (x) =>
      streetViewImage({ lat: x.lat, lng: x.lng }, "front", "240x240")
        .then(toImage)
        .catch(() => undefined),
    ),
  ]);

  const byId = <T extends { id: string }>(
    list: T[],
    imgs: (PdfImage | undefined)[],
  ) =>
    Object.fromEntries(
      list.flatMap((x, i) => (imgs[i] ? [[x.id, imgs[i]]] : [])),
    ) as Record<string, PdfImage>;

  return {
    maps: Object.fromEntries(maps.map((m, i) => [m, mapImages[i]])),
    places: byId(places, placeImages),
    schools: byId(schools, schoolImages),
  };
}

type Section = TocEntry & {
  id: PdfSectionId;
  show: boolean;
  page: (n: number, imgs: PdfImages) => ReactElement;
};

function sectionsFor(
  d: PdfData,
  include: (id: PdfSectionId) => boolean,
): Section[] {
  const all: Section[] = [
    {
      id: "scores",
      title: "Scores explained",
      description:
        "The sell / rent / buy score and every section score, with what each measures",
      icon: TrophyIcon,
      show: true,
      page: (n) => <ScoresPage d={d} n={n} />,
    },
    {
      id: "overview",
      title: "Overview",
      description:
        "Every factor behind the sell / rent / buy score, closest essentials",
      icon: GaugeIcon,
      show: true,
      page: (n) => <OverviewPage d={d} n={n} />,
    },
    {
      id: "story",
      title: "Neighbourhood story",
      description: "The pitch, selling points and what buyers may ask about",
      icon: SparklesIcon,
      show: Boolean(d.insights),
      page: (n) => <StoryPage d={d} n={n} />,
    },
    {
      id: "amenities",
      title: "Amenities",
      description:
        "Every nearby place by category, with photos, ratings and times",
      icon: StoreIcon,
      show: Boolean(d.amenities),
      page: (n, imgs) => <AmenitiesPage d={d} images={imgs} n={n} />,
    },
    {
      id: "commute",
      title: "Commute & transit",
      description: "Stops nearby and trips to downtowns and airports",
      icon: BusIcon,
      show: Boolean(d.commute),
      page: (n, imgs) => <CommutePage d={d} images={imgs} n={n} />,
    },
    {
      id: "schools",
      title: "Schools",
      description:
        d.schools?.coverage === "canada"
          ? "Public and Catholic schools in each school system"
          : d.schools?.coverage === "nearby"
            ? "The nearest schools"
            : "All four school systems with EQAO results",
      icon: GraduationCapIcon,
      show: Boolean(d.schools),
      page: (n, imgs) => <SchoolsPage d={d} images={imgs} n={n} />,
    },
    {
      id: "safety",
      title: "Safety & environment",
      description: "Crime severity, flood regulation, noise and air quality",
      icon: ShieldIcon,
      show: Boolean(d.safety),
      page: (n) => <SafetyPage d={d} n={n} />,
    },
    {
      id: "neighbourhood",
      title: "Neighbourhood",
      description: "Census figures for the area and the city",
      icon: UsersIcon,
      show: Boolean(d.demographics),
      page: (n) => <NeighbourhoodPage d={d} n={n} />,
    },
    {
      id: "upside",
      title: "Future upside",
      description: "Development applications and public projects nearby",
      icon: TrendingUpIcon,
      show: Boolean(d.upside),
      page: (n, imgs) => <UpsidePage d={d} images={imgs} n={n} />,
    },
    {
      id: "finance",
      title: "Financial scenarios",
      description: "Every calculator worked out three ways, in easy tables",
      icon: CalculatorIcon,
      show: true,
      page: (n) => <FinancePage d={d} n={n} />,
    },
    {
      id: "marketing",
      title: "Marketing kit",
      description: "MLS descriptions, social posts and an email",
      icon: MegaphoneIcon,
      show: Boolean(d.marketing),
      page: (n) => <MarketingPage d={d} n={n} />,
    },
    {
      id: "campaign",
      title: "Listing campaign",
      description:
        "Headlines, stage posts, Reel script, carousel, ads and emails",
      icon: BookOpenIcon,
      show: Boolean(d.campaign),
      page: (n) => <CampaignPage d={d} n={n} />,
    },
    {
      id: "playbook",
      title: "Showing playbook",
      description:
        "Personas, proven answers, talking points and the open house plan",
      icon: ClipboardListIcon,
      show: Boolean(d.marketing?.playbook || d.showing),
      page: (n) => <PlaybookPage d={d} n={n} />,
    },
    {
      id: "details",
      title: "Property details",
      description: "The property record and where every number comes from",
      icon: FileTextIcon,
      show: true,
      page: (n) => <DetailsPage d={d} n={n} />,
    },
  ];
  return all.filter((x) => x.show && include(x.id));
}

/**
 * The downloadable report. Order follows what agents and buyers weigh first:
 * the headline and scores, the selling story, then convenience (amenities,
 * commute, schools), safety and the area, and finally the marketing toolkit.
 * Every section starts on a new page; the contents page links to each.
 * `sections` limits it to the agent's choice (null: everything available).
 */
export async function renderReportPdf(
  report: PdfReport,
  copyMode: TravelMode,
  sections: ReadonlySet<PdfSectionId> | null = null,
  brand: PdfBrand = { kind: "areaview" },
  /** Dark pages (the agent downloaded it in dark mode); maps too. */
  theme: PdfTheme = "light",
) {
  registerFonts();
  const include = (id: PdfSectionId) => !sections || sections.has(id);
  // Every page's footer reads the brand from the data (no React context:
  // route handlers run where createContext isn't available).
  const d = { ...pdfData(report, copyMode), brand };
  // Fetching (photos, maps) runs freely; only the layout passes below hold
  // the theme (see withPdfTheme).
  const images = await loadImages(d, include, theme);
  return withPdfTheme(theme, () => layOut(d, include, images));
}

/** The PDF's layout passes, in the current theme (see renderReportPdf). */
async function layOut(
  d: PdfData,
  include: (id: PdfSectionId) => boolean,
  images: PdfImages,
) {
  const document = (
    dd: PdfData,
    pages: Record<string, number>,
    subs: Record<string, TocSub[]>,
    imgs: PdfImages,
  ) => {
    const chosen = sectionsFor(dd, include);
    // The first section shares the opening with the cover (usually the
    // scores); the rest follow the contents page. With none, cover only.
    const [first, ...rest] = chosen;
    return (
      <Document
        title={`Property report: ${dd.address}`}
        subject="Property and neighbourhood analysis"
        language="en-CA"
        // Open with the bookmarks sidebar showing: every section and
        // subsection, one click away.
        pageMode="useOutlines"
      >
        {/* Page 1 photos and details, page 2 the scores, then contents. */}
        <CoverPage d={dd} images={imgs} />
        {first?.page(1, imgs)}
        {rest.length > 0 && (
          <ContentsPage d={dd} entries={chosen} pages={pages} subs={subs} />
        )}
        {rest.map((x, i) => cloneElement(x.page(i + 2, imgs), { key: x.id }))}
      </Document>
    );
  };

  // The contents page prints page numbers, so it needs a layout first.
  // Pass 1 (no card photos: their boxes are a fixed size, so the layout is
  // the same) records where each section and subsection starts. Pass 2 is
  // the real PDF with those numbers; it records again, because listing the
  // subsections can make the contents page longer and push every section
  // back. Only then does a third pass reprint the corrected numbers.
  const record = () => {
    const pages: Record<string, number> = {};
    const recordPage = (id: string, page: number) => {
      pages[id] ??= page;
    };
    // While splitting a long section across pages, the renderer calls each
    // heading's page callback for every page it tries, then once more on the
    // page it lands on (so a landing shows as the same page twice in a row).
    // A title used twice in a section (e.g. "English public" for elementary
    // and secondary) shares one id: the contents links to its first landing.
    const calls = new Map<string, { section: string; title: string; pages: number[] }>();
    const recordSub = (section: string, id: string, title: string, page: number) => {
      const entry = calls.get(id) ?? { section, title, pages: [] };
      entry.pages.push(page);
      calls.set(id, entry);
    };
    const subs = () => {
      const out: Record<string, TocSub[]> = {};
      for (const [id, { section, title, pages: seen }] of calls) {
        const landed = seen.filter((p, i) => seen[i + 1] === p);
        const page = landed.length > 0 ? Math.min(...landed) : Math.max(...seen);
        (out[section] ??= []).push({ id, title, page });
      }
      for (const list of Object.values(out)) list.sort((x, y) => x.page - y.page);
      return out;
    };
    return { pages, subs, recordPage, recordSub };
  };
  const noPhotos = { ...images, places: {}, schools: {} };

  const first = record();
  await renderToBuffer(
    document({ ...d, recordPage: first.recordPage, recordSub: first.recordSub }, {}, {}, noPhotos),
  );
  const second = record();
  const pdf = await renderToBuffer(
    document(
      { ...d, recordPage: second.recordPage, recordSub: second.recordSub },
      first.pages,
      first.subs(),
      images,
    ),
  );
  const same = (a: Record<string, number>, b: Record<string, number>) =>
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => a[k] === b[k]);
  const subPages = (x: Record<string, TocSub[]>) =>
    Object.fromEntries(Object.values(x).flat().map((y) => [y.id, y.page]));
  if (same(first.pages, second.pages) && same(subPages(first.subs()), subPages(second.subs()))) {
    return pdf;
  }
  return renderToBuffer(document(d, second.pages, second.subs(), images));
}

/** "123-main-st-w-property-report.pdf" */
export function pdfFileName(street: string) {
  const slug = street
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${slug || "property"}-report.pdf`;
}
