"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";

const WORDS = ["sell", "buy", "rent"] as const;
const EVERY_MS = 5000;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * "Hey, beauty day to sell, eh?", with the verb cycling sell → buy → rent.
 * The new word rises in as the old one leaves, and the words around it ease
 * to the new width instead of jumping. Screen readers get one stable line.
 */
export function RotatingGreeting({ className }: { className?: string }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setIndex((i) => (i + 1) % WORDS.length),
      EVERY_MS,
    );
    return () => clearInterval(id);
  }, []);
  const word = WORDS[index];
  const layout = { layout: "position" as const, transition: { duration: 0.45, ease: EASE } };

  return (
    <h1 className={className} aria-label="Hey, beauty day to sell, buy or rent, eh?">
      <LayoutGroup>
        <span aria-hidden>
          <motion.span {...layout} className="inline-block">
            Hey, beauty day to
          </motion.span>{" "}
          <motion.span
            layout
            transition={{ duration: 0.45, ease: EASE }}
            className="relative inline-flex justify-center"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={word}
                initial={{ y: "0.45em", opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "-0.45em", opacity: 0, filter: "blur(4px)" }}
                transition={{ duration: 0.45, ease: EASE }}
                className="inline-block"
              >
                {word}
              </motion.span>
            </AnimatePresence>
          </motion.span>
          <motion.span {...layout} className="inline-block">
            , eh?
          </motion.span>
        </span>
      </LayoutGroup>
    </h1>
  );
}
