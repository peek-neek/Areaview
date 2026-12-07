"use client";

import { cn } from "cn";
import { useState } from "react";

/** The fade content arrives with, after a skeleton. */
export const EASE_IN = "animate-content-in motion-reduce:animate-none";

/**
 * True once `loading` has been true: content that replaces a skeleton eases
 * in, while content that was there from the start just shows (no fade on
 * every visit).
 */
export function useEaseIn(loading: boolean) {
  const [wasLoading, setWasLoading] = useState(loading);
  if (loading && !wasLoading) setWasLoading(true);
  return wasLoading && !loading;
}

/**
 * Shows `skeleton` while `loading`; once loaded, the skeleton goes and the
 * content eases in where it was. Content that was ready from the start
 * shows straight away.
 *
 * The wrapper is the layout box (pass layout classes in `className`).
 */
export function Reveal({
  loading,
  skeleton,
  children,
  className,
  as: Tag = "div",
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  /** "span" inside text or a button. */
  as?: "div" | "span";
}) {
  const easeIn = useEaseIn(loading);
  return (
    <Tag
      className={cn(
        Tag === "span" && "block",
        easeIn && !loading && EASE_IN,
        className,
      )}
    >
      {loading ? skeleton : children}
    </Tag>
  );
}
