# Leads from shared reports: design

Date: 2026-12-03. Status: awaiting approval.

## Why

Pro agents put a report's share link on listing pages and open-house QR
codes. Most people who open it are strangers to the agent. Today the shared
page doesn't even say whose report it is, and there's nothing to take away.
This turns each shared report into a lead source: a visitor proves who they
are to get the report's PDF, and the agent gets a verified name, email and
phone for that property. It's a Pro feature and a reason to upgrade.

## Goals

- The shared page shows the agent: name, photo or logo, title, brokerage,
  phone, email, website (from Agent branding).
- "Get the full report (PDF)": name, email and phone are all required, plus
  a consent checkbox. The visitor picks where to get a 6-digit code: **email**
  or **text message**. The PDF is only released after the code is entered.
- The agent sees a **Leads** tab on the report: everyone who asked for this
  property's PDF, with a verified mark next to the channel they verified.
  Each new lead also emails the agent.
- Fake details are hard: junk is rejected up front, and one of email or
  phone is always proven.

## Non-goals (for now)

- A leads page across all reports, CSV export, CRM sync.
- Leads for Starter or free plans (they see the shared report as today).
- Visitors without the PDF request (a plain "contact the agent" message).
- A per-share on/off switch: it's on for every Pro share.

## Anti-goals

- Visitors becoming Areaview users (Clerk accounts). They never sign in.
- A stranger getting the PDF without proving an email or phone.
- Burning Google photo costs: the PDF must not be rebuilt for every visitor.
- Contacting people who didn't consent (Canada's anti-spam law, CASL).

## Approaches considered

- **A. Email the PDF, light checks, "Verified" when the link is clicked.**
  Free and no extra step, but a phone number is never proven.
- **B. A, plus a one-time code before the PDF. Chosen.** The agent asked
  for proven contact details. The visitor chooses email or text for the
  code. It costs a few cents per text and adds one step.
- **C. Instant download, checks only.** Most visitors would finish it, but
  fake emails still get the PDF. Rejected.

## How it works

### Visitor flow (shared page, owner on Pro)

1. Below the header: an agent card plus a **Get the full report** button.
   The button is also repeated at the end of the report.
2. Dialog, step 1:
   - name, email and phone (all required)
   - "Send my code by: Email / Text message" (Text is the default)
   - consent checkbox: "[Agent name] may contact me about this property."
   - Send code
3. Step 2: "Enter the 6-digit code we sent to j…@gmail.com" (or
   "to •••-•••-4821"), with Resend code and Change details links.
4. Code correct: the PDF downloads right away, and a copy of the link is
   emailed to them. Done state: "Your report is downloading. [Agent] will be
   in touch."
5. If the owner isn't Pro, or the report has no agent branding (no name),
   none of this shows. The page stays as it is today.

### Agent side

- A **Leads** tab on the report, Pro only, after Playbook, showing a count
  badge.
  - A table with: name, email (✓ if verified), phone (✓ if verified),
    when, and status. Status is either "Verified (email)" / "Verified (text)",
    or "Didn't finish" for someone who requested a code but never entered it.
  - Rows link to `mailto:` and `tel:`.
- Starter agents see the tab with an upgrade prompt.
- A new verified lead emails the agent, at their branding email or else
  their account email: "New lead for 123 Main St: Jane Doe, verified by
  text". The email includes the details and a link to the Leads tab.

### Stopping fake details

- **Checked before any code is sent:**
  - Email: valid format, the domain has mail (MX) records, and it isn't a
    throwaway inbox (blocklist).
  - Phone: a valid North American number (libphonenumber). Fake patterns
    such as 555-01xx and repeated digits are rejected.
  - Name: at least 2 letters, and not keyboard mashing.
- **Proof:** the visitor must enter a code sent to the email or phone they
  chose. The ✓ shows only on that channel. Clicking the emailed PDF link
  later also marks the email verified.
- **Bots and abuse:**
  - Vercel BotID on the send-code and verify actions.
  - A honeypot field.
  - Limits:
    - 3 code requests per email or phone per hour
    - 10 code requests per IP per hour
    - 5 wrong codes, then that code is dead
  - The same email requesting the same report again updates the existing
    lead instead of adding a new one.

### Providers

- **Email codes and emails:** Resend (the same key as Help). We make and
  check the code ourselves: 6 digits, hashed in the database, 10-minute
  expiry.
- **Text codes:** Twilio Verify. Twilio makes, sends and checks the code. It
  needs no sender-number registration in Canada or the US, and has built-in
  fraud protection. It costs about US$0.05 per verification. The owner needs
  a Twilio account plus `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and
  `TWILIO_VERIFY_SERVICE_SID`. The Vercel Marketplace has no SMS provider.
- **Not Clerk:** it would create an Areaview account for every visitor, and
  count them as Clerk users.

### The PDF

- It covers only the tabs the agent shared, in the shared page's travel
  mode, with the agent's branding.
- It's built once and saved to Vercel Blob (private), keyed by report,
  sections, mode and the report's last change. It's only rebuilt when the
  report changes.
- The visitor gets a short-lived signed download link (7 days). Opening it
  records "email verified" when it came from the email.

### Data

- New `ReportLead` table:
  - id, reportId, name, email, phone
  - `channel` (email | sms): the channel chosen for the code
  - `emailVerifiedAt`, `phoneVerifiedAt`
  - `consentAt` and the consent text
  - ip, userAgent, createdAt, updatedAt
  - unique on (reportId, email)
- New `LeadCode` table: leadId, codeHash, expiresAt, attempts. Email codes
  only, since Twilio keeps text codes.
- A deleted report deletes its leads (cascade).

## Constraints

- Next.js 16 with cacheComponents. The shared page is dynamic per request.
- shadcn base-nova components only: Dialog, Field, Input, InputOTP,
  ToggleGroup, Checkbox, Table, Badge, Alert.
- The privacy page needs a line about lead details collected on shared
  reports.

## Left to the builder

- Exact copy, layout and the agent card's look.
- Server actions vs tRPC procedures for the public flow. The visitor isn't
  signed in, so the flow needs public procedures that check the share token.
- The disposable-domain list source and how rate limits are stored (the
  database is fine at this volume).
