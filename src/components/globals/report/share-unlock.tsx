"use client";

import { createContext, use } from "react";

/**
 * Opens the "see the full report" form on a Pro share link, whose tabs past
 * Overview and Calculators stay locked until the visitor confirms their email
 * or phone. Null where nothing can be locked (the owner's page, free links).
 */
const ShareUnlockContext = createContext<(() => void) | null>(null);

export const ShareUnlockProvider = ShareUnlockContext;

export const useRequestUnlock = () => use(ShareUnlockContext);
