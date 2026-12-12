"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

// One visit per page load (and per link: a remount when the page unlocks
// keeps it). Module level so React's double effects in development don't
// start two.
const started = new Map<string, Promise<string | null>>();

function start(token: string, tab: string) {
  let visit = started.get(token);
  if (!visit) {
    const params = new URLSearchParams(location.search);
    visit = fetch(`/api/share/${encodeURIComponent(token)}/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referrer: document.referrer || null,
        tag: params.get("utm_source") ?? params.get("src"),
        tab,
      }),
      keepalive: true,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((b: { visitId?: string | null } | null) => b?.visitId ?? null)
      .catch(() => null);
    started.set(token, visit);
  }
  return visit;
}

/**
 * Counts a visit to a share link for the agent's analytics: time with the
 * page on screen, the tabs opened and taps on the listing or the agent's
 * contact buttons (links marked data-track). Anonymous; renders nothing.
 * The agent's own views aren't counted (the server checks).
 */
export function ShareVisitTracker({
  token,
  defaultTab,
}: {
  token: string;
  /** The tab shown when the URL names none. */
  defaultTab: string;
}) {
  const tab = useSearchParams().get("tab") ?? defaultTab;
  const pending = useRef({ tabs: new Set<string>(), listing: 0, contact: 0, ms: 0 });
  const visibleSince = useRef<number | null>(null);
  const visitId = useRef<string | null>(null);

  useEffect(() => {
    pending.current.tabs.add(tab);
  }, [tab]);

  useEffect(() => {
    let stopped = false;
    const p = pending.current;
    const visible = () => document.visibilityState === "visible";
    visibleSince.current = visible() ? performance.now() : null;

    const flush = (beacon: boolean) => {
      const id = visitId.current;
      if (!id) return;
      if (visibleSince.current != null) {
        const now = performance.now();
        p.ms += now - visibleSince.current;
        visibleSince.current = visible() ? now : null;
      }
      const seconds = Math.floor(p.ms / 1000);
      if (seconds === 0 && p.tabs.size === 0 && !p.listing && !p.contact) return;
      const body = JSON.stringify({
        seconds,
        tabs: [...p.tabs],
        listing: p.listing,
        contact: p.contact,
      });
      p.ms -= seconds * 1000;
      p.tabs.clear();
      p.listing = 0;
      p.contact = 0;
      const url = `/api/share/${encodeURIComponent(token)}/visit/${id}`;
      // A beacon survives the page closing; otherwise a normal request.
      if (!(beacon && navigator.sendBeacon?.(url, body))) {
        fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
      }
    };

    start(token, tab).then((id) => {
      if (stopped || !id) return;
      visitId.current = id;
      // The opening tab is already on the visit.
      p.tabs.delete(tab);
    });

    const onVisibility = () => {
      if (visible()) visibleSince.current = performance.now();
      else flush(true);
    };
    const onHide = () => flush(true);
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-track]");
      const kind = link?.getAttribute("data-track");
      if (kind === "listing") p.listing++;
      else if (kind === "contact") p.contact++;
      else return;
      flush(true);
    };
    // Long visits report every minute, so time isn't lost if the page dies.
    const beat = window.setInterval(() => visible() && flush(false), 60_000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("click", onClick, true);
    return () => {
      stopped = true;
      flush(true);
      window.clearInterval(beat);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("click", onClick, true);
    };
    // Starts once per link; `tab` is only the opening tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return null;
}
