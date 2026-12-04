"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * Brings a tab bar back to the top when the reader switches tabs while
 * scrolled past it, at the moment the new tab is drawn (before paint),
 * not on click: scrolling on click jumped the old tab up first, then
 * swapped it once the new one had rendered.
 *
 * Call the returned `requestScroll()` from the tab change handler.
 */
export function useTabSwitchScroll(
  markerRef: RefObject<HTMLElement | null>,
  tab: string,
  /** Height of whatever sticks above the bar (the app header). */
  offset: number,
) {
  const pending = useRef(false);

  useLayoutEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    const marker = markerRef.current;
    if (!marker) return;
    const top = marker.getBoundingClientRect().top;
    if (top < offset) {
      window.scrollTo({ top: window.scrollY + top - offset, behavior: "instant" });
    }
  }, [tab, markerRef, offset]);

  return () => {
    pending.current = true;
  };
}
