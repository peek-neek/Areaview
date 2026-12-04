"use client";

import { CircleCheckIcon, FileDownIcon, MailIcon, MessageSquareIcon } from "lucide-react";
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
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { LeadChannel } from "@/lib/lead-validation";

type Step =
  | { kind: "form" }
  | { kind: "code"; leadId: string; sentTo: string }
  | { kind: "done"; downloadUrl: string; unlocked: boolean };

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

/**
 * "Get the full report" on a Pro agent's shared report: name, email and
 * phone, then a one-time code by text or email. Then the locked tabs open
 * (`purpose: "unlock"`, offering the PDF) or the PDF downloads.
 */
export function LeadDialog({
  token,
  agentName,
  smsAvailable,
  purpose,
  onVerified,
  open,
  onOpenChange,
}: {
  token: string;
  agentName: string;
  /** Text codes are set up (Twilio); otherwise email only. */
  smsAvailable: boolean;
  /** Unlock the report's locked tabs, or download the PDF. */
  purpose: "unlock" | "download";
  /** After a correct code (which also unlocks the tabs in this browser). */
  onVerified: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  // Kept across closing, so reopening resumes where they left off.
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [channel, setChannel] = useState<LeadChannel>(smsAvailable ? "sms" : "email");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const fieldError = (field: string) => (error?.field === field ? error.error : null);
  const generalError = error && !["name", "email", "phone", "consent", "code"].includes(error.field ?? "")
    ? error.error
    : null;

  async function sendCode() {
    setPending(true);
    setError(null);
    const result = await post<{ leadId: string; sentTo: string }>(
      `/api/share/${token}/lead/code`,
      { name, email, phone, channel, consent, website: honeypot },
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
    const unlocked = purpose === "unlock";
    setStep({ kind: "done", downloadUrl: result.downloadUrl, unlocked });
    // An attachment: downloads without leaving the page.
    if (!unlocked) window.location.assign(result.downloadUrl);
    onVerified();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogSteps step={step.kind}>
        {step.kind === "form" && (
          <form
            className="grid gap-4"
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
              <DialogTitle>
                {purpose === "unlock" ? "See the full report" : "Get the full report"}
              </DialogTitle>
              <DialogDescription>
                {purpose === "unlock"
                  ? `Every section of this report from ${agentName}, and a PDF to keep. `
                  : `A PDF of this report from ${agentName}. `}
                We&apos;ll send you a code to confirm it&apos;s you.
              </DialogDescription>
            </DialogHeader>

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
              <ToggleGroup
                aria-labelledby="lead-channel-label"
                value={[channel]}
                onValueChange={(v) => v[0] && setChannel(v[0] as LeadChannel)}
                variant="outline"
                spacing={0}
                className="w-full"
              >
                <ToggleGroupItem
                  value="sms"
                  disabled={!smsAvailable}
                  className="flex-1 data-pressed:border-primary data-pressed:bg-primary/10 data-pressed:text-primary"
                >
                  <MessageSquareIcon data-icon="inline-start" aria-hidden />
                  Text message
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="email"
                  className="flex-1 data-pressed:border-primary data-pressed:bg-primary/10 data-pressed:text-primary"
                >
                  <MailIcon data-icon="inline-start" aria-hidden />
                  Email
                </ToggleGroupItem>
              </ToggleGroup>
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
          <div className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Enter your code</DialogTitle>
              <DialogDescription>
                We sent a 6-digit code to {step.sentTo}. It expires in 10 minutes.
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
                    <InputOTPSlot key={i} index={i} />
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
              <DialogTitle className="flex items-center gap-2">
                <CircleCheckIcon aria-hidden className="size-5 text-primary" />
                {step.unlocked ? "The full report is open" : "Your report is downloading"}
              </DialogTitle>
              <DialogDescription>
                {step.unlocked && "Every section is unlocked on this device. "}
                We&apos;ve also emailed you the PDF link. {agentName} will be in touch.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={step.downloadUrl} />}
              >
                <FileDownIcon data-icon="inline-start" aria-hidden />
                {step.unlocked ? "Download PDF" : "Download again"}
              </Button>
              <DialogClose render={<Button />}>
                {step.unlocked ? "See the report" : "Done"}
              </DialogClose>
            </DialogFooter>
          </div>
        )}
        </DialogSteps>
      </DialogContent>
    </Dialog>
  );
}
