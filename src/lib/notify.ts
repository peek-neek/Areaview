"use client";

import type { ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { playSound, type SoundKind } from "@/lib/sounds";

/**
 * App-wide toasts, each with its own soft sound (see lib/sounds):
 *
 *   notify.success("Report renamed")
 *   notify.error("Couldn't delete the report", { description: e.message })
 *   const id = notify.loading("Building report…")   // stays until updated
 *   notify.reportReady("Report ready", { id })       // same id: replaces it
 *
 * Passing an `id` that's already showing updates that toast in place.
 */

type Action = { label: string; onClick: () => void };

export type NotifyOptions = {
  description?: ReactNode;
  /** Reuse a toast: a loading toast becomes the result, without a new one. */
  id?: string;
  /** Milliseconds before it closes; 0 keeps it open. */
  timeout?: number;
  action?: Action;
  /** Skip the sound (e.g. a quiet confirmation of a tiny action). */
  silent?: boolean;
  /** 0–100: a progress bar with the percentage, under the description. */
  progress?: number;
};

type ToastType = "success" | "error" | "info" | "warning" | "loading";

function show(
  type: ToastType,
  sound: SoundKind | null,
  title: ReactNode,
  { description, id, timeout, action, silent, progress }: NotifyOptions = {},
) {
  const toastId = toast.add({
    id,
    type,
    title,
    description,
    // Always set, so a finished toast replacing a loading one drops the bar.
    data: { progress },
    timeout: type === "loading" ? 0 : timeout ?? (type === "error" ? 7000 : 5000),
    priority: type === "error" || type === "warning" ? "high" : "low",
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            action.onClick();
            toast.close(toastId);
          },
        }
      : undefined,
  });
  if (sound && !silent) playSound(sound);
  return toastId;
}

/** The readable part of a thrown error (tRPC, fetch or anything else). */
export function errorText(error: unknown, fallback = "Something went wrong. Try again.") {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}

export const notify = {
  success: (title: ReactNode, options?: NotifyOptions) =>
    show("success", "success", title, options),
  error: (title: ReactNode, options?: NotifyOptions) =>
    show("error", "error", title, options),
  info: (title: ReactNode, options?: NotifyOptions) =>
    show("info", "info", title, options),
  warning: (title: ReactNode, options?: NotifyOptions) =>
    show("warning", "warning", title, options),
  /** Work in progress: no sound, stays open until updated or dismissed. */
  loading: (title: ReactNode, options?: NotifyOptions) =>
    show("loading", null, title, options),
  /** A finished report (or video): its own, fuller chime. */
  reportReady: (title: ReactNode, options?: NotifyOptions) =>
    show("success", "complete", title, { timeout: 9000, ...options }),
  dismiss: (id?: string) => toast.close(id),
};
