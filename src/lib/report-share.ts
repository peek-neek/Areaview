import { z } from "zod";

// Shared (proxy, server and client): share-link settings and the cookie
// that remembers which share links this browser has opened.

export const SHARE_ACCESS = ["anyone", "restricted"] as const;
export type ShareAccess = (typeof SHARE_ACCESS)[number];

/** Most people a restricted link can be shared with. */
export const MAX_SHARE_EMAILS = 50;

/**
 * Tabs a share link can include, in the order the buyer sees them (the
 * share page and the share dialog). Marketing, Playbook and Video are the
 * agent's own tools and are never shared.
 *
 * Ordered for a buyer: the first impression, then the life they'd have
 * there (what's nearby, who lives there), then their must-haves (schools,
 * the commute), reassurance (safety), why it's a sound buy (upside), and
 * the price question last, once the home's value has been made.
 */
export const SHAREABLE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "amenities", label: "Amenities" },
  { id: "neighbourhood", label: "Neighbourhood" },
  { id: "schools", label: "Schools" },
  { id: "commute", label: "Commute" },
  { id: "safety", label: "Safety" },
  { id: "upside", label: "Upside" },
  { id: "calculators", label: "Calculators" },
] as const;
export type ShareableTab = (typeof SHAREABLE_TABS)[number]["id"];
export const ALL_SHAREABLE_TABS: ShareableTab[] = SHAREABLE_TABS.map((t) => t.id);

/**
 * The report data each shared tab needs (section keys). A shared view gets
 * only the data of its tabs; everything else, and every section not listed
 * here (notes, marketing, playbook, video…), stays out.
 */
export const SHARED_TAB_SECTIONS: Record<ShareableTab, readonly string[]> = {
  overview: ["insights"],
  amenities: ["amenities"],
  commute: ["commute"],
  schools: ["schools"],
  safety: ["safety"],
  neighbourhood: ["demographics"],
  upside: ["upside"],
  // Starts from the list price in the home details (the listing).
  calculators: [],
};
/** Shown whatever the tabs: the home's details in the header. */
export const ALWAYS_SHARED_SECTIONS = ["listing"] as const;

/** Longest listing link a share accepts. */
export const MAX_LISTING_URL = 2000;

/**
 * The listing link as typed, ready to store: "realtor.ca/x" gets https://,
 * empty is null (the address opens Google Maps), and anything that isn't a
 * web page (another scheme, no domain) is undefined: invalid.
 */
export function normalizeListingUrl(value: string): string | null | undefined {
  const typed = value.trim();
  if (!typed) return null;
  if (typed.length > MAX_LISTING_URL) return undefined;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    if (!url.hostname.includes(".")) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export const shareSettingsSchema = z.object({
  access: z.enum(SHARE_ACCESS),
  emails: z.array(z.string().trim().toLowerCase().email().max(120)).max(MAX_SHARE_EMAILS),
  tabs: z
    .array(z.enum(ALL_SHAREABLE_TABS as [ShareableTab, ...ShareableTab[]]))
    .min(1, "Choose at least one tab to share."),
  /** Left out: the saved link stays as it is. */
  listingUrl: z
    .string()
    .transform((value, ctx) => {
      const url = normalizeListingUrl(value);
      if (url === undefined) {
        ctx.addIssue({ code: "custom", message: "Enter the listing's web address." });
        return z.NEVER;
      }
      return url;
    })
    .optional(),
});

/**
 * Tokens of the share links this browser opened (set by the proxy on
 * /share/{token}). Photo, map and voiceover requests carry it, so a shared
 * page loads them like the owner's page; each request re-checks access.
 */
export const SHARE_COOKIE = "report_shares";

/** Most share links remembered at once (oldest dropped first). */
const MAX_REMEMBERED = 20;

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export const isShareToken = (value: string) => TOKEN.test(value);

export function parseShareCookie(value: string | undefined): string[] {
  return (value ?? "").split(".").filter(isShareToken);
}

/** The cookie value with `token` added (most recent last, deduplicated). */
export function addShareToken(value: string | undefined, token: string) {
  const tokens = parseShareCookie(value).filter((t) => t !== token);
  return [...tokens, token].slice(-MAX_REMEMBERED).join(".");
}

/**
 * On a link that collects leads (a Pro agent's), the tabs anyone with the
 * link sees. The rest of the shared tabs stay locked (and their data stays
 * on the server) until the visitor confirms their email or phone.
 */
export const PREVIEW_TABS: readonly ShareableTab[] = ["overview", "calculators"];

/**
 * Share links this browser unlocked: `token~downloadToken` pairs. The
 * download token is the confirmed lead's secret; each request checks it
 * still belongs to a confirmed lead on that report.
 */
export const UNLOCK_COOKIE = "report_unlocks";

const DOWNLOAD_TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export function parseUnlockCookie(value: string | undefined): Map<string, string> {
  const pairs = (value ?? "").split(".").map((pair) => pair.split("~"));
  return new Map(
    pairs.filter(
      (p): p is [string, string] =>
        p.length === 2 && isShareToken(p[0]!) && DOWNLOAD_TOKEN.test(p[1]!),
    ),
  );
}

/** The cookie value with `token` unlocked (most recent last). */
export function addUnlock(value: string | undefined, token: string, downloadToken: string) {
  const unlocks = parseUnlockCookie(value);
  unlocks.delete(token);
  unlocks.set(token, downloadToken);
  return [...unlocks]
    .slice(-MAX_REMEMBERED)
    .map(([t, d]) => `${t}~${d}`)
    .join(".");
}

/** The page a share link opens. */
export const sharePath = (token: string) => `/share/${token}`;
