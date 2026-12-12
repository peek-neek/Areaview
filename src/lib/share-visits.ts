// Visits to shared reports, for the agent's analytics: where a visitor came
// from and on what device, worked out from what the browser sends. Shared by
// the tracking routes and the analytics page.

/** Where a visit came from, in the order the analytics lists them. */
export const VISIT_SOURCES = [
  { id: "direct", label: "Direct or text message" },
  { id: "email", label: "Email" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
  { id: "search", label: "Search engines" },
  { id: "other", label: "Other websites" },
] as const;
export type VisitSource = (typeof VISIT_SOURCES)[number]["id"];

export const VISIT_DEVICES = [
  { id: "mobile", label: "Phone" },
  { id: "desktop", label: "Computer" },
  { id: "tablet", label: "Tablet" },
] as const;
export type VisitDevice = (typeof VISIT_DEVICES)[number]["id"];

/** The anonymous visitor id cookie (random; set by the visit route). */
export const VISITOR_COOKIE = "areaview_vid";
/** A reload or return within this long continues the same visit. */
export const VISIT_RESUME_MS = 30 * 60_000;
/** One visit's time on screen stops counting here (a tab left open). */
export const MAX_VISIT_SECONDS = 4 * 3600;
/** A visit this long or longer counts as engaged. */
export const ENGAGED_SECONDS = 30;

// Checked in order: mail before search, so Gmail isn't "Google search".
const HOSTS: [RegExp, VisitSource][] = [
  [/(^|\.)(mail\.google|outlook\.(live|office|office365)|mail\.yahoo|mail\.aol|mail\.proton|proton|icloud|webmail|mail)\./, "email"],
  [/(^|\.)(facebook|fb|messenger)\.(com|me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|brave)\.[a-z.]+$/, "search"],
];

// utm_source / src values an agent might add to a link they post.
const TAGS: [RegExp, VisitSource][] = [
  [/mail|newsletter/, "email"],
  [/^(fb|facebook|meta|messenger)/, "facebook"],
  [/^(ig|insta)/, "instagram"],
  [/^(wa|whatsapp)/, "whatsapp"],
  [/linkedin/, "linkedin"],
  [/^(x|twitter)$/, "x"],
  [/google|bing|search/, "search"],
  [/^(sms|text|imessage|direct|qr)/, "direct"],
];

/**
 * Where a visit came from: a tag on the link (utm_source or src) when there
 * is one, else the referring site. Text messages and most chat apps send no
 * referrer, so they count as direct, like a typed or pasted link.
 */
export function visitSource(
  referrer: string | null | undefined,
  tag: string | null | undefined,
  ownHost?: string | null,
): VisitSource {
  const t = tag?.trim().toLowerCase();
  if (t) return TAGS.find(([re]) => re.test(t))?.[1] ?? "other";
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host || (ownHost && host === ownHost.toLowerCase().replace(/^www\./, ""))) return "direct";
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? "other";
}

/** Phone, tablet or computer, from the user agent. */
export function visitDevice(userAgent: string | null | undefined): VisitDevice {
  const ua = userAgent ?? "";
  if (/iPad|Tablet|PlayBook|Silk|Kindle|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android|Windows Phone|BlackBerry/i.test(ua)) return "mobile";
  return "desktop";
}

/** Crawlers and link previewers (they rarely run the tracker, but some do). */
export const isBotAgent = (userAgent: string | null | undefined) =>
  !userAgent ||
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch/i.test(
    userAgent,
  );
