import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/globals/auth/auth-form-skeleton";
import { authFormAppearance } from "@/components/globals/auth/clerk-appearance";
import { ClerkFormSlot } from "@/components/globals/auth/clerk-form-slot";
import { ForgetDashboard } from "@/components/globals/auth/forget-dashboard";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Create your account",
  robots: { index: false, follow: false },
};

const legalLink = "h-auto p-0 text-xs font-normal text-foreground underline underline-offset-4";

export default function SignUpPage() {
  return (
    <div className="flex flex-col items-center gap-4">
      <ForgetDashboard />
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        {/* Skeleton until Clerk's card has loaded in the browser. */}
        <ClerkFormSlot fields={2} label="Loading sign up">
          <SignUp appearance={authFormAppearance} />
        </ClerkFormSlot>
      </Suspense>
      <p className="max-w-sm text-center text-xs leading-relaxed text-foreground/65">
        By creating an account, you agree to our{" "}
        <Button variant="link" nativeButton={false} render={<Link href="/terms" />} className={legalLink}>
          Terms of Service
        </Button>{" "}
        and{" "}
        <Button variant="link" nativeButton={false} render={<Link href="/privacy" />} className={legalLink}>
          Privacy Policy
        </Button>
        .
      </p>
    </div>
  );
}
