import type { Transition, Variants } from "motion/react";

export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

export const revealTransition: Transition = {
  duration: 0.7,
  ease: easeOutExpo,
};

export const inViewOnce = { once: true, margin: "0px 0px -12% 0px" } as const;

/** Fades in, without moving (no slide-ups anywhere on the site). */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: revealTransition },
};

export const stagger = (each = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: each, delayChildren } },
});
