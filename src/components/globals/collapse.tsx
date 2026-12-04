"use client";

import { AnimatePresence, motion } from "motion/react";
import { useContext, useEffect, useRef, useState } from "react";
import { FitHeightContext, heightTransition } from "@/hooks/use-presence-open";

/**
 * Shows or hides a section by easing its height (and fading it), so whatever
 * sits below slides instead of jumping. Inside a dialog, the dialog follows.
 * Put spacing above the section inside it (e.g. a child with pt-4): margins
 * and gaps outside it would appear and vanish at once.
 */
export function Collapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && <Panel className={className}>{children}</Panel>}
    </AnimatePresence>
  );
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  const hold = useContext(FitHeightContext);
  const held = useRef(false);
  // Clipped only while it moves, so focus rings show once it's open.
  const [clip, setClip] = useState(true);

  const start = () => {
    setClip(true);
    if (!held.current && hold) {
      held.current = true;
      hold(true);
    }
  };
  const end = () => {
    setClip(false);
    if (held.current && hold) {
      held.current = false;
      hold(false);
    }
  };
  useEffect(
    () => () => {
      if (held.current) {
        held.current = false;
        hold?.(false);
      }
    },
    [hold],
  );

  return (
    <motion.div
      className={className}
      style={{ overflow: clip ? "hidden" : "visible" }}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ height: heightTransition, opacity: { duration: 0.2, ease: "easeOut" } }}
      onAnimationStart={start}
      onAnimationComplete={end}
    >
      {children}
    </motion.div>
  );
}
