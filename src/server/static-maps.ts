// Google Static Maps base maps for the PDF, which draws its own pins on top.
// (The web report draws its maps in the browser with free OpenFreeMap tiles:
// see components/globals/report/snapshot-map.tsx.)

const pointText = (lat: number, lng: number) =>
  `${lat.toFixed(6)},${lng.toFixed(6)}`;

// Muted base map with other points of interest hidden, so our markers stand out.
export const STYLES = [
  "feature:poi|visibility:off",
  "feature:poi.park|visibility:simplified",
  "feature:transit|visibility:simplified",
  "element:geometry|saturation:-60",
  "feature:road|element:labels.icon|visibility:off",
];

/** The same muted map in dark colours, for a dark PDF. */
export const DARK_STYLES = [
  ...STYLES,
  "element:geometry|color:0x1f1d1b",
  "element:labels.text.fill|color:0x8a8580",
  "element:labels.text.stroke|color:0x1c1917",
  "feature:administrative|element:geometry|color:0x4a4541",
  "feature:landscape|element:geometry|color:0x1f1d1b",
  "feature:poi.park|element:geometry|color:0x1f2a1f",
  "feature:road|element:geometry|color:0x34302d",
  "feature:road.arterial|element:geometry|color:0x3d3833",
  "feature:road.highway|element:geometry|color:0x4a3f2c",
  "feature:transit|element:geometry|color:0x2b2f36",
  "feature:water|element:geometry|color:0x14202b",
  "feature:water|element:labels.text.fill|color:0x4f6475",
];

/**
 * A plain base map (no markers) at an exact centre and zoom, so callers can
 * draw their own pins on top (the PDF). Null when Maps isn't configured.
 */
export function baseMapUrl(opts: {
  center: { lat: number; lng: number };
  zoom: number;
  /** Logical size before the 2× scale. */
  width: number;
  height: number;
  /** Dark map colours (a dark PDF). */
  dark?: boolean;
}): URL | null {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  const url = new URL("https://maps.googleapis.com/maps/api/staticmap");
  url.searchParams.set("center", pointText(opts.center.lat, opts.center.lng));
  url.searchParams.set("zoom", String(opts.zoom));
  url.searchParams.set("size", `${opts.width}x${opts.height}`);
  url.searchParams.set("scale", "2");
  url.searchParams.set("maptype", "roadmap");
  url.searchParams.set("language", "en");
  for (const st of opts.dark ? DARK_STYLES : STYLES) url.searchParams.append("style", st);
  url.searchParams.set("key", key);
  return url;
}
