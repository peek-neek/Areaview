import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/globals/auth/auth-form-skeleton";
import { authFormAppearance } from "@/components/globals/auth/clerk-appearance";
import { ClerkFormSlot } from "@/components/globals/auth/clerk-form-slot";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={1} />}>
      {/* Skeleton until Clerk's card has loaded in the browser. */}
      <ClerkFormSlot fields={1} label="Loading sign in">
        <SignIn appearance={authFormAppearance} />
      </ClerkFormSlot>
    </Suspense>
  );
}
