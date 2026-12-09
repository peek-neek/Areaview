"use client";

import {
  BusIcon,
  GraduationCapIcon,
  LayersIcon,
  LoaderCircleIcon,
  type LucideIcon,
  MapIcon,
  StoreIcon,
} from "lucide-react";
import { useState } from "react";
import { useTravelMode } from "@/components/globals/travel-mode";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AMENITY_CATEGORIES,
  type AmenitiesData,
  type CommuteData,
  type SchoolsData,
  TRANSIT_KINDS,
} from "@/lib/report-sections";
import { AMENITY_ICONS } from "./amenity-icons";
import { DashCard } from "./dash-card";
import { InteractiveMap, type MapPin } from "./interactive-map";
import { formatDistance, googleMapsUrl } from "./report-format";
import type { ReportData } from "./report-format";
import { allSchools } from "./report-insights";
import { TRANSIT_ICONS } from "./transit-icons";
import { useGooglePhotos } from "./report-access";

type Layer = "all" | "amenities" | "schools" | "transit";

const LAYERS: { id: Layer; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All", icon: LayersIcon },
  { id: "amenities", label: "Amenities", icon: StoreIcon },
  { id: "schools", label: "Schools", icon: GraduationCapIcon },
  { id: "transit", label: "Transit", icon: BusIcon },
];

/** Nearest few of each kind: enough to read the area, not a wall of pins. */
const PER_CATEGORY = 2;
const MAX_SCHOOLS = 6;
const MAX_STOPS = 6;
const SCHOOL_COLOR = "#7c3aed";

/**
 * The Overview's map: the home with the nearest amenities, schools and
 * transit stops around it, on OpenFreeMap tiles. A pin's card shows the
 * place's photo when it opens. A layer switch narrows it to one kind.
 */
export function NeighbourhoodMap({
  report,
  amenities,
  commute,
  schools,
  busy,
  onOpen,
}: {
  report: ReportData;
  amenities: AmenitiesData | null;
  commute: CommuteData | null;
  schools: SchoolsData | null;
  /** Nearby places are still loading. */
  busy: boolean;
  /** Opens the Amenities tab (absent when it isn't part of this view). */
  onOpen?: () => void;
}) {
  const travel = useTravelMode();
  const [layer, setLayer] = useState<Layer>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const lat = report.property?.latitude;
  const lng = report.property?.longitude;

  const facts = (p: Parameters<typeof travel.minutes>[0] & { distanceMeters: number }) => [
    ...(travel.showsTime(p)
      ? [{ icon: travel.icon, label: `${travel.minutes(p)} ${travel.verb}` }]
      : []),
    { label: formatDistance(p.distanceMeters) },
  ];

  // Loaded only when a pin's card opens (one Google photo request each).
  const photos = useGooglePhotos();
  const photoUrl = (p: { id: string; photo?: unknown }) =>
    photos && p.photo
      ? `/api/reports/${report.id}/place-photo/${encodeURIComponent(p.id)}`
      : null;

  const amenityPins: MapPin[] = AMENITY_CATEGORIES.flatMap((cat) =>
    [...(amenities?.categories[cat.id] ?? [])]
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, PER_CATEGORY)
      .map((p) => ({
        id: `a:${p.id}`,
        lat: p.lat,
        lng: p.lng,
        badge: "",
        color: cat.color,
        icon: AMENITY_ICONS[cat.id],
        title: p.name,
        eyebrow: cat.label,
        facts: facts(p),
        rating: p.rating != null ? { value: p.rating, count: p.ratingCount } : null,
        address: p.address,
        photo: photoUrl(p),
        href: googleMapsUrl({ name: p.name, address: p.address, placeId: p.id, lat: p.lat, lng: p.lng }),
      })),
  );

  const schoolPins: MapPin[] = allSchools(schools)
    .slice(0, MAX_SCHOOLS)
    .map((s) => ({
      id: `s:${s.id}`,
      lat: s.lat,
      lng: s.lng,
      badge: "",
      color: s.color ?? SCHOOL_COLOR,
      icon: GraduationCapIcon,
      title: s.name,
      eyebrow: `${s.systemLabel} · ${s.level}`,
      facts: facts(s),
      address: s.address,
      photo: null,
      href: googleMapsUrl({ name: s.name, address: s.address, lat: s.lat, lng: s.lng }),
    }));

  const transitPins: MapPin[] = [...(commute?.stations ?? [])]
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, MAX_STOPS)
    .map((s) => ({
      id: `t:${s.id}`,
      lat: s.lat,
      lng: s.lng,
      badge: "",
      color: TRANSIT_KINDS[s.kind].color,
      icon: TRANSIT_ICONS[s.kind],
      title: s.name,
      eyebrow: TRANSIT_KINDS[s.kind].label,
      facts: facts(s),
      address: s.address,
      photo: photoUrl(s),
      href: googleMapsUrl({ name: s.name, address: s.address, placeId: s.id, lat: s.lat, lng: s.lng }),
    }));

  const byLayer: Record<Exclude<Layer, "all">, MapPin[]> = {
    amenities: amenityPins,
    schools: schoolPins,
    transit: transitPins,
  };
  // Only kinds with places (a shared link may leave some tabs out).
  const layers = LAYERS.filter((l) => l.id === "all" || byLayer[l.id].length > 0);
  const pins =
    layer === "all" ? [...amenityPins, ...schoolPins, ...transitPins] : byLayer[layer];

  return (
    <DashCard
      title="Neighbourhood map"
      icon={MapIcon}
      onOpen={onOpen}
      className="lg:col-span-12"
      bodyClassName="p-0"
      action={
        <ToggleGroup
          aria-label="Show on the map"
          value={[layer]}
          onValueChange={(value) => {
            const next = value[0] as Layer | undefined;
            if (next) {
              setLayer(next);
              setSelectedId(null);
            }
          }}
          variant="outline"
          size="sm"
          spacing={0}
        >
          {layers.map((l) => (
            <ToggleGroupItem
              key={l.id}
              value={l.id}
              aria-label={l.label}
              title={l.label}
              className="px-2.5 data-pressed:bg-foreground data-pressed:text-background"
            >
              <l.icon aria-hidden />
              {/* Phones: the icon alone. */}
              <span className="hidden sm:inline">{l.label}</span>
              {l.id !== "all" && (
                <span className="hidden text-xs tabular-nums opacity-60 sm:inline">
                  {byLayer[l.id].length}
                </span>
              )}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
    >
      {lat == null || lng == null ? (
        <p className="p-4 text-sm text-foreground/60">
          The map appears once the address is located.
        </p>
      ) : (
        <>
          <InteractiveMap
            home={{ lat, lng }}
            pins={pins}
            selectedId={selectedId}
            onSelect={setSelectedId}
            className="h-[22rem] sm:h-[26rem] lg:h-[30rem]"
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t px-4 py-2.5 text-xs text-foreground/60">
            <span>
              {busy && pins.length === 0 ? (
                <span className="flex items-center gap-1.5">
                  <LoaderCircleIcon aria-hidden className="size-3.5 animate-spin" />
                  Finding nearby places…
                </span>
              ) : (
                "The nearest places of each kind. Click a pin for details."
              )}
            </span>
            <span className="text-foreground/50">
              ctrl/⌘ + scroll to zoom · © OpenFreeMap, OpenStreetMap
            </span>
          </div>
        </>
      )}
    </DashCard>
  );
}
