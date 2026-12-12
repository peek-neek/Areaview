/**
 * Whether the report header shows its "Within 15 min" amenity tiles: a
 * setting in the account menu, off until the agent turns it on, saved in
 * this browser. Mirrored on <html> as `data-amenity-tiles="on"`, which is all
 * that shows the row (and its skeleton), so a page loads in the right shape
 * with no flash. Plain module (no "use client"), so the root layout can
 * inline the script.
 */
export const SHORTCUTS_STORAGE_KEY = "areaview:amenity-tiles";

/** Set to "on" on <html> while the tiles are shown. */
export const SHORTCUTS_PREF_ATTR = "data-amenity-tiles";

/** For <InlineScript> in the root layout (runs before first paint). */
export const SHORTCUTS_PREF_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SHORTCUTS_STORAGE_KEY)})==="on")document.documentElement.setAttribute(${JSON.stringify(SHORTCUTS_PREF_ATTR)},"on")}catch(e){}`;

/** Re-applies the attribute after the setting changes. */
export function syncShortcutsPref(on: boolean) {
  if (on) document.documentElement.setAttribute(SHORTCUTS_PREF_ATTR, "on");
  else document.documentElement.removeAttribute(SHORTCUTS_PREF_ATTR);
}

/**
 * Tailwind class that hides an element unless the tiles are on. Written out
 * in full so Tailwind finds it in the source.
 */
export const HIDDEN_UNLESS_TILES = "[html:not([data-amenity-tiles=on])_&]:hidden";
