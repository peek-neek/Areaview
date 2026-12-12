"use client";

import { FadeImg } from "./fade-img";
import {
  ChevronRightIcon,
  ExternalLinkIcon,
  PlusIcon,
  RotateCwIcon,
  LayoutGridIcon,
  MapPinIcon,
  RouteIcon,
  StarIcon,
} from "lucide-react";
import { cn } from "cn";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AMENITY_CATEGORIES,
  type AmenitiesData,
  type AmenityCategoryId,
  isAmenityLoaded,
  type NearbyPlace,
} from "@/lib/report-sections";
import { AMENITY_ICONS } from "./amenity-icons";
import { ModeSwap, useTravelMode } from "@/components/globals/travel-mode";
import { TRAVEL_MODES } from "@/lib/travel";
import { InteractiveMap, type MapPin } from "./interactive-map";
import { formatDistance, googleMapsUrl } from "./report-format";
import { SharedFromNotice } from "./shared-from-notice";
import { WIDGET, WIDGET_SELECTED } from "./widget-styles";
import { AmenitiesOverview } from "./amenity-visuals";
import { IconTile } from "./dash-card";
import { tint } from "./section-theme";
import { useGooglePhotos, useReportAccess } from "./report-access";
import { useLoadAmenityCategory } from "./report-hooks";
import { Skeleton } from "@/components/ui/skeleton";

export type AmenityFilter = AmenityCategoryId | "all";

/** Filter chip style, shared with the commute tab. */
export const chipClass =
  "h-auto gap-2 border bg-card px-3 py-2 data-pressed:border-foreground data-pressed:bg-card";

/** Clickable address: opens the place in Google Maps. */
export function MapsLink({
  name,
  address,
  placeId,
  lat,
  lng,
}: {
  name: string;
  address: string | null;
  placeId?: string;
  lat: number;
  lng: number;
}) {
  return (
    <a
      href={googleMapsUrl({ name, address, placeId, lat, lng })}
      target="_blank"
      rel="noreferrer"
      className="group/link inline-flex max-w-full items-center gap-1 text-xs text-foreground/65 hover:text-primary"
      title="Open in Google Maps"
    >
      <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate underline-offset-2 group-hover/link:underline">
        {address ?? "Open in Google Maps"}
      </span>
      <ExternalLinkIcon
        aria-hidden
        className="size-3 shrink-0 opacity-0 transition-opacity group-hover/link:opacity-100"
      />
    </a>
  );
}

