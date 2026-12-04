import { Resend } from "resend";

// Sends the app's own emails (help requests, lead codes and alerts) through
// Resend. RESEND_API_KEY must be set; SUPPORT_EMAIL_FROM should be a sender
// on a verified domain (Resend's test sender only reaches the account owner).

export class EmailNotConfigured extends Error {
  constructor() {
    super("RESEND_API_KEY is not set");
  }
}

export class EmailFailed extends Error {}

const FROM = () => process.env.SUPPORT_EMAIL_FROM ?? "Areaview <onboarding@resend.dev>";

export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Overrides the sender's display name, e.g. the agent's name. */
  fromName?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new EmailNotConfigured();
  const from = message.fromName
    ? `${message.fromName.replace(/[<>"]/g, "")} <${FROM().match(/<([^>]+)>/)?.[1] ?? FROM()}>`
    : FROM();
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    replyTo: message.replyTo,
  });
  if (error) throw new EmailFailed(error.message);
}

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
