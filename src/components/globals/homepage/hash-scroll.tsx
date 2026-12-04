"use client";

import { useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** How long to keep a jump on target while the page above it settles. */
const SETTLE_MS = 2500;
/** Seconds a same-page jump (Pricing, FAQ…) glides for. */
const GLIDE_S = 1.1;
/** Longest wait for a closing menu to release the page before gliding. */
const UNLOCK_WAIT_MS = 1500;

/** A popup (the phone menu) has the page locked: see SmoothScroll. */
const pageLocked = () => {
  const { documentElement: html, body } = document;
  return (
    html.hasAttribute("data-base-ui-scroll-locked") ||
    [html, body].some((el) => /hidden|clip/.test(el.style.overflowY))
  );
};

/** Runs `fn` once the page is no longer locked (or after a moment). */
function whenUnlocked(fn: () => void) {
  const start = performance.now();
  const check = () => {
    if (!pageLocked() || performance.now() - start > UNLOCK_WAIT_MS) fn();
    else requestAnimationFrame(check);
  };
  check();
}

/**
 * Lands anchor links (/#pricing, /#features) on their section, and keeps
 * them there. The first jump happens before everything above the section
 * has loaded (streamed content, images, fonts), which used to leave it
 * short. This watches the page for a moment and re-aligns as it grows,
 * and stops the moment the visitor scrolls themselves.
 *
 * A link to a section of the page you're on (Pricing, FAQ from the header,
 * #cookies in the privacy policy) glides there instead of jumping.
 */
export function HashScroll() {
  const pathname = usePathname();
  const lenis = useLenis();

  // Same-page section links: glide. Runs before Next's Link (capture), which
  // then leaves the click alone (it skips clicks already handled) but still
  // calls the link's own onClick, so the phone menu closes as before.
  useEffect(() => {
    const glide = (id: string) => {
      const target = () => document.getElementById(id);
      const el = target();
      if (!el) return;
      if (!lenis) {
        const reduce = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        el.scrollIntoView({
          behavior: reduce ? "instant" : "smooth",
          block: "start",
        });
        return;
      }
      lenis.scrollTo(el, {
        duration: GLIDE_S,
        // Something above may have grown on the way (an image loading):
        // settle on the section where it is now.
        onComplete: () => {
          const now = target();
          if (!now) return;
          const margin = parseFloat(getComputedStyle(now).scrollMarginTop) || 0;
          if (Math.abs(now.getBoundingClientRect().top - margin) > 4) {
            lenis.scrollTo(now, { duration: 0.4 });
          }
        },
      });
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      const url = new URL(link.href);
      const here = window.location;
      if (
        url.origin !== here.origin ||
        url.pathname !== here.pathname ||
        !url.hash
      )
        return;
      const id = decodeURIComponent(url.hash.slice(1));
      if (!id || !document.getElementById(id)) return;

      e.preventDefault();
      // Keep the address shareable; pushState fires no hashchange, so the
      // landing logic below doesn't also jump.
      if (url.hash !== here.hash) window.history.pushState(null, "", url.hash);
      // Let a listener (the feature explorer) reveal its tab first.
      window.dispatchEvent(new CustomEvent("site:hash", { detail: id }));
      // From the phone menu: glide once it has closed and let go of the page.
      whenUnlocked(() => requestAnimationFrame(() => glide(id)));
    };

    document.addEventListener("click", onClick, { capture: true });
    return () =>
      document.removeEventListener("click", onClick, { capture: true });
  }, [lenis]);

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