/** Photo (or icon) with the map marker number in the corner. */
export function Thumb({
  src,
  label,
  color,
  icon: Icon,
  priority = false,
}: {
  src: string | null;
  label?: string;
  color: string;
  icon: typeof MapPinIcon;
  /** One of the first photos on screen: load now, ahead of the rest. */
  priority?: boolean;
}) {
  const photos = useGooglePhotos();
  if (!photos) src = null;
  return (
    <span className="relative block aspect-[4/3] w-28 shrink-0 overflow-hidden bg-muted sm:w-32">
      <span className="absolute inset-0 grid place-items-center">
        <Icon aria-hidden className="size-6" style={{ color }} />
      </span>
      {src && (
        <FadeImg
          src={src}
          alt=""
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="absolute inset-0 size-full object-cover"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
      {label && (
        <span
          className="absolute top-0 left-0 grid size-6 place-items-center text-xs font-semibold text-white"
          style={{ backgroundColor: color }}
        >
          {label}
        </span>
      )}
    </span>
  );
}

function PlaceCard({
  reportId,
  place,
  index,
  categoryId,
  selected,
  onSelect,
  priority = false,
}: {
  reportId: string;
  place: NearbyPlace;
  index: number;
  categoryId: AmenityCategoryId;
  selected: boolean;
  onSelect: () => void;
  /** One of the first cards on screen: its photo loads first. */
  priority?: boolean;
}) {
  const category = AMENITY_CATEGORIES.find((c) => c.id === categoryId)!;
  const travel = useTravelMode();
  const photos = useGooglePhotos();
  return (
    <motion.li
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, delay: Math.min(index, 8) * 0.04 }}
      onClick={onSelect}
      className={cn(
        WIDGET,
        "flex cursor-pointer gap-3 p-2.5 transition-shadow",
        selected && WIDGET_SELECTED,
      )}
    >
      <Thumb
        src={
          place.photo
            ? `/api/reports/${reportId}/place-photo/${encodeURIComponent(place.id)}`
            : null
        }
        priority={priority}
        label={String(index + 1)}
        color={category.color}
        icon={AMENITY_ICONS[categoryId]}
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 py-0.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold" title={place.name}>
            {place.name}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-foreground/65">
            <span className="flex items-center gap-1 tabular-nums">
              <ModeSwap delay={Math.min(index, 8) * 0.03}>
                <travel.icon aria-hidden className="size-3.5" />
                {travel.minutes(place)}
              </ModeSwap>
              · {formatDistance(place.distanceMeters)}
            </span>
            {place.rating != null && (
              <span className="flex items-center gap-1 tabular-nums">
                <StarIcon
                  aria-hidden
                  className="size-3.5 fill-amber-400 text-amber-400"
                />
                {place.rating.toFixed(1)}
                {place.ratingCount ? (
                  <span className="text-foreground/45">
                    ({place.ratingCount.toLocaleString("en-CA")})
                  </span>
                ) : null}
              </span>
            )}
          </p>
        </div>
        <span onClick={(e) => e.stopPropagation()}>
          <MapsLink
            name={place.name}
            address={place.address}
            placeId={place.id}
            lat={place.lat}
            lng={place.lng}
          />
        </span>
        {photos && place.photo?.author && (
          <p className="truncate text-[10px] text-foreground/45">
            Photo: {place.photo.author}
          </p>
        )}
      </div>
    </motion.li>
  );
}

/** Pins shown for "All": the nearest few of every category. */
const ALL_PER_CATEGORY = 3;

