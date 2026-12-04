// One colour per report section, used everywhere that section shows up: its
// tab, its Overview tile, its cards' icons and its charts. Over time readers
// connect the colour (and the icon) to the section without reading the label.
// Plain module (no "use client"): the server scores locked tabs with it too.
export const SECTION_ACCENT = {
  overview: "var(--primary)",
  amenities: "#2563eb",
  commute: "#0f766e",
  schools: "#7c3aed",
  safety: "#16a34a",
  neighbourhood: "#b45309",
  upside: "#ea580c",
  calculators: "#0891b2",
  video: "#db2777",
  marketing: "#c026d3",
  playbook: "#4f46e5",
  leads: "#65a30d",
} as const;

export type SectionId = keyof typeof SECTION_ACCENT;

/** The accent mixed into transparent: a tint for icon tiles and fills. */
export const tint = (accent: string, percent: number) =>
  `color-mix(in oklch, ${accent} ${percent}%, transparent)`;

/**
 * A readable colour for a Universal AQI (0–100, higher is cleaner). Google's
 * own colours include pale yellows that vanish as text or on white, so the
 * report uses these steps instead.
 */
export function aqiColor(aqi: number): string {
  if (aqi >= 80) return "#16a34a";
  if (aqi >= 60) return "#65a30d";
  if (aqi >= 40) return "#ca8a04";
  if (aqi >= 20) return "#ea580c";
  return "#dc2626";
}
