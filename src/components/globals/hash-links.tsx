"use client";

import type Lenis from "lenis";
import { useLenis } from "lenis/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Links to a section ("/#pricing", "#cookies") glide there without leaving
 * "#pricing" in the address bar, so a refresh later doesn't jump back to
 * that section.
 *
 * - Same page: the click scrolls to the section; the URL never changes.
 * - Another page: it opens that page, then scrolls once the section has
 *   rendered.
 * - Opened with a hash (a shared link, or typed into the address bar): it
 *   scrolls there, then drops the hash from the URL once it has arrived.
 *
 * Modified clicks (new tab, etc.) and links to other sites are left alone.
 */
export function HashLinks() {
  const router = useRouter();
  // Lenis (the site's smooth scrolling) can arrive after this mounts; a ref
  // so a late one doesn't re-run the effect (and re-scroll).
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useEffect(() => {
    let cancel: (() => void) | undefined;
    const go = (id: string, pathname: string, stripHash: boolean) => {
      cancel?.();
      cancel = arrive(id, pathname, stripHash, () => lenisRef.current);
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      const id = sectionId(url.hash);
      if (url.origin !== window.location.origin || !id) return;

      // Before Next's <Link> handles it (it skips prevented clicks).
      event.preventDefault();
      const samePage =
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      if (!samePage) router.push(url.pathname + url.search);
      go(id, url.pathname, false);
    };

    // Opened with a hash, or a hash typed into the address bar on this page
    // (no reload): settle on the section, then tidy the URL.
    const fromUrl = () => {
      const id = sectionId(window.location.hash);
      if (id) go(id, window.location.pathname, true);
    };

    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("hashchange", fromUrl);
    fromUrl();

    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("hashchange", fromUrl);
      cancel?.();
    };
  }, [router]);

  return null;
}

/** The element id a hash points at, or null ("#/route" isn't a section). */
function sectionId(hash: string) {
  if (hash.length < 2 || hash.startsWith("#/")) return null;
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
}

/** A popup (dialog, phone menu) has the page's scrolling locked. */
function scrollLocked() {
  const { documentElement: html, body } = document;
  return (
    html.hasAttribute("data-base-ui-scroll-locked") ||
    [html, body].some((el) => /hidden|clip/.test(el.style.overflowY))
  );
}

/** How long to wait for the section to appear (another page loading). */
const FIND_MS = 5_000;
/** How long to keep it in place after arriving, while content above loads. */
const SETTLE_MS = 700;
/** Gives up on a layout that never stops moving. */
const MAX_MS = 10_000;

/** Glide length: longer for longer trips, never sluggish. */
const glideSeconds = (distance: number) =>
  Math.min(1.6, 0.6 + Math.abs(distance) / 5_000);

/**
 * Glides to the element with this id once it exists and the page can
 * scroll (with Lenis, the site's smooth scrolling, so it eases like the
 * wheel does), keeps it in place while images or streamed content above it
 * change the layout, then (if asked) removes the hash from the URL. Stops
 * early if the visitor scrolls themselves. Returns a cancel function.
 */
function arrive(
  id: string,
  pathname: string,
  stripHash: boolean,
  getLenis: () => Lenis | undefined,
) {
  const started = performance.now();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phase: "find" | "gliding" | "settle" = "find";
  let phaseAt = started;
  let glideMs = 0;
  let glides = 0;
  let frame = 0;
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    for (const type of ["wheel", "touchstart", "keydown"] as const) {
      window.removeEventListener(type, finish, { capture: true });
    }
    if (stripHash && sectionId(window.location.hash) === id) {
      const { pathname, search } = window.location;
      // null state: Next syncs its router to the new URL (passing its own
      // state would skip that and the hash would come back).
      window.history.replaceState(null, "", pathname + search);
    }
  };
  // The visitor took over: leave the page where they put it.
  for (const type of ["wheel", "touchstart", "keydown"] as const) {
    window.addEventListener(type, finish, { capture: true, passive: true });
  }

  const settle = () => {
    phase = "settle";
    phaseAt = performance.now();
  };

  /** Smoothly, or in one step (small fixes, reduced motion). */
  const scrollTo = (target: HTMLElement, distance: number, smooth: boolean) => {
    const lenis = getLenis();
    if (!smooth || reduceMotion) {
      // Lenis allows for scroll-margin-top, like scrollIntoView does.
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else target.scrollIntoView({ block: "start" });
      return;
    }
    glides += 1;
    phase = "gliding";
    phaseAt = performance.now();
    const duration = glideSeconds(distance);
    glideMs = duration * 1000;
    if (lenis) {
      lenis.scrollTo(target, { duration, force: true, onComplete: settle });
    } else {
      target.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  };

  const tick = (now: number) => {
    if (now - started > MAX_MS) return finish();
    // On the page the link points to (the old page may share the id).
    const target =
      window.location.pathname === pathname ? document.getElementById(id) : null;
    if (!target || scrollLocked()) {
      // Not there yet (or a menu is still closing): keep waiting.
      if (now - started > FIND_MS) return finish();
      frame = requestAnimationFrame(tick);
      return;
    }

    // How far the section is from its spot just under the sticky header
    // (scroll-margin-top in globals.css). Near the end of the page it can't
    // reach the top; the bottom counts as arrived.
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const distance = target.getBoundingClientRect().top - margin;
    const atBottom =
      distance > 0 &&
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const off = Math.abs(distance) > 2 && !atBottom;

    if (phase === "find") {
      if (off) scrollTo(target, distance, true);
      if (phase === "find") settle(); // already there, or no glide
    } else if (phase === "gliding") {
      // Lenis calls back when it ends; without Lenis (or if it never
      // does), move on once the glide should be over.
      if (now - phaseAt > glideMs + 400) settle();
    } else if (off) {
      // Content above it loaded and pushed it away: glide again if it's
      // far (twice at most), otherwise nudge it back.
      scrollTo(target, distance, glides < 3 && Math.abs(distance) > window.innerHeight / 3);
      if (phase === "settle") phaseAt = now;
    } else if (now - phaseAt > SETTLE_MS) {
      return finish();
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return finish;
}
