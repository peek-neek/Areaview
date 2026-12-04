"use client";

import "lenis/dist/lenis.css";
import type Lenis from "lenis";
import { type LenisOptions } from "lenis";
import { ReactLenis, useLenis } from "lenis/react";
import { useEffect } from "react";

/*
 * Smooth (eased) wheel and trackpad scrolling for the whole page, with
 * Lenis. Touch keeps the phone's native scrolling, and visitors who ask
 * for reduced motion get plain scrolling (Lenis honours the setting).
 */
const OPTIONS: LenisOptions = {
  autoRaf: true,
  // Scroll areas inside the page (sidebar, chat, popups, tables) scroll
  // natively, as before.
  allowNestedScroll: true,
  // A click on a link to another page ends the glide, so the new page
  // starts at its own top.
  stopInertiaOnNavigate: true,
  // Leave wheel events a component already used to the component: a map
  // zooming on wheel shouldn't scroll the page as well.
  virtualScroll: ({ event }) => !event.defaultPrevented,
};

export function SmoothScroll() {
  return (
    <ReactLenis root options={OPTIONS}>
      <ScrollGuards />
    </ReactLenis>
  );
}

/** Ends a glide where it is (the page then scrolls as asked). */
function halt(lenis: Lenis) {
  if (lenis.isScrolling === "smooth") {
    lenis.scrollTo(lenis.animatedScroll, { immediate: true, force: true });
  }
}

function ScrollGuards() {
  const lenis = useLenis();

  // Pause while a popup locks the page, so the page behind a dialog or the
  // phone menu can't scroll. Base UI locks with an inline overflow: hidden
  // on <html> or <body> (older browsers: also a data attribute). Inline
  // styles only: Lenis's own paused state clips <html> through its CSS.
  // Popups' own scroll areas still scroll (they're nested scrollers).
  useEffect(() => {
    if (!lenis) return;
    const { documentElement: html, body } = document;
    const locked = () =>
      html.hasAttribute("data-base-ui-scroll-locked") ||
      [html, body].some((el) => /hidden|clip/.test(el.style.overflowY));
    const sync = () => {
      if (locked()) lenis.stop();
      else lenis.start();
    };
    sync();
    const observer = new MutationObserver(sync);
    const watch = {
      attributes: true,
      attributeFilter: ["style", "data-base-ui-scroll-locked"],
    };
    observer.observe(html, watch);
    observer.observe(body, watch);
    return () => observer.disconnect();
  }, [lenis]);

  // A click or key press stops the glide, like native momentum: otherwise
  // the glide would override scrolls the page makes in response (a report
  // tab jumping back to the tab bar, "show on map").
  useEffect(() => {
    if (!lenis) return;
    const stop = () => halt(lenis);
    window.addEventListener("pointerdown", stop, { capture: true });
    window.addEventListener("keydown", stop, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", stop, { capture: true });
      window.removeEventListener("keydown", stop, { capture: true });
    };
  }, [lenis]);

  return null;
}
