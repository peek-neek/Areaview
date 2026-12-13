"use client";

import { useUser } from "@clerk/nextjs";
import { type FitPriorities, fitPrioritiesSchema } from "@/lib/fit-score";

/**
 * The signed-in person's fit priorities, kept on their Clerk profile (so
 * they follow them to every device, with no table of our own). Null until
 * they've set them.
 */
export function useFitPriorities() {
  const { user, isLoaded } = useUser();
  const parsed = fitPrioritiesSchema.safeParse(user?.unsafeMetadata?.fitPriorities);
  const priorities = parsed.success ? (parsed.data as FitPriorities) : null;
  const save = async (next: FitPriorities) => {
    if (!user) return;
    await user.update({ unsafeMetadata: { ...user.unsafeMetadata, fitPriorities: next } });
  };
  return { isLoaded, signedIn: Boolean(user), priorities, save };
}
