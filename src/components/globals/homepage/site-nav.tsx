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

/** In-page anchors stay plain links; pages go through next/link. */
const linkFor = (href: string) =>
  href.includes("#") ? <a href={href} /> : <Link href={href} />;

const TRIGGER = "h-9 bg-transparent px-3 font-normal text-foreground/80 hover:text-foreground";

function MenuLink({ link }: { link: NavLink }) {
  return (
    <li>
      <NavigationMenuLink
        render={linkFor(link.href)}
        className="flex-col items-start gap-0.5 px-3 py-2.5"
      >
        <span className="font-medium">{link.label}</span>
        {link.description && (
          <span className="text-xs leading-snug text-foreground/60">
            {link.description}
          </span>
        )}
      </NavigationMenuLink>
    </li>
  );
}

/** The desktop header menu: groups open a panel, the rest are links. */
export function SiteNav() {
  return (
    <NavigationMenu aria-label="Main" className="hidden lg:flex">
      <NavigationMenuList className="gap-1">
        {mainNav.map((entry) =>
          isGroup(entry) ? (
            <NavigationMenuItem key={entry.label}>
              <NavigationMenuTrigger className={TRIGGER}>
                {entry.label}
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul
                  className={cn(
                    "grid gap-0.5 p-1",
                    entry.items.length > 5
                      ? "w-[30rem] grid-cols-2"
                      : "w-[22rem]",
                  )}
                >
                  {entry.items.map((link) => (
                    <MenuLink key={link.href} link={link} />
                  ))}
                </ul>
                {entry.all && (
                  <div className="border-t p-1">
                    <NavigationMenuLink
                      render={linkFor(entry.all.href)}
                      className="group justify-between px-3 py-2.5 font-medium text-primary"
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
                render={linkFor(entry.href)}
                className={cn(navigationMenuTriggerStyle(), TRIGGER)}
              >
                {entry.label}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ),
        )}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
