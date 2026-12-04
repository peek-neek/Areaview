"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckIcon,
  CopyIcon,
  GlobeIcon,
  LinkIcon,
  LockIcon,
  Share2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "cn";
import { Collapse } from "@/components/globals/collapse";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  ALL_SHAREABLE_TABS,
  MAX_SHARE_EMAILS,
  PREVIEW_TABS,
  SHAREABLE_TABS,
  type ShareAccess,
  type ShareableTab,
  sharePath,
} from "@/lib/report-share";
import { useTRPC } from "@/trpc/client";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ACCESS_OPTIONS = [
  {
    id: "anyone",
    icon: GlobeIcon,
    title: "Anyone with the link",
    note: "No sign-in needed.",
  },
  {
    id: "restricted",
    icon: LockIcon,
    title: "Only people you invite",
    note: "They sign in with Google, or with the invited email.",
  },
] as const;

const TAB_CHIP =
  "cursor-pointer gap-2 border bg-card px-3 py-2 font-normal transition-colors hover:bg-muted has-data-checked:border-foreground/30";
const ACCESS_CARD =
  "cursor-pointer items-start gap-3 border bg-card p-3 font-normal has-data-checked:border-foreground/40";

/**
 * The form's two sections at their real size while the saved share loads:
 * the same chips and option cards, with the labels kept (invisible) so
 * every box is as wide and tall as it will be.
 */
