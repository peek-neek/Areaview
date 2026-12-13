import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { type LeadInput, maskEmail, maskPhone } from "@/lib/lead-validation";
import { db } from "./db";
import { EmailFailed, EmailNotConfigured, escapeHtml, sendEmail } from "./email";
import { getAgentBranding } from "./branding";
import { hasMailServer, isDisposableEmail } from "./lead-checks";
import {
  CODE_TTL_MS,
  codeMatches,
  DOWNLOAD_TTL_MS,
  hashCode,
  MAX_CODE_ATTEMPTS,
  MAX_CODES_PER_IP,
  MAX_CODES_PER_TARGET,
  newCode,
  newDownloadToken,
} from "./lead-codes";
import {
  checkSmsVerification,
  SmsFailed,
  SmsNotConfigured,
  smsConfigured,
  startSmsVerification,
} from "./twilio-verify";

// Leads from Pro agents' shared reports: a visitor proves their email or
// phone with a one-time code, then gets the report's PDF. See
// docs/superpowers/specs/2026-12-03-shared-report-leads-design.md.

export type LeadErrorCode =
  | "invalid_email"
  | "rate_limited"
  | "channel_unavailable"
  | "send_failed"
  | "not_found"
  | "wrong_code"
  | "expired"
  | "too_many_attempts";

