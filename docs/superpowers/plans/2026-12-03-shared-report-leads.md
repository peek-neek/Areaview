# Leads from Shared Reports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Pro agent's shared report page shows the agent and lets a visitor get the PDF after proving their email or phone with a one-time code. The agent sees each lead in a Leads tab and gets an email for every new one.

**Architecture:**
- **Public endpoints:** route handlers under `/api/share/[token]/lead/*` handle the visitor flow. Visitors are not signed in, BotID protects the POST requests, and every call re-checks the share token.
- **Leads logic:** a server module (`src/server/leads.ts`) holds validation, rate limits, the code channels (Resend for email, Twilio Verify for SMS) and lead storage.
- **PDF:** the PDF for the shared tabs is cached in private Vercel Blob, keyed by report version.
- **Agent side:** a tRPC query feeds a new Leads tab.

**Tech Stack:** Next.js 16 route handlers, Prisma (Postgres), Resend, Twilio Verify REST (via fetch, no SDK), botid, libphonenumber-js, disposable-email-domains, @vercel/blob, shadcn base-nova, vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-shared-report-leads-design.md`

## Global Constraints

- **Pro only:** leads exist only when `brandingFor(ownerId)` returns `kind: "agent"`, meaning a Pro owner with a name set. Otherwise the shared page is unchanged.
- **Form fields:**
  - name, email and phone are all required
  - consent checkbox text: `"{agent name} may contact me about this property."`
  - code channel: `"sms"` (default) or `"email"`
- **Codes:**
  - 6 digits; email codes expire after 10 minutes, are hashed (sha256 with the lead id), and allow at most 5 wrong tries
  - SMS codes are handled entirely by Twilio Verify
- **Rate limits (per rolling hour):**
  - 3 code requests per target (email or phone)
  - 10 code requests per IP
- **Dedupe:** one lead per (reportId, lowercased email). Requesting again updates that lead.
- **PDF:**
  - covers only the shared tabs, using the visitor's travel-mode cookie
  - uses the agent's PDF brand
  - is cached in Blob by `reportId + sections + mode + report.updatedAt`
  - the download link lasts 7 days from verification
- **Env vars:** `RESEND_API_KEY`, `SUPPORT_EMAIL_FROM` (sender, also used for lead emails), `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`. A missing key means that channel answers "not set up yet". The app must never crash because of it.
- **UI:** shadcn components only, Base UI `render` prop. No raw buttons or inputs.
- **Commits:** only when the user asks. No commit steps run without that.

## Review Focus

1. **The visitor reloads mid-flow** (code sent, dialog closed). They can request a new code; their existing lead row is reused, not duplicated (test in Task 3).
2. **A Twilio or Resend outage, or missing keys.** The visitor gets a clear error, and the lead stays "Didn't finish" (test in Task 3).
3. **The agent stops sharing or downgrades from Pro after a lead got a link.** The download link stops working: it re-checks the share and Pro status (Task 4 handler test by hand).
4. **Phone formats:** `(416) 555-0123`, `+1 416 555 0199`, `4165550199` and `1-416-555-0199` normalize to E.164. `555-01xx` fictional numbers and `111-111-1111` are rejected (test in Task 2).
5. **A report changes after its PDF is cached.** The next download rebuilds it, because the cache key includes `report.updatedAt` (test in Task 4).

---

### Task 1: Data model

**Files:**
- Modify: `prisma/schema.prisma` (add a `leads ReportLead[]` relation to `Report`, plus the models below)
- Create: `prisma/migrations/20261203120000_report_leads/migration.sql`

**Interfaces:**
- Produces:
  - `ReportLead { id, reportId, name, email, phone, channel ("email"|"sms"), emailVerifiedAt?, phoneVerifiedAt?, consentText, consentAt, downloadToken? @unique, ip?, userAgent?, createdAt, updatedAt }`, `@@unique([reportId, email])`, cascade on report delete
  - `LeadVerification { id, leadId, channel, target, codeHash?, attempts Int @default(0), ip?, expiresAt, verifiedAt?, createdAt }`, `@@index([target, createdAt])`, `@@index([ip, createdAt])`, cascade on lead delete

- [ ] Add the models. Generate the SQL with `npx prisma migrate diff --config prisma7.config.ts --from-config-datasource --to-schema prisma/schema.prisma --script` and save it as the migration.
- [ ] Apply locally with `npm run db:deploy`, not `migrate dev`, which can offer to reset. Then run `npm run db:generate`.
- [ ] Verify: `npx tsc --noEmit` is clean and `db.reportLead.count()` returns 0.

### Task 2: Validation (pure, tested)

**Files:**
- Create: `src/lib/lead-validation.ts`, `src/lib/lead-validation.test.ts`

**Interfaces:**
- Produces:
  - `normalizePhone(raw: string): string | null` returns E.164 for valid CA/US numbers, otherwise null
  - `isPlausibleName(name: string): boolean`
  - `isDisposableEmail(email: string): boolean`
  - `leadInputSchema` (zod): `{ name, email, phone, channel: "email"|"sms", consent: literal(true), website: "" (honeypot) }`, with phone transformed via `normalizePhone`

- [ ] Write the tests.
  - Phone cases from Review Focus 4.
  - `isPlausibleName`: `"Jane Doe"` true; `"J"`, `"asdf"`, `"qwerty"`, `"1234"` false.
  - `isDisposableEmail`: `"x@mailinator.com"` true, `"x@gmail.com"` false.
  - `leadInputSchema` rejects `consent: false` and a non-empty `website`.
- [ ] Run `npx vitest run src/lib/lead-validation.test.ts` and confirm it fails.
- [ ] Implement: libphonenumber-js `parsePhoneNumberFromString(raw, "CA")`, valid, country in CA or US. Reject 555-0100…0199 and numbers whose 10 digits are all the same.
- [ ] Run the test and confirm it passes.

### Task 3: Leads service (codes, rate limits, storage, notifications)

**Files:**
- Create:
  - `src/server/email.ts`: shared Resend send, used by `support.ts` too
  - `src/server/twilio-verify.ts`
  - `src/server/leads.ts`
  - `src/server/leads.test.ts`
- Modify: `src/trpc/routers/support.ts` (use `sendEmail`)

**Interfaces:**
- Produces:
  - `sendEmail({ to, subject, text, html, replyTo? }): Promise<void>`. Throws `EmailNotConfigured` or `EmailFailed`.
  - `startSmsVerification(e164): Promise<void>` and `checkSmsVerification(e164, code): Promise<boolean>`. Throws `SmsNotConfigured`.
  - `hasMailServer(domain): Promise<boolean>`, using DNS MX, with a 3 s timeout that counts as true so a slow DNS never blocks a visitor.
  - `requestLeadCode(input: { reportId, agentName, address, ip, userAgent } & LeadInput): Promise<{ leadId, sentTo: string }>`. `sentTo` is masked (`j•••@gmail.com` or `•••-•••-0199`). Throws `LeadError` with code `invalid_email | invalid_phone | rate_limited | channel_unavailable | send_failed`.
  - `verifyLeadCode({ reportId, leadId, code }): Promise<{ downloadToken }>`. Throws `LeadError` with code `wrong_code | expired | too_many_attempts`.
  - `leadsForReport(reportId)`
  - `notifyAgentOfLead(leadId)`

- [ ] Write the tests. Mock `sendEmail`, Twilio and `hasMailServer` with `vi.mock`, and use a real db.
  - The same email twice gives the same `leadId`.
  - A 4th request for the same target within an hour throws `rate_limited`.
  - An email code is stored hashed, not as plain text.
  - A wrong code 5 times gives `too_many_attempts`, after which the right code fails.
  - The right code sets `emailVerifiedAt` (or `phoneVerifiedAt` for sms) and a `downloadToken`.
  - A missing Twilio key throws `channel_unavailable` and the lead stays unverified.
  - Clean up the test rows in `afterAll`.
- [ ] Run and confirm the tests fail.
- [ ] Implement.
  - Email codes: `crypto.randomInt(0, 1e6)` padded to 6 digits.
  - Twilio: REST calls to `https://verify.twilio.com/v2/Services/{sid}/Verifications` and `/VerificationCheck` with Basic auth.
  - On first verification, call `notifyAgentOfLead`. It goes to the branding email, else the Clerk account email. Subject: `New lead for {street}: {name}`. Never let it throw into the visitor's flow.
