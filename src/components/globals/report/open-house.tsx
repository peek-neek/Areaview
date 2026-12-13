"use client";

import {
  CalendarCheckIcon,
  CalendarPlusIcon,
  DoorOpenIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  type CalendarEvent,
  formatDay,
  formatOpenHouse,
  formatTimeRange,
  googleCalendarUrl,
  type OpenHouse,
  openHouseIcs,
} from "@/lib/open-house";

/** The page to come back to: a share link, never the agent's own report. */
const pageUrl = () =>
  typeof window !== "undefined" &&
  window.location.pathname.startsWith("/share/")
    ? window.location.href.split("#")[0]
    : null;

/** Google's four-colour "G" (lucide has no brand marks). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

/** Apple's logo, in the text colour (black or white with the theme). */
function AppleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="currentColor"
      className="text-foreground"
    >
      <path d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.93-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.46 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7Z" />
    </svg>
  );
}

/** Downloads the .ics file (Apple Calendar, Outlook and the rest open it). */
function downloadIcs(event: CalendarEvent) {
  const blob = new Blob([openHouseIcs(event)], {
    type: "text/calendar;charset=utf-8",
  });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `open-house-${event.slot.date}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** "Add to calendar": Google, or a file for Apple Calendar and Outlook. */
export function AddToCalendar({
  slot,
  address,
  className,
  size = "sm",
}: {
  slot: OpenHouse;
  address: string;
  className?: string;
  size?: "sm" | "xs";
}) {
  const event = (): CalendarEvent => {
    const url = pageUrl();
    return {
      slot,
      address,
      url,
      details: url ? "The neighbourhood analysis for this home:" : undefined,
    };
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size={size}
            className={cn("shrink-0", className)}
          />
        }
        // Counted in the agent's analytics, like the contact buttons.
        data-track="calendar"
      >
        <CalendarPlusIcon data-icon="inline-start" aria-hidden />
        Add to calendar
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem
          render={
            <a
              href={googleCalendarUrl(event())}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <GoogleMark />
          Google Calendar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => downloadIcs(event())}>
          <AppleMark />
          Apple Calendar or Outlook
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Each upcoming open house: its day, its hours, and "Add to calendar". */
export function OpenHouseList({
  slots,
  address,
  className,
}: {
  slots: OpenHouse[];
  address: string;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-2", className)}>
      {slots.map((slot) => (
        <li
          key={`${slot.date}-${slot.start}`}
          className="flex items-center gap-3"
        >
          <CalendarCheckIcon
            aria-hidden
            className="size-4 shrink-0 text-primary"
          />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-medium">{formatDay(slot.date)}</span>
            <span className="text-foreground/60">
              , {formatTimeRange(slot)}
            </span>
          </span>
          <AddToCalendar slot={slot} address={address} size="xs" />
        </li>
      ))}
    </ul>
  );
}

/**
 * In the line of home details: the next open house, which opens every
 * upcoming one with its calendar buttons.
 */
export function OpenHouseFact({
  slots,
  address,
}: {
  slots: OpenHouse[];
  address: string;
}) {
  const next = slots[0];
  if (!next) return null;
  return (
    <li className="flex shrink-0 items-center">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="xs"
              className="-mx-1.5 h-auto gap-1.5 px-1.5 py-0.5 text-sm font-medium text-primary hover:text-primary max-sm:mx-0 max-sm:h-7 max-sm:border max-sm:border-border max-sm:bg-card max-sm:px-2 max-sm:text-[13px] max-sm:no-underline"
            />
          }
        >
          <DoorOpenIcon aria-hidden className="size-3.5" />
          Open house {formatOpenHouse(next)}
          {slots.length > 1 && (
            <span className="text-foreground/55">+{slots.length - 1}</span>
          )}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          <PopoverHeader>
            <PopoverTitle>
              {slots.length > 1 ? "Open houses" : "Open house"}
            </PopoverTitle>
            <PopoverDescription>
              Drop in, no appointment needed.
            </PopoverDescription>
          </PopoverHeader>
          <OpenHouseList slots={slots} address={address} />
        </PopoverContent>
      </Popover>
    </li>
  );
}
