"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Collapse } from "@/components/globals/collapse";
import { InlineScript } from "@/components/globals/inline-script";
import { Button } from "@/components/ui/button";
import {
  SHORTCUTS_STORAGE_KEY,
  syncShortcutsPref,
} from "./shortcuts-pref-script";

/*
 * Whether the header's "Within 15 min" shortcut tiles are folded away,
 * remembered in this browser. The server can't know, so it renders them
 * open; ShortcutsPrePaint marks <html> before first paint so a folded row
 * never flashes open on a full page load, and hydration then catches up.
 */
const STORAGE_KEY = SHORTCUTS_STORAGE_KEY;
const ATTR = "data-report-shortcuts";
const listeners = new Set<() => void>();

function readOpen() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "closed";
  } catch {
    return true;
  }
}

/**
 * Drops the pre-paint marker once the row is opened, so it can't hide it.
 * Never set here: folding is React's job (its CSS would cut the animation).
 */
function unmark(open: boolean) {
  if (open) document.documentElement.removeAttribute(ATTR);
}

export function setShortcutsOpen(open: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, open ? "open" : "closed");
  } catch {
    // Blocked storage: still folds for this page view.
  }
  unmark(open);
  // The loading skeleton's shape for the next report (see shortcuts-pref-script).
  syncShortcutsPref(open);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other tabs in step.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    unmark(readOpen());
    syncShortcutsPref(readOpen());
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Open unless folded earlier in this browser (open on the server). */
export function useShortcutsOpen() {
  return useSyncExternalStore(subscribe, readOpen, () => true);
}

const SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})==="closed")document.documentElement.setAttribute(${JSON.stringify(ATTR)},"closed")}catch(e){}`;

/**
 * The label line that folds the shortcut tiles (`children`) away. Holds the
 * open state itself, so folding re-renders only this, not the report.
 */
export function ShortcutsFold({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  const open = useShortcutsOpen();
  return (
    <div>
      <ShortcutsPrePaint />
      <Button
        variant="ghost"
        size="xs"
        aria-expanded={open}
        aria-controls="reach-shortcuts"
        onClick={() => setShortcutsOpen(!open)}
        // Muted like a caption, open or shut (the ghost style darkens and
        // fills aria-expanded, meant for popup triggers).
        className="-ml-1.5 px-1.5 font-medium text-foreground/55 hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-foreground/55 aria-expanded:hover:bg-muted aria-expanded:hover:text-foreground"
      >
        <ChevronDownIcon
          aria-hidden
          data-shortcuts-chevron
          className={cn("transition-transform duration-200", !open && "-rotate-90")}
        />
        <span id="reach-heading">{label}</span>
      </Button>
      {/* Spacing inside, so it folds away with the row. */}
      <Collapse open={open}>
        <div id="reach-shortcuts" data-shortcuts-panel className="pt-1">
          {children}
        </div>
      </Collapse>
    </div>
  );
}

/**
 * Render before the row: on a full page load it hides a folded row (and
 * turns its chevron) before first paint. Target the row with
 * `data-shortcuts-panel` and the chevron with `data-shortcuts-chevron`.
 */
function ShortcutsPrePaint() {
  return (
    <>
      <InlineScript html={SCRIPT} />
      <style>{`[${ATTR}=closed] [data-shortcuts-panel]{display:none}[${ATTR}=closed] [data-shortcuts-chevron]{rotate:-90deg}`}</style>
    </>
  );
}
