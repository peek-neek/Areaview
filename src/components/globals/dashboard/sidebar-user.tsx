"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import {
  ChevronsUpDownIcon,
  CreditCardIcon,
  HeadphonesIcon,
  LayoutGridIcon,
  LogOutIcon,
  MoonIcon,
  SunIcon,
  TargetIcon,
  UserCogIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { THEMES } from "@/components/globals/mode-toggle";
import { PrioritiesDialog } from "@/components/globals/report/fit-score";
import { HelpDialog } from "./help-dialog";
import { useReveal } from "@/hooks/use-presence-open";
import { useSoundsEnabled } from "@/hooks/use-sounds-enabled";
import { setSoundsEnabled } from "@/lib/sounds";
import {
  setAmenityTiles,
  useAmenityTiles,
} from "@/components/globals/report/shortcuts-pref";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/**
 * The signed-in agent in the sidebar footer: avatar, name and email, with a
 * menu for account settings and sign out. Collapsed sidebar: avatar only.
 *
 * Clerk loads in the browser (the sidebar is in the prerendered shell), so
 * until it's ready a skeleton of exactly the same size holds the row.
 */
export function SidebarUser() {
  const { isLoaded, user } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const [helpOpen, setHelpOpen] = useState(false);
  const [prioritiesOpen, setPrioritiesOpen] = useState(false);
  const { isMobile } = useSidebar();
  const reveal = useReveal(!isLoaded || !user);
  const sounds = useSoundsEnabled();
  const amenityTiles = useAmenityTiles();

  if (!isLoaded || !user) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            disabled
            aria-label="Loading your account"
            className="disabled:opacity-100"
          >
            <Skeleton className="size-8 shrink-0" />
            <span className="grid flex-1 gap-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-36" />
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  const name =
    user.fullName ??
    user.username ??
    user.primaryEmailAddress?.emailAddress ??
    "Your account";
  const email = user.primaryEmailAddress?.emailAddress ?? "";
  const avatar = (
    <Avatar className="size-8 shrink-0 rounded-none">
      <AvatarImage src={user.imageUrl} alt="" className="rounded-none" />
      <AvatarFallback className="rounded-none text-xs">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <SidebarMenu className={reveal}>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={name}
                className="data-popup-open:bg-sidebar-accent"
              />
            }
          >
            {avatar}
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">{name}</span>
              <span className="truncate text-xs text-foreground/55">
                {email}
              </span>
            </span>
            <ChevronsUpDownIcon aria-hidden className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={8}
            className="min-w-56"
          >
            <div className="flex items-center gap-2 px-2 py-1.5">
              {avatar}
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="truncate text-sm font-medium">{name}</span>
                <span className="truncate text-xs text-foreground/55">
                  {email}
                </span>
              </span>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openUserProfile()}>
              <UserCogIcon />
              Manage account
            </DropdownMenuItem>
            {/* Plain <a>: the route creates a Stripe session, so no prefetch. */}
            <DropdownMenuItem render={<a href="/billing/portal" />}>
              <CreditCardIcon />
              Billing
            </DropdownMenuItem>
            {/* The report header's "Within 15 min" amenity tiles: on until
                turned off, saved in this browser (report/shortcuts-pref).
                Like Sounds below, the row is the toggle and the switch
                shows its state. */}
            <DropdownMenuCheckboxItem
              checked={amenityTiles}
              onCheckedChange={(on) => setAmenityTiles(on)}
              closeOnClick={false}
              className="pr-2 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
            >
              <LayoutGridIcon />
              Amenity tiles
              <Switch
                checked={amenityTiles}
                size="sm"
                tabIndex={-1}
                aria-hidden
                className="pointer-events-none ml-auto"
              />
            </DropdownMenuCheckboxItem>
            {/* What matters to them: weighs every analysis's fit score
                (saved on their account, so on every device). */}
            <DropdownMenuItem onClick={() => setPrioritiesOpen(true)}>
              <TargetIcon />
              Your priorities
            </DropdownMenuItem>
            {/* Notification sounds: saved in this browser (lib/sounds). The
                row is the toggle; the switch shows its state instead of the
                usual check. */}
            <DropdownMenuCheckboxItem
              checked={sounds}
              onCheckedChange={(on) => setSoundsEnabled(on)}
              closeOnClick={false}
              className="pr-2 [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
            >
              {sounds ? <Volume2Icon /> : <VolumeXIcon />}
              Sounds
              <Switch
                checked={sounds}
                size="sm"
                tabIndex={-1}
                aria-hidden
                className="pointer-events-none ml-auto"
              />
            </DropdownMenuCheckboxItem>
            {/* Light / dark / system. */}
            <ThemeSubmenu />
            {/* Bug reports, ideas and questions, emailed to us. */}
            <DropdownMenuItem onClick={() => setHelpOpen(true)}>
              <HeadphonesIcon />
              Help & feedback
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => void signOut({ redirectUrl: "/" })}
            >
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Outside the menu, so it stays open once the menu closes. */}
        <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
        <PrioritiesDialog
          key={prioritiesOpen ? "open" : "closed"}
          open={prioritiesOpen}
          onOpenChange={setPrioritiesOpen}
        />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** "Theme ›" with Light / Dark / System (the menu only opens after hydration). */
function ThemeSubmenu() {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block" />
        Theme
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-36">
        <DropdownMenuRadioGroup
          value={theme ?? "system"}
          onValueChange={(value) => setTheme(value as string)}
        >
          {THEMES.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} closeOnClick>
              <Icon aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