- [ ] Run and confirm the tests pass. Refactored Help still type-checks.

### Task 4: Shared PDF and public routes

**Files:**
- Create:
  - `src/server/shared-pdf.ts`
  - `src/app/api/share/[token]/lead/code/route.ts`
  - `src/app/api/share/[token]/lead/verify/route.ts`
  - `src/app/api/share/pdf/[downloadToken]/route.ts`
  - `src/instrumentation-client.ts`
  - `src/lib/pdf-sections.test.ts` (add the mapping test)
- Modify:
  - `src/lib/pdf-sections.ts`: add `pdfSectionsForShare`
  - `src/server/report-share.ts`: export `visibleSections`
  - `src/app/api/reports/[reportId]/pdf/route.ts`: move `pdfBrand` into `src/server/pdf/brand.ts` and import it from there

**Interfaces:**
- Consumes: Task 3 `requestLeadCode`, `verifyLeadCode`; `checkShare(token)`; `brandingFor`; `renderReportPdf`.
- Produces:
  - `pdfSectionsForShare(tabs: ShareableTab[]): Set<PdfSectionId>`. Always includes `scores` and `details`. The overview tab adds `overview` and `story`, calculators adds `finance`, and every other tab adds its same-named section. It never includes `marketing`, `campaign` or `playbook`.
  - `getSharedPdf(reportId, tabs, mode, ownerId): Promise<Buffer>`. Checks Blob first: `shared-pdf/{reportId}/{hash}.pdf`, private. Renders with `visibleSections` applied, so private sections are never passed to the renderer.
  - `POST /lead/code` takes the form JSON and returns `{ leadId, sentTo }`, or `{ error, code }` with status 400, 403, 429 or 503.
  - `POST /lead/verify` takes `{ leadId, code }` and returns `{ downloadUrl }`.
  - `GET /api/share/pdf/[downloadToken]` returns the PDF attachment. 404 if the token is unknown, more than 7 days old, the share is gone, or the owner is no longer Pro. Sets `emailVerifiedAt` when `?via=email`.

