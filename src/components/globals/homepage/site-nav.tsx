"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { cn } from "cn";
import { isGroup, mainNav, type NavLink } from "./nav";

const TRIGGER =
  "h-9 gap-1.5 rounded-none bg-transparent px-3 font-normal text-foreground/75 hover:bg-foreground/[0.04] hover:text-foreground data-popup-open:bg-foreground/[0.04] data-popup-open:text-foreground [&>svg:first-child]:size-4 [&>svg:first-child]:text-foreground/45";

function MenuLink({ link }: { link: NavLink }) {
  const Icon = link.icon;
  return (
    <li>
      <NavigationMenuLink
        render={<Link href={link.href} />}
        className="group/link items-start gap-3 rounded-none px-3 py-2.5"
      >
        {Icon && (
          <span className="grid size-9 shrink-0 place-items-center border bg-background text-foreground/70 transition-colors group-hover/link:border-primary/30 group-hover/link:text-primary">
            <Icon aria-hidden className="size-4" />
          </span>
        )}
        <span className="grid gap-0.5">
          <span className="font-medium">{link.label}</span>
          {link.description && (
            <span className="text-xs leading-snug text-foreground/55">
              {link.description}
            </span>
          )}
        </span>
      </NavigationMenuLink>
    </li>
  );
}

/** The desktop header menu: groups open a panel, the rest are links. */
export function SiteNav() {
  return (
    <NavigationMenu aria-label="Main" className="hidden lg:flex">
      <NavigationMenuList className="gap-0.5">
        {mainNav.map((entry) => {
          const Icon = entry.icon;
          return isGroup(entry) ? (
            <NavigationMenuItem key={entry.label}>
              <NavigationMenuTrigger className={TRIGGER}>
                {Icon && <Icon aria-hidden />}
                {entry.label}
              </NavigationMenuTrigger>
              <NavigationMenuContent className="rounded-none">
                <ul
                  className={cn(
                    "grid gap-0.5 p-1.5",
                    entry.items.length > 5
                      ? "w-[34rem] grid-cols-2"
                      : "w-[24rem]",
                  )}
                >
                  {entry.items.map((link) => (
                    <MenuLink key={link.href} link={link} />
                  ))}
                </ul>
                {entry.all && (
                  <div className="border-t p-1.5">
                    <NavigationMenuLink
                      render={<Link href={entry.all.href} />}
                      className="group justify-between rounded-none px-3 py-2.5 font-medium text-primary"
                    >
                      {entry.all.label}
                      <ArrowRightIcon
                        aria-hidden
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </NavigationMenuLink>
                  </div>
                )}
              </NavigationMenuContent>
            </NavigationMenuItem>
          ) : (
            <NavigationMenuItem key={entry.href}>
              <NavigationMenuLink
                render={<Link href={entry.href} />}
                className={cn(navigationMenuTriggerStyle(), TRIGGER)}
              >
                {Icon && <Icon aria-hidden />}
                {entry.label}
              </NavigationMenuLink>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
