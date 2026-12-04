import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// One-time email codes for leads: 6 digits, stored only as a hash.

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
/** Per rolling hour. */
export const MAX_CODES_PER_TARGET = 3;
export const MAX_CODES_PER_IP = 10;
/** How long a verified lead's PDF link works. */
export const DOWNLOAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const newCode = () => randomInt(0, 1_000_000).toString().padStart(6, "0");

/** Salted with the lead, so equal codes for two leads hash differently. */
export const hashCode = (leadId: string, code: string) =>
  createHash("sha256").update(`${leadId}:${code}`).digest("hex");

export function codeMatches(leadId: string, code: string, stored: string) {
  const a = Buffer.from(hashCode(leadId, code.trim()), "hex");
  const b = Buffer.from(stored, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 128 random bits for the PDF link. */
export const newDownloadToken = () => randomBytes(16).toString("base64url");
