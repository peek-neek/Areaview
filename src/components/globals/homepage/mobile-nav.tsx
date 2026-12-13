"use client";

import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowRightIcon, ArrowUpRightIcon, MenuIcon } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { isGroup, mainNav } from "./nav";
import { Logo } from "./logo";
import { easeOutExpo } from "./motion-presets";

/** Client-side navigation for pages and /#anchors alike (no reload). */
const linkFor = (href: string, onClick: () => void) => (
  <Link href={href} onClick={onClick} />
);

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-10 bg-card lg:hidden"
          />
        }
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="right"
        finalFocus={false}
        className="w-[min(22rem,88vw)] gap-0 bg-background p-0"
      >
        <SheetHeader className="h-20 justify-center px-6">
          <Logo />
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">
            Jump to a section of the page or sign in
          </SheetDescription>
        </SheetHeader>
        <Separator />

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-6">
          <Accordion className="space-y-1">
            {mainNav.map((entry, i) => (
              <motion.div
                key={isGroup(entry) ? entry.label : entry.href}
                initial={{ opacity: 0 }}
                animate={open ? { opacity: 1 } : { opacity: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.05 + i * 0.04,
                  ease: easeOutExpo,
                }}
              >
                {isGroup(entry) ? (
                  <AccordionItem value={entry.label} className="border-0">
                    <AccordionTrigger className="px-4 py-3.5 text-lg font-medium tracking-tight hover:bg-card hover:no-underline">
                      <span className="flex items-center gap-3">
                        <entry.icon
                          aria-hidden
                          className="size-5 text-foreground/45"
                        />
                        {entry.label}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-2">
                      {(entry.columns
                        ? [
                            ...entry.columns.flat(),
                            ...(entry.aside ? [entry.aside] : []),
                            ...(entry.all ? [{ label: "", items: [entry.all] }] : []),
                          ]
                        : [
                            {
                              label: "",
                              items: [...entry.items, ...(entry.all ? [entry.all] : [])],
                            },
                          ]
                      ).map((section, si) => (
                        <div key={section.label || si} className={si > 0 ? "mt-3" : undefined}>
                          {section.label && (
                            <p className="px-7 pb-1 text-[11px] font-semibold tracking-wide text-foreground/50 uppercase">
                              {section.label}
                            </p>
                          )}
                          <ul className="space-y-0.5 pl-3">
                            {section.items.map((link) => (
                              <li key={link.href}>
                                <Button
                                  variant="ghost"
                                  nativeButton={false}
                                  render={linkFor(link.href, close)}
                                  className="h-auto w-full justify-start gap-3 px-4 py-2.5 text-base font-normal text-foreground/75 hover:bg-card hover:text-foreground"
                                >
                                  {link.icon && (
                                    <link.icon
                                      aria-hidden
                                      className="size-4 text-foreground/45"
                                    />
                                  )}
                                  {link.label}
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                ) : (
                  <Button
                    variant="ghost"
                    nativeButton={false}
                    render={linkFor(entry.href, close)}
                    className="group h-auto w-full justify-between px-4 py-3.5 text-lg font-medium tracking-tight hover:bg-card"
                  >
                    <span className="flex items-center gap-3">
                      {entry.icon && (
                        <entry.icon
                          aria-hidden
                          className="size-5 text-foreground/45"
                        />
                      )}
                      {entry.label}
                    </span>
                    <ArrowUpRightIcon
                      aria-hidden
                      className="size-4 text-foreground/40 transition-colors group-hover:text-primary"
                    />
                  </Button>
                )}
              </motion.div>
            ))}
          </Accordion>
        </nav>

        <Separator />
        <SheetFooter className="mt-0 p-6">
          <Show when="signed-out">
            <SignUpButton>
              <Button className="h-12 w-full bg-foreground text-background hover:bg-primary hover:text-primary-foreground">
                Get started
              </Button>
            </SignUpButton>
            <SignInButton>
              <Button variant="outline" className="h-12 w-full bg-card">
                Sign in
              </Button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            <Button
              nativeButton={false}
              render={linkFor("/dashboard", close)}
              className="h-12 w-full bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
            >
              Go to dashboard
              <ArrowRightIcon data-icon="inline-end" aria-hidden />
            </Button>
          </Show>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
