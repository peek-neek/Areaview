"use client";

import { SignOutButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

/** Signs out, then back to the share link to sign in with another email. */
export function SwitchAccountButton({ redirectUrl }: { redirectUrl: string }) {
  return (
    <SignOutButton redirectUrl={redirectUrl}>
      <Button variant="outline">Use a different account</Button>
    </SignOutButton>
  );
}
