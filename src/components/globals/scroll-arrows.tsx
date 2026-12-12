"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type RefObject, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Left and right arrows over a sideways-scrolling row (the report and
 * comparison tab bars), for anyone who doesn't know to swipe sideways on a
 * trackpad. Each shows only while there's more to see that way; a click
 * moves most of a screen's width. Render inside a `relative` box that wraps
 * the row; `target` is the row itself (the element that scrolls).
 *
 * Out of the tab order: keyboard users already move along the tabs with
 * the arrow keys, and the browser scrolls the focused tab into view.
 */
export function ScrollArrows({
  target,
  label = "tabs",
  className,
}: {
  target: RefObject<HTMLElement | null>;
  /** What scrolls, for the buttons' names ("Scroll tabs left"). */
  label?: string;
  className?: string;
}) {
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft < max - 1;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    // A resize, or tabs coming and going (locked, shared), changes the width.
    const resize = new ResizeObserver(update);
    resize.observe(el);
    const mutations = new MutationObserver(update);
    mutations.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", update);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [target]);

  const scroll = (direction: -1 | 1) => {
    const el = target.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * Math.max(120, el.clientWidth * 0.7),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const arrow = (side: "start" | "end") => {
    const shown = edges[side];
    const Icon = side === "start" ? ChevronLeftIcon : ChevronRightIcon;
    return (
      <Button
        variant="outline"
        size="icon-sm"
        tabIndex={-1}
        aria-hidden={!shown}
        aria-label={`Scroll ${label} ${side === "start" ? "left" : "right"}`}
        onClick={() => scroll(side === "start" ? -1 : 1)}
        className={cn(
          "pointer-events-auto bg-card shadow-sm transition-opacity duration-200 dark:bg-muted",
          !shown && "pointer-events-none opacity-0",
        )}
      >
        <Icon />
      </Button>
    );
  };

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-1 top-1 bottom-0 flex items-center justify-between sm:inset-x-2",
        className,
      )}
    >
      {arrow("start")}
      {arrow("end")}
    </div>
  );
}
