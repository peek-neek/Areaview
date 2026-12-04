import "server-only";
import { checkBotId } from "botid/server";
import type { LeadErrorCode } from "./leads";

// Shared by the lead form's route handlers (public: visitors aren't signed in).

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Response body for errors: a message to show, and which field it's about. */
export const fail = (status: number, error: string, code: string, field?: string) =>
  json({ error, code, field }, status);

const STATUS: Record<LeadErrorCode, number> = {
  invalid_email: 400,
  wrong_code: 400,
  expired: 400,
  too_many_attempts: 429,
  rate_limited: 429,
  not_found: 404,
  channel_unavailable: 503,
  send_failed: 502,
};
export const statusFor = (code: LeadErrorCode) => STATUS[code];

/** The visitor's IP (Vercel puts the client first in x-forwarded-for). */
export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  request.headers.get("x-real-ip") ||
  null;

/** Vercel BotID: true when the request comes from a bot. Off in development. */
export async function isBot() {
  try {
    return (await checkBotId()).isBot;
  } catch (error) {
    // BotID unavailable must not block real visitors; rate limits still apply.
    console.warn("[leads] BotID check failed", error);
    return false;
  }
}
