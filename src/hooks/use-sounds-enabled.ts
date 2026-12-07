"use client";

import { useSyncExternalStore } from "react";
import { soundsEnabled, subscribeSounds } from "@/lib/sounds";

/** Whether notification sounds are on in this browser (on by default). */
export function useSoundsEnabled() {
  return useSyncExternalStore(subscribeSounds, soundsEnabled, () => true);
}