function ShareFormSkeleton() {
  return (
    <div aria-hidden>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">What to share</p>
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {SHAREABLE_TABS.map((tab) => (
          <Label key={tab.id} className={cn(TAB_CHIP, "pointer-events-none")}>
            <Skeleton className="size-4" />
            <span className="invisible">{tab.label}</span>
          </Label>
        ))}
      </div>
      <div className="space-y-2 pt-5">
        <p className="text-sm font-medium">Who can view</p>
        <div className="grid gap-2">
          {ACCESS_OPTIONS.map((o) => (
            <Label key={o.id} className={cn(ACCESS_CARD, "pointer-events-none")}>
              <Skeleton className="mt-0.5 size-4 shrink-0" />
              <span className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0 space-y-0.5">
                <span className="flex h-5 items-center">
                  <Skeleton className="h-3.5 w-40" />
                </span>
                <span className="flex h-4 items-center">
                  <Skeleton className="h-3 w-56 max-w-full" />
                </span>
              </span>
            </Label>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Share the report: a read-only link to every tab. Anyone with the link,
 * or only invited emails (they sign in to view). One link per report; the
 * access can change without changing the link, and "Stop sharing" turns
 * it off. Sits beside the PDF button.
 */
export function ShareReportButton({ reportId }: { reportId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        title="Share"
        // Phones: a square icon button; the label stays for screen readers.
        className="size-10 bg-card px-0 sm:w-auto sm:pr-4 sm:pl-3"
      >
        <Share2Icon aria-hidden />
        <span className="max-sm:sr-only">Share</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid-cols-1 sm:max-w-lg">
          {/* Content mounts on each opening, so it starts from what's saved. */}
          <ShareForm reportId={reportId} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function ShareForm({ reportId }: { reportId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const shareQuery = useQuery({ ...trpc.share.get.queryOptions({ reportId }), staleTime: 0 });
  const collectsLeads = useQuery(trpc.share.collectsLeads.queryOptions()).data === true;
  const refresh = () =>
    queryClient.invalidateQueries(trpc.share.get.queryFilter({ reportId }));
  const save = useMutation(trpc.share.save.mutationOptions({ onSuccess: refresh }));
  const stop = useMutation(trpc.share.stop.mutationOptions({ onSuccess: refresh }));

  const share = shareQuery.data ?? null;
  // The form starts from what's saved; edits stay local until saved.
  const [draft, setDraft] = useState<{
    access: ShareAccess;
    emails: string[];
    tabs: ShareableTab[];
  } | null>(null);
  const value = draft ?? {
    access: share?.access ?? "anyone",
    emails: share?.emails ?? [],
    tabs: share?.tabs ?? ALL_SHAREABLE_TABS,
  };
  const toggleTab = (tab: ShareableTab, on: boolean) =>
    setDraft({
      ...value,
      tabs: on ? [...value.tabs, tab] : value.tabs.filter((t) => t !== tab),
    });
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const url =
    share && typeof window !== "undefined"
      ? `${window.location.origin}${sharePath(share.token)}`
      : null;
  const changed =
    share != null &&
    (value.access !== share.access ||
      value.emails.join() !== share.emails.join() ||
      [...value.tabs].sort().join() !== [...share.tabs].sort().join());

  /** Adds what's typed; a pasted list ("a@x.com, b@y.com") adds each. */
  const addEmails = () => {
    const typed = email.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
    if (typed.length === 0) return;
    const bad = typed.find((e) => !EMAIL.test(e));
    if (bad) {
      setEmailError(`"${bad}" isn't an email address.`);
      return;
    }
    const emails = [...new Set([...value.emails, ...typed])];
    if (emails.length > MAX_SHARE_EMAILS) {
      setEmailError(`Up to ${MAX_SHARE_EMAILS} people.`);
      return;
    }
    setDraft({ ...value, emails });
    setEmail("");
    setEmailError(null);
  };

  const copy = async (link: string) => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const submit = async () => {
    const saved = await save
      .mutateAsync({ reportId, access: value.access, emails: value.emails, tabs: value.tabs })
      .catch(() => null);
    if (!saved) return;
    setDraft(null);
    // A new link goes straight to the clipboard.
    if (!share) await copy(`${window.location.origin}${sharePath(saved.token)}`).catch(() => {});
  };

  const needsEmails = value.access === "restricted" && value.emails.length === 0;
  const needsTabs = value.tabs.length === 0;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Share report</DialogTitle>
        <DialogDescription>
          People with the link see the tabs you choose, view only. Marketing,
          Playbook, Video, your private note and chat stay with you.
        </DialogDescription>
      </DialogHeader>

      <AnimatePresence mode="wait" initial={false}>
      {shareQuery.isPending ? (
        <motion.div
          key="loading"
          className="min-w-0"
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          <ShareFormSkeleton />
        </motion.div>
      ) : (
        <motion.div
          key="form"
          className="min-w-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2, ease: "easeOut" } }}
        >
          {/* Spacing sits inside each section (pt-*), so sections that come
              and go (Collapse) slide everything below instead of jumping. */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">What to share</p>
              <span className="text-xs text-foreground/55 tabular-nums">
                {value.tabs.length} of {SHAREABLE_TABS.length} tabs
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SHAREABLE_TABS.map((tab) => (
                <Label key={tab.id} className={TAB_CHIP}>
                  <Checkbox
                    checked={value.tabs.includes(tab.id)}
                    onCheckedChange={(on) => toggleTab(tab.id, on)}
                  />
                  {tab.label}
                </Label>
              ))}
            </div>
            <Collapse open={needsTabs}>
              <p className="pt-2 text-xs text-destructive">Choose at least one tab.</p>
            </Collapse>
            {/* Pro: the lead form gates everything past the preview. */}
            <Collapse
              open={collectsLeads && value.tabs.some((t) => !PREVIEW_TABS.includes(t))}
            >
              <p className="flex gap-1.5 pt-2 text-xs text-foreground/60">
                <LockIcon aria-hidden className="mt-px size-3.5 shrink-0" />
                Buyers see Overview and Calculators right away. The other tabs unlock once
                they confirm their email or phone, and they show up in your leads.
              </p>
            </Collapse>
          </div>

          <div className="space-y-2 pt-5">
            <p className="text-sm font-medium">Who can view</p>
            <RadioGroup
              value={value.access}
              onValueChange={(v) => setDraft({ ...value, access: v as ShareAccess })}
              className="gap-2"
            >
              {ACCESS_OPTIONS.map((o) => (
                <Label key={o.id} className={ACCESS_CARD}>
                  <RadioGroupItem value={o.id} className="mt-0.5" />
                  <o.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/55" />
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-medium">{o.title}</span>
                    <span className="block text-xs text-foreground/60">{o.note}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
          </div>

          <Collapse open={value.access === "restricted"}>
            <div className="pt-5">
              <Label htmlFor="share-email">People</Label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="share-email"
                  type="email"
                  inputMode="email"
                  placeholder="name@gmail.com"
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addEmails();
                    }
                  }}
                />
                <Button variant="outline" onClick={addEmails} disabled={!email.trim()}>
                  Add
                </Button>
              </div>
              <Collapse open={emailError !== null}>
                <p className="pt-2 text-xs text-destructive">{emailError}</p>
              </Collapse>
              <Collapse open={value.emails.length > 0}>
                <ul className="flex flex-wrap gap-1.5 pt-2">
                  {value.emails.map((e) => (
                    <li key={e}>
                      <Badge variant="outline" className="h-7 max-w-full gap-1 pr-1 pl-2">
                        <span className="truncate">{e}</span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Remove ${e}`}
                          onClick={() =>
                            setDraft({ ...value, emails: value.emails.filter((x) => x !== e) })
                          }
                        >
                          <XIcon />
                        </Button>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </Collapse>
            </div>
          </Collapse>

          <Collapse open={url !== null}>
            <div className="pt-5">
              <Label htmlFor="share-link">Link</Label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="share-link"
                  readOnly
                  value={url ?? ""}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 font-mono text-xs"
                />
                <Button
                  variant="outline"
                  onClick={() => url && copy(url)}
                  className="shrink-0"
                >
                  {copied ? (
                    <CheckIcon data-icon="inline-start" />
                  ) : (
                    <CopyIcon data-icon="inline-start" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <Collapse open={changed}>
                <p className="pt-2 text-xs text-foreground/60">
                  Save to apply the new access; the link stays the same.
                </p>
              </Collapse>
            </div>
          </Collapse>

          <Collapse open={Boolean(save.error || stop.error)}>
            <p className="pt-5 text-xs text-destructive">
              {save.error?.message ?? stop.error?.message}
            </p>
          </Collapse>
        </motion.div>
      )}
      </AnimatePresence>

      <DialogFooter className="gap-2 sm:justify-between">
        {share ? (
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={stop.isPending}
            onClick={() => stop.mutate({ reportId }, { onSuccess: () => setDraft(null) })}
          >
            Stop sharing
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <DialogClose render={<Button variant="outline" />}>
            {share && !changed ? "Done" : "Cancel"}
          </DialogClose>
          {(!share || changed) && (
            <Button
              onClick={submit}
              disabled={shareQuery.isPending || save.isPending || needsEmails || needsTabs}
            >
              {save.isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <LinkIcon data-icon="inline-start" />
              )}
              {share ? "Save" : "Create & copy link"}
            </Button>
          )}
        </div>
      </DialogFooter>
    </>
  );
}