export class LeadError extends Error {
  constructor(
    readonly code: LeadErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export const consentText = (agentName: string) =>
  `${agentName} may contact me about this property.`;

const HOUR = 60 * 60 * 1000;

/**
 * Saves (or updates) the visitor's details as a lead of this report and
 * sends them a code by their chosen channel.
 */
export async function requestLeadCode(args: {
  reportId: string;
  agentName: string;
  address: string;
  ip: string | null;
  userAgent: string | null;
  input: LeadInput;
}): Promise<{ leadId: string; sentTo: string }> {
  const { input } = args;
  if (isDisposableEmail(input.email) || !(await hasMailServer(input.email))) {
    throw new LeadError("invalid_email", "Use an email address you can receive mail at.");
  }
  if (input.channel === "sms" && !smsConfigured()) {
    throw new LeadError("channel_unavailable", "Text codes aren't available right now. Choose email instead.");
  }
  if (input.channel === "email" && !process.env.RESEND_API_KEY) {
    throw new LeadError("channel_unavailable", "Email codes aren't available right now. Choose text instead.");
  }

  const target = input.channel === "sms" ? input.phone : input.email;
  const since = new Date(Date.now() - HOUR);
  const [byTarget, byIp] = await Promise.all([
    db.leadVerification.count({ where: { target, createdAt: { gte: since } } }),
    args.ip
      ? db.leadVerification.count({ where: { ip: args.ip, createdAt: { gte: since } } })
      : 0,
  ]);
  if (byTarget >= MAX_CODES_PER_TARGET || byIp >= MAX_CODES_PER_IP) {
    throw new LeadError("rate_limited", "Too many codes requested. Try again in an hour.");
  }

  const now = new Date();
  const tour = input.tour
    ? {
        tourRequestedAt: now,
        tourTimes: input.tour.times || null,
        tourMessage: input.tour.message || null,
      }
    : {};
  const details = {
    ...tour,
    name: input.name,
    phone: input.phone,
    channel: input.channel,
    consentText: consentText(args.agentName),
    consentAt: now,
    ip: args.ip,
    userAgent: args.userAgent?.slice(0, 300) ?? null,
  };
  const lead = await db.reportLead.upsert({
    where: { reportId_email: { reportId: args.reportId, email: input.email } },
    create: { reportId: args.reportId, email: input.email, ...details },
    update: details,
  });

  const code = input.channel === "email" ? newCode() : null;
  const purpose = input.tour ? "send your tour request" : "get the analysis";
  const verification = await db.leadVerification.create({
    data: {
      leadId: lead.id,
      channel: input.channel,
      target,
      codeHash: code ? hashCode(lead.id, code) : null,
      forTour: Boolean(input.tour),
      ip: args.ip,
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    },
  });

  try {
    if (code) {
      await sendEmail({
        to: input.email,
        fromName: args.agentName,
        subject: `${code} is your code for ${args.address}`,
        text: `Your code is ${code}. Enter it to ${purpose} for ${args.address}. It expires in 10 minutes.\n\nIf you didn't ask for this, ignore this email.`,
        html: `<div style="font:15px sans-serif;color:#111"><p>Enter this code to ${purpose} for ${escapeHtml(args.address)}:</p><p style="font-size:28px;font-weight:600;letter-spacing:6px">${code}</p><p style="color:#666">It expires in 10 minutes. If you didn't ask for this, ignore this email.</p></div>`,
      });
    } else {
      await startSmsVerification(input.phone);
    }
  } catch (error) {
    // A failed send doesn't count against their hourly limit.
    await db.leadVerification.delete({ where: { id: verification.id } }).catch(() => {});
    console.error("[leads] code send failed", error);
    if (error instanceof EmailNotConfigured || error instanceof SmsNotConfigured) {
      throw new LeadError("channel_unavailable", "That option isn't available right now. Try the other one.");
    }
    if (error instanceof EmailFailed || error instanceof SmsFailed) {
      throw new LeadError("send_failed", "We couldn't send your code. Check your details and try again.");
    }
    throw error;
  }

  return {
    leadId: lead.id,
    sentTo: input.channel === "sms" ? maskPhone(input.phone) : maskEmail(input.email),
  };
}

/**
 * Checks the code from the lead's latest request. On success the channel is
 * marked verified and the lead gets a PDF download token.
 */
export async function verifyLeadCode(args: {
  reportId: string;
  leadId: string;
  code: string;
}): Promise<{ downloadToken: string; firstVerification: boolean; tourRequested: boolean }> {
  const lead = await db.reportLead.findFirst({
    where: { id: args.leadId, reportId: args.reportId },
  });
  if (!lead) throw new LeadError("not_found", "Start again: request a new code.");
  const verification = await db.leadVerification.findFirst({
    where: { leadId: lead.id, verifiedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!verification || verification.expiresAt < new Date()) {
    throw new LeadError("expired", "That code has expired. Request a new one.");
  }
  if (verification.attempts >= MAX_CODE_ATTEMPTS) {
    throw new LeadError("too_many_attempts", "Too many wrong codes. Request a new one.");
  }

  const code = args.code.replace(/\D/g, "");
  const correct =
    verification.channel === "email"
      ? Boolean(verification.codeHash) && codeMatches(lead.id, code, verification.codeHash!)
      : await checkSmsVerification(verification.target, code).catch((error) => {
          console.error("[leads] SMS check failed", error);
          throw new LeadError("send_failed", "We couldn't check your code. Try again.");
        });

  if (!correct) {
    const { attempts } = await db.leadVerification.update({
      where: { id: verification.id },
      data: { attempts: { increment: 1 } },
    });
    if (attempts >= MAX_CODE_ATTEMPTS) {
      throw new LeadError("too_many_attempts", "Too many wrong codes. Request a new one.");
    }
    throw new LeadError("wrong_code", "That code isn't right. Check it and try again.");
  }

  const now = new Date();
  await db.leadVerification.update({
    where: { id: verification.id },
    data: { verifiedAt: now },
  });
  const downloadToken = lead.downloadToken ?? newDownloadToken();
  await db.reportLead.update({
    where: { id: lead.id },
    data: {
      ...(verification.channel === "email"
        ? { emailVerifiedAt: lead.emailVerifiedAt ?? now }
        : { phoneVerifiedAt: lead.phoneVerifiedAt ?? now }),
      verifiedAt: lead.verifiedAt ?? now,
      downloadToken,
    },
  });
  return {
    downloadToken,
    firstVerification: !lead.verifiedAt,
    tourRequested: verification.forTour,
  };
}

/**
 * The lead behind a PDF link, while the link is valid (7 days from first
 * verification). `viaEmail` marks the email verified: only its owner could
 * have opened the link we emailed.
 */
export async function leadForDownload(downloadToken: string, viaEmail: boolean) {
  const lead = await db.reportLead.findUnique({ where: { downloadToken } });
  if (!lead?.verifiedAt) return null;
  if (Date.now() - lead.verifiedAt.getTime() > DOWNLOAD_TTL_MS) return null;
  if (viaEmail && !lead.emailVerifiedAt) {
    await db.reportLead.update({
      where: { id: lead.id },
      data: { emailVerifiedAt: new Date() },
    });
  }
  return lead;
}

/** The report's leads, newest first, without the visitor's IP or browser. */
export function leadsForReport(reportId: string) {
  return db.reportLead.findMany({
    where: { reportId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      channel: true,
      emailVerifiedAt: true,
      phoneVerifiedAt: true,
      verifiedAt: true,
      status: true,
      tourRequestedAt: true,
      tourTimes: true,
      tourMessage: true,
      createdAt: true,
    },
  });
}

/** Emails the visitor their PDF link (and so can verify their email too). */
export async function emailDownloadLink(args: {
  to: string;
  agentName: string;
  address: string;
  url: string;
}) {
  await sendEmail({
    to: args.to,
    fromName: args.agentName,
    subject: `Your analysis for ${args.address}`,
    text: `Here's the analysis for ${args.address}:\n${args.url}\n\nThe link works for 7 days.`,
    html: `<div style="font:15px sans-serif;color:#111"><p>Here's the analysis for ${escapeHtml(args.address)}.</p><p><a href="${escapeHtml(args.url)}">Download the PDF</a></p><p style="color:#666">The link works for 7 days.</p></div>`,
  });
}

/**
 * Tells the agent about a newly verified lead: at their branding email,
 * else their account email. Never throws.
 */
export async function notifyAgentOfLead(args: {
  leadId: string;
  ownerId: string;
  address: string;
  leadsUrl: string;
  /** They asked for a tour: said so first, with when suits them. */
  tour?: boolean;
}) {
  try {
    const lead = await db.reportLead.findUnique({ where: { id: args.leadId } });
    if (!lead) return;
    const branding = await getAgentBranding(args.ownerId);
    let to = branding?.email ?? null;
    if (!to) {
      const user = await (await clerkClient()).users.getUser(args.ownerId);
      to = user.primaryEmailAddress?.emailAddress ?? null;
    }
    if (!to) return;
    const via = lead.phoneVerifiedAt ? "text" : "email";
    const street = args.address.split(",")[0];
    const rows: [string, string][] = [
      ["Name", lead.name],
      ["Email", `${lead.email}${lead.emailVerifiedAt ? " ✓ verified" : ""}`],
      ["Phone", `${lead.phone}${lead.phoneVerifiedAt ? " ✓ verified" : ""}`],
      ["Property", args.address],
      ...(args.tour
        ? ([
            ["Tour", lead.tourTimes ?? "Any time"],
            ...(lead.tourMessage ? [["Message", lead.tourMessage] as [string, string]] : []),
          ] as [string, string][])
        : []),
    ];
    const asked = args.tour ? "asked for a tour of" : "asked for your analysis on";
    await sendEmail({
      to,
      replyTo: lead.email,
      subject: args.tour
        ? `Tour request for ${street}: ${lead.name}`
        : `New lead for ${street}: ${lead.name}`,
      text: `${lead.name} ${asked} ${args.address} and verified by ${via}.\n\n${rows
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n")}\n\nAll leads for this property: ${args.leadsUrl}`,
      html: `<div style="font:15px sans-serif;color:#111"><p><strong>${escapeHtml(lead.name)}</strong> ${asked} ${escapeHtml(args.address)} and verified by ${via}.</p><table style="border-collapse:collapse">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:2px 12px 2px 0;color:#666">${k}</td><td>${escapeHtml(v)}</td></tr>`,
        )
        .join("")}</table><p><a href="${escapeHtml(args.leadsUrl)}">See all leads for this property</a></p></div>`,
    });
  } catch (error) {
    console.error("[leads] agent notification failed", error);
  }
}
