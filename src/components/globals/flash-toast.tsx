"use client";

import { useEffect, useRef } from "react";
import { notify } from "@/lib/notify";

/**
 * Shows a one-off toast from a Server Component (for example after a
 * redirect back from Stripe with ?checkout=success), then drops that query
 * parameter from the address bar so a refresh doesn't show it again.
 */
export function FlashToast({
  type,
  title,
  description,
  clearParam,
}: {
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
  /** The query parameter that triggered it. */
  clearParam?: string;
}) {
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    notify[type](title, { id: `flash:${clearParam ?? title}`, description });
    if (clearParam) {
      const url = new URL(window.location.href);
      url.searchParams.delete(clearParam);
      window.history.replaceState(window.history.state, "", url);
    }
  }, [type, title, description, clearParam]);
  return null;
}
