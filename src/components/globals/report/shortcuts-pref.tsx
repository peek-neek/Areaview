"use client";

import { cn } from "cn";
import { useSyncExternalStore } from "react";
import {
  HIDDEN_UNLESS_TILES,
  SHORTCUTS_STORAGE_KEY,
  syncShortcutsPref,
} from "./shortcuts-pref-script";

/*
 * The report header's "Within 15 min" amenity tiles, shown or hidden from
 * the account menu (on by default). The <html> attribute decides what's
 * on screen (see shortcuts-pref-script); this store only feeds the menu's
 * switch and keeps the attribute in step across tabs.
 */
const listeners = new Set<() => void>();

function readOn() {
  try {
    return localStorage.getItem(SHORTCUTS_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setAmenityTiles(on: boolean) {
  try {
    localStorage.setItem(SHORTCUTS_STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Blocked storage: still applies for this page view.
  }
  syncShortcutsPref(on);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other tabs in step.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SHORTCUTS_STORAGE_KEY) return;
    syncShortcutsPref(readOn());
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Whether the amenity tiles are on in this browser (on unless turned off). */
export function useAmenityTiles() {
  return useSyncExternalStore(subscribe, readOn, () => true);
}

/**
 * The "Within 15 min" label over the tiles (`children`), hidden only when
 * the tiles are turned off in this browser (shared links included).
 */
export function ShortcutsRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  // Subscribes, so another tab's change reaches this page's <html>.
  useAmenityTiles();
  return (
    <div className={cn("space-y-1", HIDDEN_UNLESS_TILES)}>
      <p id="reach-heading" className="flex h-6 items-center text-xs font-medium text-foreground/55">
        {label}
      </p>
      {children}
    </div>
  );
}
