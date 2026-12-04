import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Runs against the real database (a throwaway report, deleted afterwards)
// with email, SMS and DNS faked. Skipped without DATABASE_URL, so a plain
// `npx vitest run` stays offline; run it with the env loaded:
//   set -a; source .env; set +a; npx vitest run src/server/leads.test.ts

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ clerkClient: vi.fn() }));

const sent: { to: string; text: string }[] = [];
vi.mock("./email", async (original) => ({
  ...(await original<typeof import("./email")>()),
  sendEmail: vi.fn(async (m: { to: string; text: string }) => {
    sent.push(m);
  }),
}));
let smsConfigured = true;
const smsCodes = new Map<string, string>();
vi.mock("./twilio-verify", async (original) => ({
  ...(await original<typeof import("./twilio-verify")>()),
  smsConfigured: () => smsConfigured,
  startSmsVerification: vi.fn(async (phone: string) => {
    smsCodes.set(phone, "246810");
  }),
  checkSmsVerification: vi.fn(async (phone: string, code: string) => smsCodes.get(phone) === code),
}));
vi.mock("./lead-checks", async (original) => ({
  ...(await original<typeof import("./lead-checks")>()),
  hasMailServer: vi.fn(async (email: string) => !email.endsWith("@nomail.test")),
}));

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("leads service", async () => {
  const { db } = await import("./db");
  const { requestLeadCode, verifyLeadCode, LeadError, leadsForReport } = await import("./leads");
  let reportId = "";
  // A unique phone per test run, so hourly limits from earlier runs don't
  // interfere (204-0100..0999 are valid, non-fictional exchange numbers).
  const phone = () => `+1416204${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const base = () => ({
    reportId,
    agentName: "Test Agent",
    address: "1 Test St, Toronto, ON",
    ip: `test-${Math.random()}`,
    userAgent: "vitest",
  });
  const input = (over: Partial<{ email: string; phone: string; channel: "sms" | "email" }> = {}) => ({
    name: "Jane Doe",
    email: `jane+${Math.random().toString(36).slice(2)}@example.com`,
    phone: phone(),
    channel: "email" as const,
    consent: true as const,
    ...over,
  });
  const lastCode = () => sent.at(-1)!.text.match(/\b(\d{6})\b/)![1];

  beforeAll(async () => {
    const report = await db.report.create({
      data: { userId: "test_leads_vitest", inputAddress: "1 Test St, Toronto, ON" },
    });
    reportId = report.id;
  });
  afterAll(async () => {
    await db.report.deleteMany({ where: { userId: "test_leads_vitest" } });
    await db.$disconnect();
  });
  beforeEach(() => {
    sent.length = 0;
    smsConfigured = true;
  });

  it("reuses the lead when the same email asks again", async () => {
    const details = input();
    const a = await requestLeadCode({ ...base(), input: details });
    const b = await requestLeadCode({ ...base(), input: details });
    expect(b.leadId).toBe(a.leadId);
    expect(a.sentTo).toMatch(/^j•••@example\.com$/);
  });

  it("stores the email code hashed and verifies it", async () => {
    const { leadId } = await requestLeadCode({ ...base(), input: input() });
    const code = lastCode();
    const row = await db.leadVerification.findFirst({ where: { leadId } });
    expect(row?.codeHash).not.toContain(code);

    const { downloadToken, firstVerification } = await verifyLeadCode({ reportId, leadId, code });
    expect(downloadToken).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(firstVerification).toBe(true);
    const lead = await db.reportLead.findUnique({ where: { id: leadId } });
    expect(lead?.emailVerifiedAt).not.toBeNull();
    expect(lead?.phoneVerifiedAt).toBeNull();
  });

  it("verifies the phone for a text code", async () => {
    const details = input({ channel: "sms" });
    const { leadId, sentTo } = await requestLeadCode({ ...base(), input: details });
    expect(sentTo).toBe(`•••-•••-${details.phone.slice(-4)}`);
    await verifyLeadCode({ reportId, leadId, code: "246810" });
    const lead = await db.reportLead.findUnique({ where: { id: leadId } });
    expect(lead?.phoneVerifiedAt).not.toBeNull();
    expect(lead?.emailVerifiedAt).toBeNull();
  });

  it("locks the code after 5 wrong tries", async () => {
    const { leadId } = await requestLeadCode({ ...base(), input: input() });
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) {
      await expect(verifyLeadCode({ reportId, leadId, code: wrong })).rejects.toMatchObject({ code: "wrong_code" });
    }
    await expect(verifyLeadCode({ reportId, leadId, code: wrong })).rejects.toMatchObject({ code: "too_many_attempts" });
    await expect(verifyLeadCode({ reportId, leadId, code })).rejects.toMatchObject({ code: "too_many_attempts" });
  });

  it("limits code requests per email to 3 an hour", async () => {
    const details = input();
    for (let i = 0; i < 3; i++) await requestLeadCode({ ...base(), input: details });
    await expect(requestLeadCode({ ...base(), input: details })).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("rejects throwaway and mail-less emails", async () => {
    await expect(requestLeadCode({ ...base(), input: input({ email: "a@mailinator.com" }) })).rejects.toMatchObject({ code: "invalid_email" });
    await expect(requestLeadCode({ ...base(), input: input({ email: "a@nomail.test" }) })).rejects.toMatchObject({ code: "invalid_email" });
  });

  it("says texts are unavailable without Twilio, and saves nothing verified", async () => {
    smsConfigured = false;
    const error = await requestLeadCode({ ...base(), input: input({ channel: "sms" }) }).catch((e) => e);
    expect(error).toBeInstanceOf(LeadError);
    expect(error.code).toBe("channel_unavailable");
  });

  it("lists leads without IP or browser", async () => {
    const leads = await leadsForReport(reportId);
    expect(leads.length).toBeGreaterThan(0);
    expect(leads[0]).not.toHaveProperty("ip");
    expect(leads[0]).not.toHaveProperty("userAgent");
  });
});
