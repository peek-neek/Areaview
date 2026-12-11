"use client";

import { cn } from "cn";
import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

// One of the product films (16:9), on the homepage: silent and looping,
// starting once it's in view, with a pause control (and a sound control for
// a film that has a soundtrack: only the hero's).
//
// Files are web encodes of the Remotion renders in launch-video/out (1600×900).
// The homepage plays the cuts in public/videos/homepage (npm run
// homepage:videos): the marketing films less their branded scenes. Each poster
// is the film's own frame at `posterAt`, so playback starts there (and loops
// from 0).

/**
 * An eased fade over `size` percent of each end: opacity follows a smooth
 * S-curve instead of a straight line. Kept short, so the edge feathers
 * softly instead of a long smoky band showing on dark frames.
 */
function easedFade(direction: "right" | "bottom", size: number) {
  const steps = 10;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const stop = (t: number, at: number) =>
    `rgb(0 0 0 / ${ease(t).toFixed(3)}) ${at.toFixed(2)}%`;
  const head = Array.from({ length: steps + 1 }, (_, i) =>
    stop(i / steps, (size * i) / steps),
  );
  const tail = Array.from({ length: steps + 1 }, (_, i) =>
    stop(1 - i / steps, 100 - size + (size * i) / steps),
  );
  return `linear-gradient(to ${direction}, ${[...head, ...tail].join(", ")})`;
}

/** Soft edges on all four sides: two fades, kept where both are opaque. */
const FADE_MASK = `${easedFade("right", 2.5)}, ${easedFade("bottom", 4.5)}`;
const FADE_EDGES: React.CSSProperties = {
  maskImage: FADE_MASK,
  maskComposite: "intersect",
  WebkitMaskImage: FADE_MASK,
  WebkitMaskComposite: "source-in",
};

export function FilmPlayer({
  src,
  poster,
  label,
  posterAt = 0,
  priority = false,
  sound = false,
  sizes = "(min-width: 1216px) 1152px, 100vw",
  className,
}: {
  src: string;
  poster: string;
  /** What the film shows: the poster's alt text and the video's label. */
  label: string;
  posterAt?: number;
  /**
   * Above the fold (the hero): the poster loads first and the film starts
   * on hydration. Otherwise nothing downloads until it scrolls into view.
   */
  priority?: boolean;
  /** Has a soundtrack: shows a sound button (it still starts muted). */
  sound?: boolean;
  sizes?: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  // Paused by the visitor, so it doesn't start again on its own.
  const userPaused = useRef(false);

  const start = (v: HTMLVideoElement) => {
    if (v.currentTime < posterAt && !v.played.length) v.currentTime = posterAt;
    v.play().catch(() => {});
  };

  // Starts the first time 40% of it is on screen (so nothing downloads
  // before then), then keeps playing after it scrolls away. Not if the
  // visitor asked for reduced motion.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || reduce !== false) return;
        if (!userPaused.current) start(v);
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start only reads posterAt
  }, [reduce, posterAt]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      start(v);
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.paused) {
      userPaused.current = false;
      start(v);
    }
  };

  return (
    <div className={cn("relative aspect-video w-full", className)}>
      {/* The film's edges fade out, so it melts into whatever is behind it. */}
      <div className="absolute inset-0 overflow-hidden" style={FADE_EDGES}>
        <Image
          src={poster}
          alt={label}
          fill
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="object-cover"
        />
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload={priority ? "auto" : "none"}
          aria-label={label}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0",
          )}
          onPlaying={() => {
            setReady(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        >
          <source src={src} type="video/mp4" />
        </video>
      </div>
      <div className="absolute right-4 bottom-4 flex gap-2 sm:right-6 sm:bottom-6">
        <Button
          variant="outline"
          size="icon"
          className="bg-background/85 backdrop-blur"
          onClick={toggle}
          aria-label={playing ? "Pause video" : "Play video"}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        {sound && (
          <Button
            variant="outline"
            size="icon"
            className="bg-background/85 backdrop-blur"
            onClick={toggleSound}
            aria-label={muted ? "Turn sound on" : "Turn sound off"}
          >
            {muted ? <VolumeXIcon /> : <Volume2Icon />}
          </Button>
        )}
      </div>
    </div>
  );
}
