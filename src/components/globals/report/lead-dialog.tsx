"use client";

import {
  CalendarCheckIcon,
  CircleCheckIcon,
  FileDownIcon,
  LockOpenIcon,
  MailIcon,
  MessageSquareIcon,
} from "lucide-react";
import { useState } from "react";
import { Collapse } from "@/components/globals/collapse";
import { DialogSteps } from "@/components/globals/dialog-steps";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { SegmentedChoice } from "@/components/globals/option-tiles";
import { type LeadChannel, TOUR_MESSAGE_MAX, TOUR_TIMES_MAX } from "@/lib/lead-validation";
import { formatOpenHouse, type OpenHouse } from "@/lib/open-house";
import { IconTile } from "./dash-card";
import type { LeadAgent } from "./lead-capture";
import { REPORT_TABS, tabAccent } from "./report-tabs";

const STEPS = ["form", "code", "done"] as const;
const UNLOCKS = REPORT_TABS.filter((t) =>
  ["amenities", "schools", "commute", "safety", "neighbourhood", "upside"].includes(t.id),
);

/** Where they are in the three steps, as three bars. */
function StepBar({ step }: { step: (typeof STEPS)[number] }) {
  const at = STEPS.indexOf(step);
  return (
    <div className="mr-9 mb-5 grid grid-cols-3 gap-1.5" aria-label={`Step ${at + 1} of 3`}>
      {STEPS.map((s, i) => (
        <span key={s} className="h-1 bg-muted">
          <span
            className="block h-full origin-left bg-primary transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${i <= at ? 1 : 0})` }}
          />
        </span>
      ))}
    </div>
  );
}

type Step =
  | { kind: "form" }
  | { kind: "code"; leadId: string; sentTo: string }
  | { kind: "done"; downloadUrl: string; unlocked: boolean; tour: boolean };

type ApiError = { error: string; code: string; field?: string };

async function post<T>(url: string, body: unknown): Promise<T | ApiError> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await response.json()) as T | ApiError;
  } catch {
    return { error: "You seem to be offline. Try again.", code: "network" };
  }
}
const isError = (r: unknown): r is ApiError =>
  typeof r === "object" && r !== null && "error" in r;

export type LeadPurpose = "unlock" | "download" | "tour";

/**
 * "Get the full report" on a Pro agent's shared report: name, email and
 * phone, then a one-time code by text or email. Then the locked tabs open
 * (`purpose: "unlock"`, offering the PDF) or the PDF downloads. "tour"
 * also asks when suits them; confirming sends the agent the request (and
 * opens any locked tabs too).
 */
