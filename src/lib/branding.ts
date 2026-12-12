import { MapPinHouseIcon } from "@hugeicons/core-free-icons";
import { z } from "zod";

// Shared (server, client, PDF and the Remotion composition): whose branding a
// PDF or video carries. Pro agents get their own; everyone else Areaview's.

/**
 * The agent's details as they type them (all optional, trimmed). Kept
 * small on purpose: it's a footer line, so brokerage and contacts only.
 */
export const agentBrandingInputSchema = z.object({
  brokerage: z.string().trim().max(120),
  phone: z.string().trim().max(40),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]),
  website: z.string().trim().max(120),
});
export type AgentBrandingInput = z.infer<typeof agentBrandingInputSchema>;

export const EMPTY_AGENT_BRANDING: AgentBrandingInput = {
  brokerage: "",
  phone: "",
  email: "",
  website: "",
};

/** Logo or headshot: PNG or JPEG (what the PDF renderer can embed). */
export const LOGO_TYPES = ["image/png", "image/jpeg"] as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** What a PDF or video actually shows. `logoSrc` is a URL, null for none. */
export type Branding =
  | { kind: "areaview" }
  | ({ kind: "agent"; logoSrc: string | null } & AgentBrandingInput);

/**
 * Areaview's mark: Hugeicons' "map pin house" (a property at an address).
 * The one source for the site logo, favicon, OG image, PDF and video. To
 * change the mark, swap this import for another `@hugeicons/core-free-icons`
 * icon made only of `<path>`s (all of the stroke-rounded set are).
 */
export const AREAVIEW_MARK = MapPinHouseIcon;

/**
 * Which of the mark's paths are the house (by position in the icon data):
 * MapPinHouse is [pin dot, house, house door, pin outline]. Update this if
 * the icon above changes.
 */
const HOUSE_PATHS = new Set([1, 2]);

export const AREAVIEW = {
  name: "Areaview",
  tagline: "AI property analysis for real estate agents",
  /** Brand red (the light theme's --primary), paper and ink, as hex. */
  colors: { primary: "#d10001", paper: "#f6f5f4", ink: "#161614" },
  /**
   * The mark as stroked paths on a 24×24 viewBox, for every renderer (site,
   * PDF, video, OG/icon images). Two tones: the pin in brand red, the house
   * in ink (on the site, the text colour). Draw each with fill="none", round
   * caps and joins and `markStrokeWidth`.
   */
  markPaths: AREAVIEW_MARK.map(([, attrs], i) => ({
    d: String(attrs.d),
    tone: HOUSE_PATHS.has(i) ? ("house" as const) : ("pin" as const),
  })),
  markStrokeWidth: 1.5,
  /**
   * The AI mark (chat and generate buttons): the same mark with the pin's
   * dot (path 0) swapped for this filled lightning bolt, in the pin's red.
   * Draw it with a thin stroke of the same colour (0.6) and round joins.
   */
  aiBoltPath: "M11.2 5.2 L7 10.9 H9.8 L8.8 14.8 L13 9.1 H10.2 Z",
} as const;

/** Enough to sign off with: the brokerage's name. */
export const hasAgentIdentity = (b: Pick<AgentBrandingInput, "brokerage">) =>
  Boolean(b.brokerage.trim());

/** Contact lines in display order, empty ones dropped. */
export const contactLines = (b: AgentBrandingInput) =>
  [b.phone, b.email, b.website].filter((x) => x.trim() !== "");

/**
 * Stable key for what the branding looks like: a video export is redone
 * when it changes (FNV-1a). Pass a stable `logoSrc` (the stored pathname),
 * not a signed URL that changes on every call.
 */
export function brandingKey(branding: Branding) {
  const text = JSON.stringify(
    branding.kind === "areaview"
      ? ["areaview"]
      : [
          branding.brokerage,
          branding.phone,
          branding.email,
          branding.website,
          branding.logoSrc,
        ],
  );
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
