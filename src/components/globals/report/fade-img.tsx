"use client";

import { cn } from "cn";
import { type ComponentProps, useCallback, useState } from "react";

const BLUR_UP =
  "filter 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * An <img> that fades in once loaded instead of popping in over its
 * placeholder. Also catches images that finished loading (e.g. from cache)
 * before React attached onLoad, so none stay invisible. `blurUp` also
 * brings it into focus from a blur (used for maps).
 */
export function FadeImg({
  className,
  onLoad,
  alt,
  blurUp = false,
  style,
  ...props
}: ComponentProps<"img"> & { blurUp?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- authenticated proxy images
    <img
      ref={ref}
      alt={alt}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={cn(
        "transition-opacity duration-300 ease-out",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
      style={
        blurUp
          ? {
              filter: loaded ? "none" : "blur(14px)",
              transform: loaded ? "none" : "scale(1.04)",
              transition: `opacity 300ms ease-out, ${BLUR_UP}`,
              ...style,
            }
          : style
      }
      {...props}
    />
  );
}
