"use client";

import { CalendarCheckIcon, CalendarPlusIcon, DoorOpenIcon } from "lucide-react";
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
  typeof window !== "undefined" && window.location.pathname.startsWith("/share/")
    ? window.location.href.split("#")[0]
    : null;

/** Downloads the .ics file (Apple Calendar, Outlook and the rest open it). */
function downloadIcs(event: CalendarEvent) {
  const blob = new Blob([openHouseIcs(event)], { type: "text/calendar;charset=utf-8" });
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
        render={<Button variant="outline" size={size} className={cn("shrink-0", className)} />}
        // Counted in the agent's analytics, like the contact buttons.
        data-track="calendar"
      >
        <CalendarPlusIcon data-icon="inline-start" aria-hidden />
        Add to calendar
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem
          render={<a href={googleCalendarUrl(event())} target="_blank" rel="noopener noreferrer" />}
        >
          Google Calendar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => downloadIcs(event())}>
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
        <li key={`${slot.date}-${slot.start}`} className="flex items-center gap-3">
          <CalendarCheckIcon aria-hidden className="size-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 text-sm">
            <span className="font-medium">{formatDay(slot.date)}</span>
            <span className="text-foreground/60">, {formatTimeRange(slot)}</span>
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
export function OpenHouseFact({ slots, address }: { slots: OpenHouse[]; address: string }) {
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
          {slots.length > 1 && <span className="text-foreground/55">+{slots.length - 1}</span>}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          <PopoverHeader>
            <PopoverTitle>{slots.length > 1 ? "Open houses" : "Open house"}</PopoverTitle>
            <PopoverDescription>Drop in, no appointment needed.</PopoverDescription>
          </PopoverHeader>
          <OpenHouseList slots={slots} address={address} />
        </PopoverContent>
      </Popover>
    </li>
  );
}
