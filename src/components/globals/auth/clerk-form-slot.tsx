"use client";

import { ClerkFailed } from "@clerk/nextjs";
import { cn } from "cn";
import { AlertCircleIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AuthFormSkeleton } from "./auth-form-skeleton";

/**
 * Holds Clerk's <SignIn /> / <SignUp />, which render nothing until Clerk's
 * script has loaded in the browser. A skeleton of the card fills the space
 * until the real card is on the page, then fades out as the card fades in.
 */
export function ClerkFormSlot({
  fields,
  label,
  children,
}: {
  fields: 1 | 2;
  /** For screen readers while it loads ("Loading sign in"). */
  label: string;
  children: React.ReactNode;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [skeletonGone, setSkeletonGone] = useState(false);

  // Ready once Clerk's card is in the slot and has a size (Clerk mounts
  // its markup itself, outside React's view, so watch the DOM).
  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const check = () => {
      const card = el.querySelector(".cl-cardBox, .cl-card");
      if (!card || card.getBoundingClientRect().height === 0) return false;
      setReady(true);
      observer.disconnect();
      return true;
    };
    const observer = new MutationObserver(check);
    observer.observe(el, { childList: true, subtree: true, attributes: true });
    // Already there (Clerk was loaded before this page opened).
    const frame = requestAnimationFrame(check);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="group/slot relative grid w-full max-w-[25rem] justify-items-center">
      {!skeletonGone && (
        <div
          role={ready ? undefined : "status"}
          aria-label={ready ? undefined : label}
          aria-hidden={ready || undefined}
          onTransitionEnd={() => ready && setSkeletonGone(true)}
          className={cn(
            "col-start-1 row-start-1 w-full transition-opacity duration-300 motion-reduce:transition-none",
            // Gone once the error below shows.
            "group-has-data-clerk-failed/slot:hidden",
            // Out of the layout once the card is in, so a shorter step
            // (e.g. "check your email") doesn't keep the skeleton's height.
            ready && "pointer-events-none absolute inset-x-0 top-0 opacity-0",
          )}
        >
          <AuthFormSkeleton fields={fields} />
        </div>
      )}

      <div
        ref={slot}
        className={cn(
          "col-start-1 row-start-1 transition-opacity duration-300 motion-reduce:transition-none",
          !ready && "opacity-0",
        )}
      >
        {children}
      </div>

      {/* Clerk's script couldn't load (it gives up after ~15 s): say so
          instead of loading forever. */}
      <ClerkFailed>
        <div data-clerk-failed className="col-start-1 row-start-1 w-full self-center px-[39px]">
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertTitle>This page couldn&apos;t load</AlertTitle>
            <AlertDescription>
              Check your connection, turn off anything blocking scripts for
              this site, then refresh the page.
            </AlertDescription>
          </Alert>
        </div>
      </ClerkFailed>
    </div>
  );
}
