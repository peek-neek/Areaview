"use client";

import * as React from "react";

type ChangeDetails = { isCanceled?: boolean };

/**
 * Open state for a Base UI root, whether the caller controls it or not.
 * Content parts read it to keep the popup mounted for its exit animation.
 */
export function usePresenceOpen<D extends ChangeDetails>(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean, details: D) => void) | undefined,
) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen ?? false);
  const controlled = open !== undefined;

  const setOpen = React.useCallback(
    (next: boolean, details: D) => {
      onOpenChange?.(next, details);
      if (!controlled && !details.isCanceled) setUncontrolled(next);
    },
    [controlled, onOpenChange],
  );

  return [controlled ? open : uncontrolled, setOpen] as const;
}

/** Popup motion shared by menus, popovers and tooltips (scales from the trigger). */
export const popupMotion = {
  initial: { opacity: 0, transform: "scale(0.96)" },
  animate: { opacity: 1, transform: "scale(1)" },
  exit: { opacity: 0, transform: "scale(0.98)", transition: { duration: 0.12, ease: "easeIn" } },
  transition: { type: "spring", bounce: 0.15, visualDuration: 0.2 },
} as const;

/** Centered dialog motion. */
export const dialogMotion = {
  initial: { opacity: 0, transform: "translateY(8px) scale(0.96)" },
  animate: { opacity: 1, transform: "translateY(0px) scale(1)" },
  exit: {
    opacity: 0,
    transform: "translateY(4px) scale(0.98)",
    transition: { duration: 0.15, ease: "easeIn" },
  },
  transition: { type: "spring", bounce: 0.2, visualDuration: 0.3 },
} as const;

/**
 * A backdrop's tint fading in and out. Backdrops don't blur the page: a blur
 * smears each card's edge into a grey outline, and fading a blurred layer
 * shows the sharp and blurred page on top of each other.
 */
export const backdropMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeIn" } },
  transition: { duration: 0.2, ease: "easeOut" },
} as const;

/**
 * The value, or the last non-null one once it turns null: a dialog opened for
 * an item keeps showing that item while it animates closed.
 */
export function useRetained<T>(value: T | null): T | null {
  const [kept, setKept] = React.useState(value);
  if (value !== null && value !== kept) setKept(value);
  return value ?? kept;
}

/**
 * For a popup that eases to fit its content: pass `observe` as the ref of the popup's only
 * child (laid out at its natural height) and animate the popup to the height
 * returned. "auto" until first measured.
 */
export function useFitHeight<T extends HTMLElement>() {
  const [height, setHeight] = React.useState<number | "auto">("auto");
  // Sections animating their own height (Collapse): the popup follows them
  // exactly instead of springing after them.
  const [busy, setBusy] = React.useState(0);
  const hold = React.useCallback(
    (on: boolean) => setBusy((b) => Math.max(0, b + (on ? 1 : -1))),
    [],
  );

  // A callback ref: the content mounts each time the popup opens.
  const observe = React.useCallback((content: T | null) => {
    const popup = content?.parentElement;
    if (!content || !popup) return;
    const observer = new ResizeObserver(([entry]) => {
      const s = getComputedStyle(popup);
      const box = entry.borderBoxSize?.[0]?.blockSize ?? content.offsetHeight;
      setHeight(
        box +
          parseFloat(s.paddingTop) +
          parseFloat(s.paddingBottom) +
          parseFloat(s.borderTopWidth) +
          parseFloat(s.borderBottomWidth),
      );
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      setHeight("auto");
    };
  }, []);

  return {
    observe,
    hold,
    height: busy > 0 ? ("auto" as const) : height,
    transition: busy > 0 ? { duration: 0 } : heightTransition,
  };
}

/** Lets a Collapse inside a popup tell it that it's animating. */
export const FitHeightContext = React.createContext<((on: boolean) => void) | null>(null);

export const heightTransition = { type: "spring", bounce: 0, visualDuration: 0.3 } as const;

/**
 * Lays a popup's children out as before (the popup's columns and gap) while
 * being one box that can be measured. Sits at its natural height (self-start).
 */
export const fitContentClass =
  "col-span-full grid min-w-0 grid-cols-subgrid self-start [gap:inherit]";

/**
 * The fade-in class for content that replaces a skeleton, once `loading` has
 * been true (content that's there from the start doesn't fade). Put it on the
 * element rendered when loading ends.
 */
export function useReveal(loading: boolean) {
  const [wasLoading, setWasLoading] = React.useState(loading);
  if (loading && !wasLoading) setWasLoading(true);
  return wasLoading ? "animate-content-in motion-reduce:animate-none" : undefined;
}
