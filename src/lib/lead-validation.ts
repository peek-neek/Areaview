import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

// Checks for the lead form on shared reports, shared by the browser (inline
// errors) and the server (the real gate). The throwaway-email list and the
// mail-server lookup are server-only: see src/server/lead-checks.ts.

export const LEAD_CHANNELS = ["sms", "email"] as const;
export type LeadChannel = (typeof LEAD_CHANNELS)[number];

/**
 * A Canadian or US number as E.164 (+14165550123), or null. Rejects
 * 555-0100 to 555-0199 (reserved for fiction) and one digit repeated.
 */
export function normalizePhone(raw: string): string | null {
  const parsed = parsePhoneNumberFromString(raw.trim(), "CA");
  if (!parsed?.isValid() || (parsed.country !== "CA" && parsed.country !== "US")) {
    return null;
  }
  const national = parsed.nationalNumber; // 10 digits
  // NANP: area code and exchange can't start with 0 or 1.
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(national)) return null;
  if (/^(\d)\1{9}$/.test(national)) return null;
  if (/^55501\d\d$/.test(national.slice(3))) return null;
  return parsed.number;
}

const JUNK_NAMES = new Set([
  "asdf",
  "asdfg",
  "qwer",
  "qwerty",
  "test",
  "testing",
  "abc",
  "abcd",
  "xxx",
  "none",
  "na",
  "n/a",
  "name",
  "fake",
]);

/** At least two letters, and not keyboard mashing or a placeholder. */
export function isPlausibleName(name: string): boolean {
  const trimmed = name.trim();
  const letters = trimmed.match(/\p{L}/gu) ?? [];
  if (letters.length < 2) return false;
  const lower = trimmed.toLowerCase();
  if (JUNK_NAMES.has(lower)) return false;
  // One letter repeated: "aaaa".
  if (/^(\p{L})\1+$/u.test(lower)) return false;
  return true;
}

export const TOUR_TIMES_MAX = 200;
export const TOUR_MESSAGE_MAX = 1000;

export const leadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .max(120)
    .refine(isPlausibleName, "Enter your full name."),
  email: z.string().trim().toLowerCase().max(200).email("Enter a valid email."),
  phone: z
    .string()
    .max(40)
    .transform((raw, ctx) => {
      const phone = normalizePhone(raw);
      if (!phone) {
        ctx.addIssue({ code: "custom", message: "Enter a valid Canadian or US phone number." });
        return z.NEVER;
      }
      return phone;
    }),
  channel: z.enum(LEAD_CHANNELS),
  consent: z.literal(true, { message: "Please agree to be contacted." }),
  /** "Request a tour": when suits them and anything to add, both optional. */
  tour: z
    .object({
      times: z.string().trim().max(TOUR_TIMES_MAX, "Keep it shorter."),
      message: z.string().trim().max(TOUR_MESSAGE_MAX, "Keep it shorter."),
    })
    .optional(),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.literal("").optional(),
});
export type LeadInput = z.infer<typeof leadInputSchema>;

/** "jane@gmail.com" → "j•••@gmail.com". */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
}

/** "+14162040199" → "•••-•••-0199". */
export const maskPhone = (e164: string) => `•••-•••-${e164.slice(-4)}`;