- [ ] Write the test: `pdfSectionsForShare(["amenities"])` equals `{scores, details, amenities}`. All tabs never include marketing, campaign or playbook.
- [ ] Run it and confirm it fails. Implement. Run it and confirm it passes.
- [ ] Routes:
  - Both POSTs call `checkBotId()` (403 if bot), then `checkShare`, which must be `ok`, then brand `kind === "agent"`.
  - The IP comes from `x-forwarded-for`.
  - `instrumentation-client.ts` protects `/api/share/*/lead/code` and `/api/share/*/lead/verify` (POST).
- [ ] By hand: `curl -X POST` to `/lead/code` with a bad token gives 404, and with a non-Pro owner's token gives 403.

### Task 5: Visitor UI (agent card and lead dialog)

**Files:**
- Create:
  - `src/components/globals/report/agent-card.tsx`
  - `src/components/globals/report/lead-dialog.tsx`
- Modify: `src/app/share/[token]/page.tsx`. Render `<AgentCard>` above `<SharedReportView>`, and a closing CTA after it, when `branding.kind === "agent"`.

**Interfaces:**
- Consumes: Task 4 routes; the `Branding` type (kind "agent": name, title, brokerage, phone, email, website, logoSrc).
- Produces:
  - `<AgentCard branding token address />`: logo or headshot, name, title, brokerage, tel/mailto/website buttons, and a "Get the full report (PDF)" button that opens `<LeadDialog>`.
  - `<LeadDialog token agentName open onOpenChange />`. Step 1 is the form (Field, Input, ToggleGroup Text/Email, Checkbox consent, hidden honeypot). Step 2 is the code (InputOTP with 6 slots, plus Resend and Change details). Step 3 is done (it starts the download via `window.location = downloadUrl`).
  - Errors are shown inline per field from the route's `code`.

- [ ] Build both components with shadcn parts only.
- [ ] Check in the browser with the dev server on a Pro test report:
  - the form rejects `asdf` and `555-0123`
  - the email channel delivers a code
  - after the code, the PDF downloads

### Task 6: Agent Leads tab

**Files:**
- Create: `src/components/globals/report/leads-tab.tsx`
- Modify:
  - `src/components/globals/report/report-tabs.ts`: add `{ id: "leads", label: "Leads", icon: InboxIcon, kinds: [] }` after playbook
  - `src/components/globals/report/report-dashboard.tsx`: render the tab content
  - `src/trpc/routers/report.ts`: add `leads: protectedProcedure.input({ id }).query`, which returns `{ pro: boolean, leads: ReportLead[] }` with no ip or userAgent
  - `src/app/(dashboard)/reports/[reportId]/page.tsx`: update the skeleton tab count if it's derived

**Interfaces:**
- Consumes: Task 3 `leadsForReport`; `isProAgent`.
- Produces: a Table with columns Name, Email (✓ with a "Verified" tooltip when `emailVerifiedAt`), Phone (✓ when `phoneVerifiedAt`), Requested (relative date) and a Status Badge (`Verified (text)`, `Verified (email)` or `Didn't finish`). Rows have mailto/tel links. When not Pro, show the plan upsell (reuse `SeePlansPrompt`). When empty, use the Empty component: "Share this report to start collecting leads."

- [ ] Build it, then `npx tsc --noEmit` and `npx eslint` on the changed files.
- [ ] Check in the browser: a verified lead from Task 5 appears with the ✓ on the right channel.

### Task 7: Privacy page and final checks

**Files:**
- Modify: `src/app/(site)/privacy/page.tsx`. Add: details visitors enter to get a shared report (name, email, phone, consent) go to the agent who shared it and are stored with that report.

- [ ] `npx tsc --noEmit`, `npm run lint`, `npx vitest run`: all clean and passing.
- [ ] List the env vars the user must add (local `.env` and Vercel).
