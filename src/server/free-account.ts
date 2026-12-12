// Guards Basic's free analyses: each one costs real Google and AI money, so
// they need a verified, real inbox, and one inbox gets them once however
// many accounts it signs up.
import { createHash } from "node:crypto";
import { clerkClient } from "@clerk/nextjs/server";
import { TRPCError } from "@trpc/server";
import { db } from "@/server/db";
import { BILLING_ERRORS } from "@/lib/billing";
import { BASIC_LIMITS } from "@/lib/plan-limits";
import { isDisposableEmail } from "./lead-checks";

/** UsageEvent kind for a free analysis, logged against the inbox. */
const FREE_ANALYSIS = "free-analysis";

/**
 * The inbox an address delivers to: case, "+tags" and Gmail's dots don't
 * make a new inbox (jane.doe+2@gmail.com is janedoe@gmail.com).
 */
export function inboxOf(email: string): string | null {
  const [local, domain, extra] = email.trim().toLowerCase().split("@");
  if (!local || !domain || extra !== undefined) return null;
  const gmail = domain === "gmail.com" || domain === "googlemail.com";
  const name = local.split("+")[0];
  if (!name) return null;
  return gmail ? `${name.replaceAll(".", "")}@gmail.com` : `${name}@${domain}`;
}

/**
 * The key free analyses are counted under for an inbox. A hash, so the
 * usage table never holds the address itself.
 */
export function inboxKey(email: string): string | null {
  const inbox = inboxOf(email);
  return inbox ? `inbox:${createHash("sha256").update(inbox).digest("hex")}` : null;
}

/**
 * Refuses a free analysis when the account's email isn't verified, is a
 * throwaway inbox, or its inbox has used Basic's free analyses on any
 * account (`needed`: how many new analyses are about to start). Returns the
 * inbox key to log each analysis under (recordFreeAnalysis), or null when
 * Clerk couldn't be reached: a Clerk outage mustn't stop real users.
 */
export async function assertFreeAccount(userId: string, needed = 1): Promise<string | null> {
  let email: string | null;
  let verified: boolean;
  try {
    const user = await (await clerkClient()).users.getUser(userId);
    const primary = user.primaryEmailAddress;
    email = primary?.emailAddress ?? null;
    verified = primary?.verification?.status === "verified";
  } catch (error) {
    console.warn("[free-account] couldn't read the user from Clerk", { userId, error });
    return null;
  }
  if (!email || !verified) {
    throw new TRPCError({ code: "FORBIDDEN", message: BILLING_ERRORS.verifyEmail });
  }
  if (isDisposableEmail(email)) {
    throw new TRPCError({ code: "FORBIDDEN", message: BILLING_ERRORS.disposableEmail });
  }
  const key = inboxKey(email);
  if (!key) return null;
  const used = await db.usageEvent.count({ where: { userId: key, kind: FREE_ANALYSIS } });
  if (used + needed > BASIC_LIMITS.reports) {
    console.warn("[free-account] inbox already used its free analyses", { userId });
    throw new TRPCError({ code: "FORBIDDEN", message: BILLING_ERRORS.inboxUsed });
  }
  return key;
}

/** Logs a started free analysis against its inbox. */
export async function recordFreeAnalysis(key: string | null) {
  if (key) await db.usageEvent.create({ data: { userId: key, kind: FREE_ANALYSIS } });
}
