"use client";

import { type CSSProperties, useCallback, useRef, useState } from "react";

/**
 * waiting: no frame drawn yet (the shimmer shows).
 * drawing: the map is up but its tiles are still streaming in (blurred).
 * ready: the first complete frame is drawn (sharp).
 */
type MapPhase = "waiting" | "drawing" | "ready";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Blur-up loading for a MapLibre map: the map appears blurred as soon as
 * it draws its first frame, then comes into focus once its tiles are in.
 * Spread `mapProps` on the <Map>; hide the shimmer once `drawn`.
 */
export function useMapReveal() {
  const [phase, setPhase] = useState<MapPhase>("waiting");
  // `render` fires every frame: only the first one matters.
  const seen = useRef(false);
  const onRender = useCallback(() => {
    if (seen.current) return;
    seen.current = true;
    setPhase((p) => (p === "waiting" ? "drawing" : p));
  }, []);
  const reveal = useCallback(() => setPhase("ready"), []);

  const ready = phase === "ready";
  // `filter: none` once in focus, so the canvas isn't filtered at rest.
  // The slight zoom hides the blur's soft edges.
  const style: CSSProperties = {
    width: "100%",
    height: "100%",
    opacity: phase === "waiting" ? 0 : 1,
    filter: ready ? "none" : "blur(14px)",
    transform: ready ? "none" : "scale(1.04)",
    transition: `opacity 300ms ease-out, filter 700ms ${EASE}, transform 700ms ${EASE}`,
  };

  return {
    drawn: phase !== "waiting",
    /** Call from the map's onLoad (after any other setup). */
    reveal,
    mapProps: { onRender, style },
  };
}
