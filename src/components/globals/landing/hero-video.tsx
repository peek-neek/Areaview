"use client";

import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

// The brand film in the hero: the 16:9 cut from tablets up, the 9:16 cut on
// phones. <source media> picks one, so only that file is downloaded (the pick
// is made once, at load). Muted autoplay, looping; sound and pause controls.
//
// The files are web encodes of the Remotion renders (npm run brand:render and
// brand:render:vertical); the posters are the films' own frame at POSTER_AT.

const PHONE = "(max-width: 767px)";
const WIDE = "(min-width: 768px)";
/** The posters are this second of the film, so playback starts here (and loops from 0). */
const POSTER_AT = 3;

const LABEL = "Areaview in one minute: type an address, get the full neighbourhood analysis";

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  // Paused by the visitor (not just scrolled away), so scrolling back doesn't restart it.
  const userPaused = useRef(false);

  // Start once hydrated, unless the visitor asked for reduced motion.
  useEffect(() => {
    const v = ref.current;
    if (!v || reduce !== false) return;
    if (v.currentTime < POSTER_AT) v.currentTime = POSTER_AT;
    v.play().catch(() => {});
  }, [reduce]);

  // Pause while it's scrolled out of view.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) v.pause();
      else if (reduce === false && !userPaused.current) v.play().catch(() => {});
    });
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      if (!ready && v.currentTime < POSTER_AT) v.currentTime = POSTER_AT;
      v.play().catch(() => {});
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
      v.play().catch(() => {});
    }
  };

  const common = { alt: LABEL, sizes: "(min-width: 1024px) 58vw, 100vw", loading: "eager", fetchPriority: "high" } as const;
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, width: 1600, height: 900, src: "/videos/areaview-brand-poster.jpg" });
  const {
    props: { srcSet: tall, ...img },
  } = getImageProps({ ...common, width: 720, height: 1280, src: "/videos/areaview-brand-vertical-poster.jpg" });

  return (
    <div className="relative mx-auto aspect-9/16 w-full max-w-104 overflow-hidden border border-border bg-[#f6f5f4] shadow-[0_40px_90px_-40px_rgb(22_22_20/0.35)] md:aspect-video md:max-w-none">
      <picture>
        <source media={WIDE} srcSet={wide} />
        <source media={PHONE} srcSet={tall} />
        <img {...img} alt={img.alt} className="absolute inset-0 size-full object-cover" />
      </picture>
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={LABEL}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
        onPlaying={() => {
          setReady(true);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      >
        <source src="/videos/areaview-brand-vertical.mp4" type="video/mp4" media={PHONE} />
        <source src="/videos/areaview-brand.mp4" type="video/mp4" />
      </video>
      <div className="absolute right-3 bottom-3 flex gap-2">
        <Button variant="outline" size="icon" className="bg-background/85 backdrop-blur" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Button variant="outline" size="icon" className="bg-background/85 backdrop-blur" onClick={toggleSound} aria-label={muted ? "Turn sound on" : "Turn sound off"}>
          {muted ? <VolumeXIcon /> : <Volume2Icon />}
        </Button>
      </div>
    </div>
  );
}
