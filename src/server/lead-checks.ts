import { resolveMx } from "node:dns/promises";
import disposableDomains from "disposable-email-domains";

// Server-only email checks for the lead form (the domain list is ~2 MB).

const DISPOSABLE = new Set<string>(disposableDomains as string[]);

const domainOf = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";

/** A throwaway inbox (Mailinator and the like). */
export const isDisposableEmail = (email: string) => DISPOSABLE.has(domainOf(email));

/**
 * Whether the email's domain can receive mail (has MX records). A slow or
 * failing lookup counts as yes: a DNS hiccup must never turn a visitor away.
 */
export async function hasMailServer(email: string, timeoutMs = 3000): Promise<boolean> {
  const domain = domainOf(email);
  if (!domain) return false;
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), timeoutMs));
  const lookup = resolveMx(domain)
    .then((records) => records.length > 0)
    .catch((error: NodeJS.ErrnoException) =>
      // Only "this domain has no mail" is a no; anything else is a hiccup.
      error.code === "ENOTFOUND" || error.code === "ENODATA" ? false : true,
    );
  return Promise.race([lookup, timeout]);
}
