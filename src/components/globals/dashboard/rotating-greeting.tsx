"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useBillingStatus } from "./plans-dialog";

// Selling is Pro: Basic and Starter cycle buy → rent.
const SELLER_WORDS = ["sell", "buy", "rent"] as const;
const BUYER_WORDS = ["buy", "rent"] as const;
const EVERY_MS = 5000;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * "Hey, beauty day to sell, eh?", with the verb cycling sell → buy → rent
 * (buy → rent without Pro).
 * The new word rises in as the old one leaves, and the words around it ease
 * to the new width instead of jumping. Screen readers get one stable line.
 */
export function RotatingGreeting({ className }: { className?: string }) {
  const seller = useBillingStatus().data?.sellerTools === true;
  const words: readonly string[] = seller ? SELLER_WORDS : BUYER_WORDS;
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => i + 1), EVERY_MS);
    return () => clearInterval(id);
  }, []);
  const word = words[index % words.length];
  const layout = { layout: "position" as const, transition: { duration: 0.45, ease: EASE } };

  return (
    <h1 className={className} aria-label={`Hey, beauty day to ${seller ? "sell, buy or rent" : "buy or rent"}, eh?`}>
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
