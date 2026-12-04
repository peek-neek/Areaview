// Text-message codes through Twilio Verify (REST, no SDK): Twilio makes,
// sends and checks the code, and handles sender registration and fraud
// protection. Needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and
// TWILIO_VERIFY_SERVICE_SID.

export class SmsNotConfigured extends Error {
  constructor() {
    super("Twilio Verify is not configured");
  }
}

export class SmsFailed extends Error {}

function config() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !service) throw new SmsNotConfigured();
  return {
    base: `https://verify.twilio.com/v2/Services/${service}`,
    auth: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
  };
}

export const smsConfigured = () =>
  Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID,
  );

async function post(path: string, body: Record<string, string>) {
  const { base, auth } = config();
  const response = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as { status?: string; message?: string; code?: number };
  return { ok: response.ok, status: response.status, json };
}

/** Texts a code to `phone` (E.164). */
export async function startSmsVerification(phone: string) {
  const { ok, json } = await post("/Verifications", { To: phone, Channel: "sms" });
  if (!ok) throw new SmsFailed(json.message ?? "Twilio Verify request failed");
}

/** Whether `code` is the one texted to `phone`. */
export async function checkSmsVerification(phone: string, code: string) {
  const { ok, status, json } = await post("/VerificationCheck", { To: phone, Code: code });
  // 404: no pending verification (expired, used, or too many tries).
  if (status === 404) return false;
  if (!ok) throw new SmsFailed(json.message ?? "Twilio Verify check failed");
  return json.status === "approved";
}
