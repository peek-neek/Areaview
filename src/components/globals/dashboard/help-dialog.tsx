"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation } from "@tanstack/react-query";
import {
  BugIcon,
  CircleCheckIcon,
  CreditCardIcon,
  EllipsisIcon,
  HeadphonesIcon,
  LifeBuoyIcon,
  LightbulbIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Collapse } from "@/components/globals/collapse";
import { DialogSteps } from "@/components/globals/dialog-steps";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { SegmentedChoice } from "@/components/globals/option-tiles";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTRPC } from "@/trpc/client";

const CATEGORIES = [
  { id: "bug", label: "Bug", icon: BugIcon, color: "#dc2626" },
  { id: "feature", label: "Idea", icon: LightbulbIcon, color: "#ca8a04" },
  { id: "question", label: "Question", icon: MessageCircleQuestionIcon, color: "#2563eb" },
  { id: "billing", label: "Billing", icon: CreditCardIcon, color: "#16a34a" },
  { id: "other", label: "Other", icon: EllipsisIcon, color: "#7c3aed" },
] as const;
type Category = (typeof CATEGORIES)[number]["id"];

const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 5000;

/** Header button: a form that emails a bug report, idea or question to us. */
export function HelpDialog() {
  const [open, setOpen] = useState(false);
  // Bumped on each open so the form starts fresh.
  const [formKey, setFormKey] = useState(0);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setFormKey((k) => k + 1);
        setOpen(next);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Help & feedback"
                  className="bg-card dark:border-muted dark:bg-muted dark:hover:bg-accent"
                />
              }
            />
          }
        >
          <HeadphonesIcon aria-hidden />
        </TooltipTrigger>
        <TooltipContent>Help & feedback</TooltipContent>
      </Tooltip>
      <DialogContent className="sm:max-w-lg">
        <HelpForm key={formKey} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function HelpForm({ onDone }: { onDone: () => void }) {
  const trpc = useTRPC();
  const pathname = usePathname();
  const { user } = useUser();
  const [name, setName] = useState(user?.fullName ?? "");
  const [category, setCategory] = useState<Category>("bug");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation(trpc.support.send.mutationOptions());

  const sent = (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogMedia tone="success">
          <CircleCheckIcon />
        </DialogMedia>
        <DialogTitle>
          Message sent
        </DialogTitle>
        <DialogDescription>
          Thanks! We read every message and will reply to your account email.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button onClick={onDone}>Done</Button>
      </DialogFooter>
    </div>
  );

  const nameMissing = name.trim().length === 0;
  const descriptionLength = description.trim().length;
  const descriptionInvalid =
    descriptionLength < MIN_DESCRIPTION || descriptionLength > MAX_DESCRIPTION;

  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (nameMissing || descriptionInvalid) return;
        mutation.mutate({ name, category, description, page: pathname });
      }}
      className="grid min-w-0 gap-4"
    >
      <DialogHeader>
        <DialogMedia tone="info">
          <LifeBuoyIcon />
        </DialogMedia>
        <DialogTitle>How can we help?</DialogTitle>
        <DialogDescription>
          Report a bug, suggest a feature or ask a question. We&apos;ll reply by
          email.
        </DialogDescription>
      </DialogHeader>

      <Field data-invalid={(submitted && nameMissing) || undefined}>
        <FieldLabel htmlFor="help-name">Name</FieldLabel>
        <Input
          id="help-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          autoComplete="name"
          aria-invalid={(submitted && nameMissing) || undefined}
        />
        <Collapse open={submitted && nameMissing} className="-mt-2">
          <FieldError className="pt-2">Add your name.</FieldError>
        </Collapse>
      </Field>

      <Field>
        <FieldLabel id="help-category-label">Category</FieldLabel>
        <SegmentedChoice
          labelledBy="help-category-label"
          layout="stacked"
          options={CATEGORIES}
          value={category}
          onChange={setCategory}
        />
      </Field>

      <Field data-invalid={(submitted && descriptionInvalid) || undefined}>
        <FieldLabel htmlFor="help-description">Description</FieldLabel>
        <Textarea
          id="help-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={
            category === "bug"
              ? "What happened, and what did you expect? Which address or report?"
              : category === "feature"
                ? "What would you like Areaview to do?"
                : "Tell us a bit more."
          }
          maxLength={MAX_DESCRIPTION}
          // Fixed size: no growing with the text, no drag handle; it scrolls.
          className="h-32 resize-none field-sizing-fixed"
          aria-invalid={(submitted && descriptionInvalid) || undefined}
        />
        {submitted && descriptionInvalid ? (
          <FieldError>
            {descriptionLength < MIN_DESCRIPTION
              ? `Add a few more details (at least ${MIN_DESCRIPTION} characters).`
              : `Keep it under ${MAX_DESCRIPTION} characters.`}
          </FieldError>
        ) : mutation.isError ? (
          <FieldError>
            {mutation.error.message || "We couldn't send your message."} Try
            again in a moment.
          </FieldError>
        ) : (
          <FieldDescription>
            We&apos;ll include the page you&apos;re on so we can find it.
          </FieldDescription>
        )}
      </Field>

      <DialogFooter>
        <DialogClose
          render={<Button variant="outline" type="button" />}
          disabled={mutation.isPending}
        >
          Cancel
        </DialogClose>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending && <Spinner data-icon="inline-start" />}
          Send
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <DialogSteps step={mutation.isSuccess ? "sent" : "form"}>
      {mutation.isSuccess ? sent : form}
    </DialogSteps>
  );
}
