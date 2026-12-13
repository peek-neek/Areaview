import { z } from "zod";

// Open houses the agent (or a buyer) records on a home: shown in the home's
// details and on its share page, each with an "add to calendar" link. Times
// are the home's local time, stored as typed ("2026-12-20", "14:00").

export const MAX_OPEN_HOUSES = 4;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const openHouseSchema = z
  .object({
    date: z.string().regex(DATE, "Pick a date"),
    start: z.string().regex(TIME, "Pick a start time"),
    end: z.string().regex(TIME, "Pick an end time"),
  })
  .refine((s) => s.end > s.start, { message: "End after it starts", path: ["end"] });
export type OpenHouse = z.infer<typeof openHouseSchema>;

/** Today in the visitor's own clock, as "YYYY-MM-DD". */
export function localToday(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The ones still to come (today's included), soonest first. */
export function upcomingOpenHouses(list: readonly OpenHouse[] | null | undefined, today = localToday()) {
  return (list ?? [])
    .filter((s) => s.date >= today)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

/** "14:00" → "2 PM", "14:30" → "2:30 PM". */
export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

/** "2026-12-20" → "Sat, Dec 20" (no time zone shift: the date as typed). */
export function formatDay(date: string) {
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, mo - 1, d)).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "2 PM – 4 PM", or "10 – 11:30 AM" when both are in the morning. */
export function formatTimeRange(slot: Pick<OpenHouse, "start" | "end">) {
  const start = formatTime(slot.start);
  const end = formatTime(slot.end);
  const sameHalf = start.slice(-2) === end.slice(-2);
  return `${sameHalf ? start.slice(0, -3) : start} – ${end}`;
}

/** "Sat, Dec 20, 2 – 4 PM". */
export const formatOpenHouse = (slot: OpenHouse) => `${formatDay(slot.date)}, ${formatTimeRange(slot)}`;

/** "2026-12-20" + "14:00" → "20261220T140000" (floating: the home's local time). */
const stamp = (date: string, time: string) => `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;

/** Escapes text for an iCalendar field. */
const icsText = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);

export type CalendarEvent = {
  slot: OpenHouse;
  address: string;
  /** Where to read more (the share page or the listing). */
  url?: string | null;
  details?: string;
};

const title = (address: string) => `Open house: ${address.split(",")[0]}`;

/** An .ics file for Apple Calendar, Outlook and most other calendars. */
export function openHouseIcs({ slot, address, url, details }: CalendarEvent, now = new Date()) {
  const created = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const description = [details, url].filter(Boolean).join("\n\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Areaview//Open house//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${stamp(slot.date, slot.start)}-${encodeURIComponent(address).slice(0, 60)}@areaview`,
    `DTSTAMP:${created}`,
    `DTSTART:${stamp(slot.date, slot.start)}`,
    `DTEND:${stamp(slot.date, slot.end)}`,
    `SUMMARY:${icsText(title(address))}`,
    `LOCATION:${icsText(address)}`,
    ...(description ? [`DESCRIPTION:${icsText(description)}`] : []),
    ...(url ? [`URL:${url}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Google Calendar's "new event" page, prefilled. */
export function googleCalendarUrl({ slot, address, url, details }: CalendarEvent) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title(address),
    dates: `${stamp(slot.date, slot.start)}/${stamp(slot.date, slot.end)}`,
    location: address,
    details: [details, url].filter(Boolean).join("\n\n"),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