export function LeadDialog({
  token,
  agent,
  smsAvailable,
  purpose,
  locked = false,
  openHouses = [],
  onVerified,
  open,
  onOpenChange,
}: {
  token: string;
  agent: LeadAgent;
  /** Text codes are set up (Twilio); otherwise email only. */
  smsAvailable: boolean;
  /** Unlock the report's locked tabs, download the PDF, or ask for a tour. */
  purpose: LeadPurpose;
  /** Tabs are still locked (a tour request opens them too). */
  locked?: boolean;
  /** Upcoming open houses: one tap fills in "When suits you". */
  openHouses?: OpenHouse[];
  /** After a correct code (which also unlocks the tabs in this browser). */
  onVerified: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // Kept across closing, so reopening resumes where they left off.
  const agentName = agent.name;
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [channel, setChannel] = useState<LeadChannel>(smsAvailable ? "sms" : "email");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [tourTimes, setTourTimes] = useState("");
  const [tourMessage, setTourMessage] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  // Opened for something else (a tour after the PDF): start at the form
  // again, with their details still filled in.
  const [seenPurpose, setSeenPurpose] = useState(purpose);
  if (seenPurpose !== purpose) {
    setSeenPurpose(purpose);
    setStep({ kind: "form" });
    setError(null);
  }

  const fieldError = (field: string) => (error?.field === field ? error.error : null);
  const generalError = error && !["name", "email", "phone", "consent", "code", "tour"].includes(error.field ?? "")
    ? error.error
    : null;

  async function sendCode() {
    setPending(true);
    setError(null);
    const result = await post<{ leadId: string; sentTo: string }>(
      `/api/share/${token}/lead/code`,
      {
        name,
        email,
        phone,
        channel,
        consent,
        website: honeypot,
        ...(purpose === "tour" ? { tour: { times: tourTimes, message: tourMessage } } : {}),
      },
    );
    setPending(false);
    if (isError(result)) return setError(result);
    setCode("");
    setStep({ kind: "code", ...result });
  }

  async function verify(value: string) {
    if (step.kind !== "code") return;
    setPending(true);
    setError(null);
    const result = await post<{ downloadUrl: string }>(`/api/share/${token}/lead/verify`, {
      leadId: step.leadId,
      code: value,
    });
    setPending(false);
    if (isError(result)) {
      setCode("");
      return setError(result);
    }
    const tour = purpose === "tour";
    const unlocked = purpose === "unlock" || (tour && locked);
    setStep({ kind: "done", downloadUrl: result.downloadUrl, unlocked, tour });
    // An attachment: downloads without leaving the page.
    if (purpose === "download") window.location.assign(result.downloadUrl);
    onVerified();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <div>
        <StepBar step={step.kind} />
        <DialogSteps step={step.kind}>
        {step.kind === "form" && (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!consent) {
                setError({ error: "Please agree to be contacted.", code: "invalid", field: "consent" });
                return;
              }
              void sendCode();
            }}
          >
            <DialogHeader>
              <DialogMedia>
                {purpose === "tour" ? (
                  <CalendarCheckIcon />
                ) : purpose === "unlock" ? (
                  <LockOpenIcon />
                ) : (
                  <FileDownIcon />
                )}
              </DialogMedia>
              <DialogTitle>
                {purpose === "tour"
                  ? "Request a tour"
                  : purpose === "unlock"
                    ? "Unlock the full analysis"
                    : "Get the full analysis"}
              </DialogTitle>
              <DialogDescription>
                {purpose === "tour"
                  ? `${agentName} will confirm a time with you. We'll send a one-time code first, so your request reaches them.`
                  : `From ${agentName}. We'll send a one-time code to confirm it's you.`}
              </DialogDescription>
            </DialogHeader>

            {/* What opens, as the sections' own icons. */}
            {purpose === "unlock" && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Sections you'll unlock">
                {UNLOCKS.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-1.5 bg-muted/60 py-1 pr-2.5 pl-1 text-xs font-medium"
                  >
                    <IconTile icon={t.icon} accent={tabAccent(t.id)} size="sm" />
                    {t.label}
                  </li>
                ))}
                <li className="flex items-center gap-1.5 bg-muted/60 py-1 pr-2.5 pl-1 text-xs font-medium">
                  <IconTile icon={FileDownIcon} accent="var(--primary)" size="sm" />
                  PDF
                </li>
              </ul>
            )}

            <Field data-invalid={Boolean(fieldError("name")) || undefined}>
              <FieldLabel htmlFor="lead-name">Full name</FieldLabel>
              <Input
                id="lead-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                maxLength={120}
                aria-invalid={Boolean(fieldError("name")) || undefined}
              />
              <Collapse open={Boolean(fieldError("name"))} className="-mt-2">
                <FieldError className="pt-2">{fieldError("name")}</FieldError>
              </Collapse>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={Boolean(fieldError("email")) || undefined}>
              <FieldLabel htmlFor="lead-email">Email</FieldLabel>
              <Input
                id="lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                maxLength={200}
                aria-invalid={Boolean(fieldError("email")) || undefined}
              />
              <Collapse open={Boolean(fieldError("email"))} className="-mt-2">
                <FieldError className="pt-2">{fieldError("email")}</FieldError>
              </Collapse>
            </Field>

            <Field data-invalid={Boolean(fieldError("phone")) || undefined}>
              <FieldLabel htmlFor="lead-phone">Phone</FieldLabel>
              <Input
                id="lead-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder="(416) 555-1234"
                required
                maxLength={40}
                aria-invalid={Boolean(fieldError("phone")) || undefined}
              />
              <Collapse open={Boolean(fieldError("phone"))} className="-mt-2">
                <FieldError className="pt-2">{fieldError("phone")}</FieldError>
              </Collapse>
            </Field>
            </div>

            {purpose === "tour" && (
              <>
                <Field>
                  <FieldLabel htmlFor="tour-times">When suits you?</FieldLabel>
                  <Input
                    id="tour-times"
                    value={tourTimes}
                    onChange={(e) => setTourTimes(e.target.value)}
                    placeholder="e.g. Weekday evenings or Saturday morning"
                    maxLength={TOUR_TIMES_MAX}
                  />
                  {openHouses.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-foreground/55">Or the open house:</span>
                      {openHouses.map((slot) => {
                        const label = `Open house ${formatOpenHouse(slot)}`;
                        return (
                          <Button
                            key={`${slot.date}-${slot.start}`}
                            type="button"
                            variant={tourTimes === label ? "secondary" : "outline"}
                            size="xs"
                            onClick={() => setTourTimes(label)}
                          >
                            {formatOpenHouse(slot)}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </Field>
                <Field>
                  <FieldLabel htmlFor="tour-message">
                    Anything to add? <span className="font-normal text-foreground/55">(optional)</span>
                  </FieldLabel>
                  <Textarea
                    id="tour-message"
                    rows={2}
                    value={tourMessage}
                    onChange={(e) => setTourMessage(e.target.value)}
                    placeholder="e.g. We're pre-approved and moving in the spring."
                    maxLength={TOUR_MESSAGE_MAX}
                    className="field-sizing-fixed h-16 resize-none"
                  />
                </Field>
              </>
            )}

            {/* Honeypot: off-screen and skipped by keyboards and screen
                readers; only bots fill it in. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <Input
                tabIndex={-1}
                autoComplete="off"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <Field data-invalid={Boolean(fieldError("channel")) || undefined}>
              <FieldLabel id="lead-channel-label">Send my code by</FieldLabel>
              <SegmentedChoice
                labelledBy="lead-channel-label"
                options={[
                  { id: "sms", label: "Text message", icon: MessageSquareIcon, disabled: !smsAvailable },
                  { id: "email", label: "Email", icon: MailIcon },
                ]}
                value={channel}
                onChange={(v) => setChannel(v as LeadChannel)}
              />
            </Field>

            <Field
              orientation="horizontal"
              data-invalid={Boolean(fieldError("consent")) || undefined}
            >
              <Checkbox
                id="lead-consent"
                checked={consent}
                onCheckedChange={(checked) => setConsent(checked === true)}
                aria-invalid={Boolean(fieldError("consent")) || undefined}
              />
              <FieldLabel htmlFor="lead-consent" className="font-normal">
                {agentName} may contact me about this property.
              </FieldLabel>
            </Field>
            <Collapse open={Boolean(fieldError("consent"))} className="-mt-4">
              <FieldError className="pt-4">{fieldError("consent")}</FieldError>
            </Collapse>
            <Collapse open={Boolean(generalError)} className="-mt-4">
              <FieldError className="pt-4">{generalError}</FieldError>
            </Collapse>

            <DialogFooter>
              <DialogClose render={<Button variant="outline" type="button" />} disabled={pending}>
                Cancel
              </DialogClose>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Send code
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "code" && (
          <div className="grid gap-5">
            <DialogHeader>
              <DialogMedia tone="info">
                {channel === "sms" ? <MessageSquareIcon /> : <MailIcon />}
              </DialogMedia>
              <DialogTitle>Check your {channel === "sms" ? "phone" : "inbox"}</DialogTitle>
              <DialogDescription>
                Enter the 6-digit code sent to{" "}
                <span className="font-medium text-foreground">{step.sentTo}</span>. It expires in
                10 minutes.
              </DialogDescription>
            </DialogHeader>
            <Field data-invalid={Boolean(fieldError("code") || generalError) || undefined}>
              <FieldLabel htmlFor="lead-code" className="sr-only">
                Code
              </FieldLabel>
              <InputOTP
                id="lead-code"
                maxLength={6}
                value={code}
                onChange={setCode}
                onComplete={(value: string) => void verify(value)}
                disabled={pending}
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                containerClassName="justify-center"
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} className="size-12 text-lg font-semibold sm:size-14" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              <Collapse open={Boolean(fieldError("code") || generalError)} className="-mt-2">
                <FieldError className="pt-2 text-center">{fieldError("code") ?? generalError}</FieldError>
              </Collapse>
            </Field>
            <DialogFooter className="sm:justify-between">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setError(null);
                    setStep({ kind: "form" });
                  }}
                >
                  Change details
                </Button>
                <Button variant="ghost" type="button" disabled={pending} onClick={() => void sendCode()}>
                  Resend code
                </Button>
              </div>
              <Button type="button" disabled={pending || code.length !== 6} onClick={() => void verify(code)}>
                {pending && <Spinner data-icon="inline-start" />}
                Verify
              </Button>
            </DialogFooter>
          </div>
        )}

        {step.kind === "done" && (
          <div className="grid gap-4">
            <DialogHeader>
              <DialogMedia tone="success">
                <CircleCheckIcon />
              </DialogMedia>
              <DialogTitle>
                {step.tour
                  ? "Tour request sent"
                  : step.unlocked
                    ? "You're in. The full analysis is open"
                    : "Your analysis is downloading"}
              </DialogTitle>
              <DialogDescription>
                {step.tour ? (
                  <>
                    {agentName} will be in touch to confirm a time.
                    {step.unlocked && " Every section of the analysis is unlocked on this device too."}
                  </>
                ) : (
                  <>
                    {step.unlocked && "Every section is unlocked on this device. "}
                    We&apos;ve also emailed you the PDF link. {agentName} will be in touch.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={step.downloadUrl} />}
              >
                <FileDownIcon data-icon="inline-start" aria-hidden />
                {step.unlocked || step.tour ? "Download PDF" : "Download again"}
              </Button>
              <DialogClose render={<Button />}>
                {step.unlocked ? "See the analysis" : "Done"}
              </DialogClose>
            </DialogFooter>
          </div>
        )}
        </DialogSteps>
        </div>
      </DialogContent>
    </Dialog>
  );
}
