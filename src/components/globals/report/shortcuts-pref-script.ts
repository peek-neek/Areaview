/**
 * Whether the report header's "Within 15 min" tiles are folded, mirrored on
 * <html> so the report's loading skeleton takes the same shape (folded rows
 * show only their label). Plain module (no "use client"), so the root
 * layout can inline the script.
 */
export const SHORTCUTS_STORAGE_KEY = "report-shortcuts";

/** Always kept in step with the setting; only skeletons read it. */
export const SHORTCUTS_PREF_ATTR = "data-shortcuts-pref";

/** For <InlineScript> in the root layout (runs before first paint). */
export const SHORTCUTS_PREF_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SHORTCUTS_STORAGE_KEY)})==="closed")document.documentElement.setAttribute(${JSON.stringify(SHORTCUTS_PREF_ATTR)},"closed")}catch(e){}`;

/** Re-applies the attribute after the setting changes. */
export function syncShortcutsPref(open: boolean) {
  if (open) document.documentElement.removeAttribute(SHORTCUTS_PREF_ATTR);
  else document.documentElement.setAttribute(SHORTCUTS_PREF_ATTR, "closed");
}
