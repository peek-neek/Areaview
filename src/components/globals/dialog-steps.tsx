"use client";

import { AnimatePresence, motion } from "motion/react";

/**
 * The body of a dialog with steps (form → code → done): the old step fades
 * out, then the new one fades in. The dialog eases to the new height itself.
 * Change `step` to switch.
 */
export function DialogSteps({
  step,
  children,
}: {
  step: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={step}
        className="col-span-full min-w-0"
        initial={{ opacity: 0, transform: "translateY(6px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        exit={{
          opacity: 0,
          transform: "translateY(-4px)",
          transition: { duration: 0.12, ease: "easeIn" },
        }}
        transition={{ type: "spring", bounce: 0, visualDuration: 0.25 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
