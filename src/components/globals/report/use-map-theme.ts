"use client";

import { useTheme } from "next-themes";
import type { MapTheme } from "./map-style";

/** The map palette for the app's current (resolved) light or dark theme. */
export function useMapTheme(): MapTheme {
  // forcedTheme first: resolvedTheme still reports a saved choice when the
  // app forces a theme (light only, for now).
  const { forcedTheme, resolvedTheme } = useTheme();
  return (forcedTheme ?? resolvedTheme) === "dark" ? "dark" : "light";
}
