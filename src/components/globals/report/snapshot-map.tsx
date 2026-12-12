"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import {
  type FilterSpecification,
  type GeoJSONSourceSpecification,
  getVersion,
  LngLatBounds,
  Map as MapLibreMap,
  setWorkerUrl,
} from "maplibre-gl";
import { MapIcon } from "lucide-react";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { loadMapStyle } from "./map-style";
import { useMapTheme } from "./use-map-theme";

// Same-origin copy of MapLibre's worker (see places-map.tsx).
setWorkerUrl(`/vendor/maplibre-gl-worker-${getVersion()}.mjs`);

export type SnapshotPin = {
  lat: number;
  lng: number;
  color: string;
  /** Number or letter drawn on the pin; none for small dots. */
  label?: string;
  size?: "small" | "mid";
};

/** Maps drawing at once: each holds a WebGL context while it renders. */
const MAX_LIVE = 2;
let live = 0;
const waiting: (() => void)[] = [];

function acquire(): Promise<() => void> {
  return new Promise((resolve) => {
    const grant = () => {
      live++;
      let released = false;
      resolve(() => {
        if (released) return;
        released = true;
        live--;
        waiting.shift()?.();
      });
    };
    if (live < MAX_LIVE) grant();
    else waiting.push(grant);
  });
}

/** Finished pictures for this page visit, so re-renders don't redraw. */
const pictures = new Map<string, string>();

/** Gives up on a map whose style or tiles never finish loading. */
const DRAW_TIMEOUT_MS = 20_000;

const ATTRIBUTION = "OpenFreeMap © OpenMapTiles · © OpenStreetMap contributors";

/**
 * A still map of the home ("H") and numbered pins, drawn in the browser with
 * the free OpenFreeMap tiles (no per-view Google Static Maps charge). Each
 * map is drawn once when it nears the screen, kept as a picture, and the
 * live map closed, so a page of dozens of maps never holds more than
 * MAX_LIVE WebGL contexts.
 */
export function SnapshotMap({
  home,
  pins,
  alt,
  className,
}: {
  home: { lat: number; lng: number };
  pins: SnapshotPin[];
  alt: string;
  className?: string;
}) {
  const theme = useMapTheme();
  // Everything the picture depends on, as a string: re-renders with equal
  // (but new) arrays keep the same key, so a draw isn't restarted.
  const key = JSON.stringify([theme, home, pins]);
  const frameRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState<{ key: string; src: string } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const src = pictures.get(key) ?? (drawn?.key === key ? drawn.src : null);
  const failed = failedKey === key;

  // Start drawing a little before the map scrolls into view.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || near) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near || src || failed) return;
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let host: HTMLDivElement | null = null;
    let release: (() => void) | null = null;
    let timer: number | undefined;
    const finish = () => {
      window.clearTimeout(timer);
      map?.remove();
      host?.remove();
      map = null;
      host = null;
      release?.();
    };

    const [, home, pins] = JSON.parse(key) as [
      string,
      { lat: number; lng: number },
      SnapshotPin[],
    ];
    (async () => {
      release = await acquire();
      if (cancelled) return finish();
      const style = await loadMapStyle(theme);
      if (cancelled) return finish();

      // Drawn off-screen at the frame's size, then copied out as a picture.
      const width = frameRef.current?.clientWidth || 640;
      const height = frameRef.current?.clientHeight || Math.round(width * 0.5625);
      host = document.createElement("div");
      Object.assign(host.style, {
        position: "fixed",
        left: "-10000px",
        top: "0",
        width: `${width}px`,
        height: `${height}px`,
      });
      document.body.append(host);

      map = new MapLibreMap({
        container: host,
        style,
        center: [home.lng, home.lat],
        zoom: 15,
        interactive: false,
        attributionControl: false,
        fadeDuration: 0,
        canvasContextAttributes: { preserveDrawingBuffer: true },
      });
      timer = window.setTimeout(() => {
        if (!cancelled) setFailedKey(key);
        finish();
      }, DRAW_TIMEOUT_MS);

      map.once("load", () => {
        if (!map) return;
        addPins(map, home, pins);
        const points = [home, ...pins];
        if (points.length > 1) {
          const bounds = new LngLatBounds();
          for (const p of points) bounds.extend([p.lng, p.lat]);
          map.fitBounds(bounds, { padding: 36, maxZoom: 16, duration: 0 });
        }
        map.once("idle", () => {
          if (!map) return;
          const picture = map.getCanvas().toDataURL("image/png");
          pictures.set(key, picture);
          if (!cancelled) setDrawn({ key, src: picture });
          finish();
        });
      });
    })().catch(() => {
      if (!cancelled) setFailedKey(key);
      finish();
    });

    return () => {
      cancelled = true;
      finish();
    };
  }, [near, src, failed, key, theme]);

  return (
    <div
      ref={frameRef}
      className={cn(
        "relative aspect-[16/9] overflow-hidden bg-muted ring-1 ring-border print:border print:border-border print:ring-0",
        className,
      )}
    >
      {failed ? (
        <div className="absolute inset-0 grid place-items-center text-center text-sm text-foreground/55">
          <span className="flex flex-col items-center gap-2 px-6">
            <MapIcon aria-hidden className="size-5" />
            Map unavailable right now.
          </span>
        </div>
      ) : src ? (
        // A data URL drawn in the browser: next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="absolute inset-0 size-full object-cover" />
      ) : (
        <Skeleton className="absolute inset-0 print:hidden" aria-hidden />
      )}
      <span className="absolute right-0 bottom-0 bg-background/75 px-1 text-[9px] leading-tight text-foreground/60">
        {ATTRIBUTION}
      </span>
    </div>
  );
}

/** The pins as map layers (so they're part of the picture), home on top. */
function addPins(
  map: MapLibreMap,
  home: { lat: number; lng: number },
  pins: SnapshotPin[],
) {
  const point = (
    p: { lat: number; lng: number },
    properties: Record<string, string | number>,
  ) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
    properties,
  });
  const data: GeoJSONSourceSpecification["data"] = {
    type: "FeatureCollection",
    features: [
      ...pins.map((p) =>
        point(p, {
          color: p.color,
          label: p.label ?? "",
          radius: p.size === "small" ? 5 : 10,
          home: 0,
        }),
      ),
      point(home, { color: "#111111", label: "H", radius: 11, home: 1 }),
    ],
  };
  map.addSource("snapshot-pins", { type: "geojson", data });
  for (const isHome of [0, 1]) {
    const filter = ["==", ["get", "home"], isHome] as FilterSpecification;
    map.addLayer({
      id: `snapshot-pin-${isHome}`,
      type: "circle",
      source: "snapshot-pins",
      filter,
      paint: {
        "circle-radius": ["get", "radius"],
        "circle-color": ["get", "color"],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
    map.addLayer({
      id: `snapshot-label-${isHome}`,
      type: "symbol",
      source: "snapshot-pins",
      filter,
      layout: {
        "text-field": ["get", "label"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 11,
        "text-allow-overlap": true,
        "text-ignore-placement": true,
      },
      paint: { "text-color": "#ffffff" },
    });
  }
}
