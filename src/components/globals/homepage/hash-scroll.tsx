"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** How long to keep a jump on target while the page above it settles. */
const SETTLE_MS = 2500;

/**
 * Lands anchor links (/#pricing, /#features) on their section, and keeps
 * them there. The first jump happens before everything above the section
 * has loaded (streamed content, images, fonts), which used to leave it
 * short. This watches the page for a moment and re-aligns as it grows,
 * and stops the moment the visitor scrolls themselves.
 */
export function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let stop = () => {};

    const align = () => {
      stop();
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      // Let a listener (the feature explorer) reveal its tab first.
      window.dispatchEvent(new CustomEvent("site:hash", { detail: id }));
      const target = () => document.getElementById(id);
      const jump = () => target()?.scrollIntoView({ block: "start" });

      let done = false;
      const offTarget = () => {
        const el = target();
        if (!el) return true;
        const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
        return Math.abs(el.getBoundingClientRect().top - margin) > 4;
      };
      const observer = new ResizeObserver(() => {
        if (!done && offTarget()) jump();
      });
      const cancel = () => {
        done = true;
        observer.disconnect();
        clearTimeout(timer);
        ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) =>
          window.removeEventListener(e, cancel),
        );
      };
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) =>
        window.addEventListener(e, cancel, { passive: true }),
      );
      const timer = setTimeout(cancel, SETTLE_MS);
      observer.observe(document.body);
      requestAnimationFrame(jump);
      stop = cancel;
    };

    align();
    window.addEventListener("hashchange", align);
    return () => {
      stop();
      window.removeEventListener("hashchange", align);
    };
  }, [pathname]);

  return null;
}
