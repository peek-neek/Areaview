/**
 * Whether the report header shows its "Within 15 min" amenity tiles: a
 * setting in the account menu, on until the agent turns it off, saved in
 * this browser. Turning it off sets `data-amenity-tiles="off"` on <html>,
 * which is all that hides the row (and its skeleton), so a page loads in the
 * right shape with no flash. Plain module (no "use client"), so the root layout can
 * inline the script.
 */
export const SHORTCUTS_STORAGE_KEY = "areaview:amenity-tiles";

/** Set to "off" on <html> while the tiles are hidden. */
export const SHORTCUTS_PREF_ATTR = "data-amenity-tiles";

/** For <InlineScript> in the root layout (runs before first paint). */
export const SHORTCUTS_PREF_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SHORTCUTS_STORAGE_KEY)})==="off")document.documentElement.setAttribute(${JSON.stringify(SHORTCUTS_PREF_ATTR)},"off")}catch(e){}`;

/** Re-applies the attribute after the setting changes. */
export function syncShortcutsPref(on: boolean) {
  if (on) document.documentElement.removeAttribute(SHORTCUTS_PREF_ATTR);
  else document.documentElement.setAttribute(SHORTCUTS_PREF_ATTR, "off");
}

/**
 * Tailwind class that hides an element while the tiles are turned off. Written out
 * in full so Tailwind finds it in the source.
 */
export const HIDDEN_UNLESS_TILES = "[html[data-amenity-tiles=off]_&]:hidden";