export function AmenitiesTab({
  reportId,
  amenities,
  home,
  filter,
  onFilterChange,
}: {
  reportId: string;
  amenities: AmenitiesData;
  home: { lat: number; lng: number };
  filter: AmenityFilter;
  onFilterChange: (filter: AmenityFilter) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const travel = useTravelMode();
  const photos = useGooglePhotos();
  const { readOnly } = useReportAccess();
  const load = useLoadAmenityCategory(reportId);
  const places = (id: AmenityCategoryId) => amenities.categories[id] ?? [];
  const loaded = (id: AmenityCategoryId) => isAmenityLoaded(amenities, id);
  // Share-link viewers see what's been looked up; the owner sees every
  // category, and opening one that isn't loaded looks it up.
  const chips = AMENITY_CATEGORIES.filter((c) => !readOnly || loaded(c.id));
  const fromOsm = Object.values(amenities.categories).some((list) =>
    list.some((p) => p.source === "osm"),
  );
  const selected =
    filter === "all" ? null : AMENITY_CATEGORIES.find((c) => c.id === filter)!;
  const estimated = Object.values(amenities.categories).some((list) =>
    list.some((p) => travel.time(p).estimated),
  );

  const pins = useMemo<MapPin[]>(() => {
    const list: MapPin[] = AMENITY_CATEGORIES.filter(
      (c) => filter === "all" || c.id === filter,
    ).flatMap((c) =>
      (amenities.categories[c.id] ?? [])
        .slice(0, filter === "all" ? ALL_PER_CATEGORY : undefined)
        .map((place, i) => ({
          id: place.id,
          lat: place.lat,
          lng: place.lng,
          badge: String(i + 1),
          color: c.color,
          icon: AMENITY_ICONS[c.id],
          title: place.name,
          eyebrow: c.label,
          facts: [
            {
              icon: travel.icon,
              label: `${travel.minutes(place)} ${travel.verb}`,
            },
            { icon: RouteIcon, label: formatDistance(place.distanceMeters) },
          ],
          rating:
            place.rating != null
              ? { value: place.rating, count: place.ratingCount }
              : null,
          address: place.address,
          photo: photos && place.photo
            ? `/api/reports/${reportId}/place-photo/${encodeURIComponent(place.id)}`
            : null,
          href: googleMapsUrl({
            name: place.name,
            address: place.address,
            placeId: place.id,
            lat: place.lat,
            lng: place.lng,
          }),
        })),
    );
    // A place can be in two categories (e.g. a café that's also a
    // restaurant); show one pin per place, under its first category.
    const seen = new Set<string>();
    return list.filter((pin) => !seen.has(pin.id) && seen.add(pin.id));
  }, [amenities, filter, reportId, travel, photos]);

  const lookUp = (id: AmenityCategoryId) =>
    load.mutate({ id: reportId, category: id });
  const choose = (next: AmenityFilter) => {
    setSelectedId(null);
    onFilterChange(next);
    if (next !== "all" && !loaded(next) && !readOnly && !load.isPending) lookUp(next);
  };
  /** A card was clicked: highlight its pin (scrolling to the map on phones). */
  const selectPlace = (id: string) => {
    setSelectedId(id);
    mapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="space-y-4">
      {/* Every category, with its nearest walking time. */}
      <SharedFromNotice sharedFrom={amenities.sharedFrom} what="Places" />
      <ToggleGroup
        aria-label="Amenity category"
        value={[filter]}
        onValueChange={(value) => {
          const next = value[0] as AmenityFilter | undefined;
          if (next) choose(next);
        }}
        spacing={1}
        className="flex w-full flex-wrap justify-start"
      >
        <ToggleGroupItem value="all" className={cn(chipClass, "py-1.5 pl-1.5")}>
          <span aria-hidden className="grid size-6 place-items-center bg-foreground text-background [&_svg]:size-3.5">
            <LayoutGridIcon />
          </span>
          All
        </ToggleGroupItem>
        {chips.map((c, i) => {
          const Icon = AMENITY_ICONS[c.id];
          const nearest = places(c.id)[0];
          return (
            <ToggleGroupItem
              key={c.id}
              value={c.id}
              className={cn(chipClass, "py-1.5 pl-1.5 data-pressed:shadow-[0_4px_12px_-8px_rgb(0_0_0/0.4)]")}
              style={
                filter === c.id
                  ? { borderColor: c.color, backgroundColor: tint(c.color, 6) }
                  : undefined
              }
            >
              <span
                aria-hidden
                className="grid size-6 place-items-center [&_svg]:size-3.5"
                style={{ backgroundColor: tint(c.color, 14), color: c.color }}
              >
                <Icon />
              </span>
              <span>{c.label}</span>
              <span className="text-xs text-foreground/50 tabular-nums">
                {loaded(c.id) ? (
                  <ModeSwap delay={Math.min(i, 20) * 0.012}>
                    {nearest ? travel.minutes(nearest) : "—"}
                  </ModeSwap>
                ) : (
                  <>
                    <PlusIcon aria-hidden className="size-3" />
                    <span className="sr-only">(look up)</span>
                  </>
                )}
              </span>
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>

      {filter === "all" && <AmenitiesOverview amenities={amenities} onPick={choose} />}

      {/* Map on the left (kept in view while the list scrolls), list on the
          right, like Commute and Schools; stacked on phones. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <div ref={mapRef} className={cn(WIDGET, "scroll-mt-32 overflow-hidden")}>
              <InteractiveMap
                home={home}
                pins={pins}
                selectedId={selectedId}
                onSelect={setSelectedId}
                className="h-[24rem] lg:h-[30rem]"
              />
              <p className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs text-foreground/55">
                <span>
                  {selected
                    ? `${pins.length} ${selected.label.toLowerCase()} nearby, numbered nearest first.`
                    : `The ${ALL_PER_CATEGORY} nearest of each category.`}
                </span>
                <span>ctrl/⌘ + scroll to zoom</span>
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          {selected && !loaded(selected.id) ? (
            <CategoryLookup
              label={selected.label}
              readOnly={readOnly}
              pending={load.isPending && load.variables?.category === selected.id}
              failed={load.isError && load.variables?.category === selected.id}
              onLookUp={() => lookUp(selected.id)}
            />
          ) : selected ? (
            places(selected.id).length === 0 ? (
              <p className={cn(WIDGET, "p-6 text-sm text-foreground/60")}>
                No {selected.label.toLowerCase()} within{" "}
                {formatDistance(selected.radius)}.
              </p>
            ) : (
              <ol key={selected.id} className="space-y-2">
                {places(selected.id).map((place, i) => (
                  <PlaceCard
                    key={place.id}
                    reportId={reportId}
                    place={place}
                    index={i}
                    categoryId={selected.id}
                    selected={selectedId === place.id}
                    onSelect={() => selectPlace(place.id)}
                    priority={i < 4}
                  />
                ))}
              </ol>
            )
          ) : (
            // "All": the same nearest few per category as the map's pins,
            // grouped, each with a way into the full category.
            <div className="space-y-5">
              {AMENITY_CATEGORIES.filter((c) => places(c.id).length > 0).map((c, group) => {
                const Icon = AMENITY_ICONS[c.id];
                const list = places(c.id);
                return (
                  <section key={c.id} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <IconTile icon={Icon} accent={c.color} size="sm" />
                      <h3 className="text-sm font-semibold">{c.label}</h3>
                      {list.length > ALL_PER_CATEGORY && (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => choose(c.id)}
                          className="ml-auto text-foreground/65"
                        >
                          See all {list.length}
                          <ChevronRightIcon data-icon="inline-end" />
                        </Button>
                      )}
                    </div>
                    <ol className="space-y-2">
                      {list.slice(0, ALL_PER_CATEGORY).map((place, i) => (
                        <PlaceCard
                          key={place.id}
                          reportId={reportId}
                          place={place}
                          index={i}
                          categoryId={c.id}
                          selected={selectedId === place.id}
                          onSelect={() => selectPlace(place.id)}
                          priority={group === 0}
                        />
                      ))}
                    </ol>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <p className={cn("text-xs text-foreground/50", !estimated && "hidden")}>
        ~ {TRAVEL_MODES[travel.mode].label} times are estimated from distance.
      </p>
      {fromOsm && (
        <p className="text-xs text-foreground/50">
          Parks, playgrounds, libraries and other public places: ©{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            OpenStreetMap contributors
          </a>
          .
        </p>
      )}
    </div>
  );
}

/**
 * An on-demand category that hasn't been looked up: loading (started when
 * the chip was picked), or a way to try again.
 */
function CategoryLookup({
  label,
  readOnly,
  pending,
  failed,
  onLookUp,
}: {
  label: string;
  readOnly: boolean;
  pending: boolean;
  failed: boolean;
  onLookUp: () => void;
}) {
  if (readOnly) {
    return (
      <p className={cn(WIDGET, "p-6 text-sm text-foreground/60")}>
        {label} weren&apos;t looked up for this analysis.
      </p>
    );
  }
  if (pending) {
    return (
      <div className="space-y-2" aria-live="polite">
        <p className="text-sm text-foreground/60">Looking up {label.toLowerCase()} nearby…</p>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }
  return (
    <div className={cn(WIDGET, "flex flex-wrap items-center justify-between gap-3 p-6")}>
      <p className="text-sm text-foreground/60">
        {failed
          ? `Couldn't look up ${label.toLowerCase()} right now.`
          : `${label} are looked up when you open them.`}
      </p>
      <Button variant="outline" size="sm" onClick={onLookUp}>
        {failed ? <RotateCwIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
        {failed ? "Try again" : `Look up ${label.toLowerCase()}`}
      </Button>
    </div>
  );
}
