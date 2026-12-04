import {
  ClerkLoaded,
  ClerkLoading,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import { ArrowRightIcon } from "lucide-react";
import * as motion from "motion/react-client";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
// Light only for now (see ThemeProvider in app/layout.tsx).
// import { ModeToggle } from "@/components/globals/mode-toggle";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { SiteNav } from "./site-nav";
import { easeOutExpo } from "./motion-presets";

export function Header() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: easeOutExpo }}
      className="sticky top-0 z-30 border-b border-foreground/5 bg-background/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Logo />

        <SiteNav />

        <div className="flex items-center gap-2">
          {/* Theme switch: hidden while the app is light only.
          <ModeToggle className="size-10 bg-card dark:border-muted dark:bg-muted dark:hover:bg-accent dark:aria-expanded:bg-accent" />
          */}
          <Suspense fallback={<div className="h-10 w-10 sm:w-40" />}>
            <Show when="signed-out">
              <SignInButton>
                <Button
                  variant="ghost"
                  className="hidden h-10 px-4 text-foreground/80 md:inline-flex"
                >
                  Sign in
                </Button>
              </SignInButton>
              <SignUpButton>
                <Button className="hidden h-10 bg-foreground px-5 text-background hover:bg-primary hover:text-primary-foreground sm:inline-flex">
                  Get started
                </Button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              {/* Signed-in visitors are redirected from / to the dashboard
                  (proxy.ts); this is the way in when they land here anyway. */}
              <Button
                nativeButton={false}
                render={<Link href="/dashboard" />}
                // Phones: in the menu instead, like Get started.
                className="hidden h-10 bg-foreground px-5 text-background hover:bg-primary hover:text-primary-foreground sm:inline-flex"
              >
                Dashboard
                <ArrowRightIcon data-icon="inline-end" aria-hidden />
              </Button>
              {/* Client-only, like the dashboard header: UserButton renders
                  differently on the server, which breaks hydration. */}
              <ClerkLoading>
                <Skeleton className="size-7" />
              </ClerkLoading>
              <ClerkLoaded>
                <span className="inline-flex animate-content-in motion-reduce:animate-none">
                  <UserButton />
                </span>
              </ClerkLoaded>
            </Show>
          </Suspense>
          <MobileNav />
        </div>
      </div>
    </motion.header>
  );
}
