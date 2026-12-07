"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/toast";
import { BuildToasts } from "@/components/globals/report/build-toasts";
import { primeSounds } from "@/lib/sounds";

/**
 * The app's toasts (see lib/notify), plus report/comparison progress toasts.
 * The first click or key press also wakes the audio, so a report that
 * finishes later can still chime.
 */
export function AppToaster() {
  useEffect(() => {
    const unlock = () => primeSounds();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  return (
    <Toaster limit={4}>
      <BuildToasts />
    </Toaster>
  );
}
