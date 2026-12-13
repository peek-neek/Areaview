"use client";

import { AnimatePresence, motion } from "motion/react";
import { SocialShare } from "./social-share";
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
import { Collapse } from "@/components/globals/collapse";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  ALL_SHAREABLE_TABS,
  MAX_LISTING_URL,
  MAX_SHARE_EMAILS,
  normalizeListingUrl,
  PREVIEW_TABS,
  SHAREABLE_TABS,
  type ShareAccess,
  type ShareableTab,
  sharePath,
} from "@/lib/report-share";
import { useTRPC } from "@/trpc/client";
import { errorText, notify } from "@/lib/notify";
import { SegmentedChoice, ToggleTiles } from "@/components/globals/option-tiles";
import { UpgradeToProButton } from "@/components/globals/dashboard/see-plans-prompt";
import { useSellerTools } from "./seller-tools";
import { REPORT_TABS, tabAccent } from "./report-tabs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ACCESS_OPTIONS = [
  { id: "anyone", icon: GlobeIcon, label: "Anyone with link" },
  { id: "restricted", icon: LockIcon, label: "Invited only" },
] as const satisfies readonly { id: ShareAccess; icon: unknown; label: string }[];

const ACCESS_NOTE: Record<ShareAccess, string> = {
  anyone: "No sign-in needed.",
  restricted: "They sign in with Google or the invited email.",
};

/** Each shareable tab as a tile, in its section colour and icon. */
const TAB_TILES = SHAREABLE_TABS.map((t) => ({
  id: t.id,
  label: t.label,
  icon: REPORT_TABS.find((r) => r.id === t.id)!.icon,
  accent: tabAccent(t.id),
}));

/** Same footprint as the form, so nothing jumps when it loads. */
function ShareFormSkeleton() {
  return (
    <div aria-hidden className="grid gap-x-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">What to share</p>
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-3">
        {SHAREABLE_TABS.map((tab) => (
          <div key={tab.id} className="flex min-h-[4.75rem] flex-col justify-between border bg-card p-3">
            <Skeleton className="size-7" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
      </div>
      <div className="space-y-2 pt-5 md:border-l md:pt-0 md:pl-8">
        <p className="text-sm font-medium">Who can view</p>
        {/* The segmented switch: an outlined box, the chosen half filled. */}
        <div className="grid grid-cols-2 border bg-card">
          <Skeleton className="h-9 rounded-none" />
          <div className="h-9" />
        </div>
        <Skeleton className="h-3 w-40" />
        <p className="pt-3 text-sm font-medium">Listing link</p>
        <Skeleton className="h-9 bg-card" />
        <Skeleton className="h-3 w-48" />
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
  // Share links are Pro, and sharing is for selling: hidden on Basic and
  // Starter, unless a link made earlier is still live (so it can be stopped).
  const seller = useSellerTools();
  const trpc = useTRPC();
  const existing = useQuery({
    ...trpc.share.get.queryOptions({ reportId }),
    enabled: seller === false,
  }).data;
  if (seller !== true && !existing) return null;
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
        <DialogContent className="grid-cols-1 sm:max-w-xl md:max-w-4xl">
          {/* Content mounts on each opening, so it starts from what's saved. */}
          {seller === false ? (
            <ShareUpsell reportId={reportId} />
          ) : (
            <ShareForm reportId={reportId} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Share links on Basic and Starter: what Pro adds. A link made earlier (on
 * Pro, or before links were Pro) keeps working, and can still be stopped.
 */
function ShareUpsell({ reportId }: { reportId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const share = useQuery({ ...trpc.share.get.queryOptions({ reportId }), staleTime: 0 }).data;
  const stop = useMutation(
    trpc.share.stop.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.share.get.queryFilter({ reportId }));
        notify.success("Sharing stopped");
      },
      onError: (error) => notify.error("Couldn't stop sharing", { description: errorText(error) }),
    }),
  );
  return (
    <>
      <DialogHeader>
        <DialogMedia>
          <Share2Icon />
        </DialogMedia>
        <DialogTitle>Share links are part of Pro</DialogTitle>
        <DialogDescription>
          Pro is for selling a home: share a view-only link to this analysis on
          your listing page or an open-house QR code, and get verified leads
          from the people who open it. It also adds the marketing kit, showing
          playbook and map video. You can still download the PDF on any plan.
        </DialogDescription>
      </DialogHeader>
      {share && (
        <p className="text-sm text-foreground/65">
          The link you made earlier still works for anyone who has it.
        </p>
      )}
      <DialogFooter>
        {share && (
          <Button variant="outline" disabled={stop.isPending} onClick={() => stop.mutate({ reportId })}>
            {stop.isPending && <Spinner data-icon="inline-start" />}
            Stop sharing
          </Button>
        )}
        <DialogClose render={<Button variant="outline" />}>Not now</DialogClose>
        <UpgradeToProButton size="default" />
      </DialogFooter>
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
  const save = useMutation(
    trpc.share.save.mutationOptions({
      onSuccess: refresh,
      onError: (error) =>
        notify.error("Couldn't save the share link", { description: errorText(error) }),
    }),
  );
  const stop = useMutation(
    trpc.share.stop.mutationOptions({
      onSuccess: () => {
        notify.success("Sharing stopped", {
          description: "The old link no longer opens this analysis.",
        });
        return refresh();
      },
      onError: (error) =>
        notify.error("Couldn't stop sharing", { description: errorText(error) }),
    }),
  );

  const share = shareQuery.data ?? null;
  // The form starts from what's saved; edits stay local until saved.
  const [draft, setDraft] = useState<{
    access: ShareAccess;
    emails: string[];
    tabs: ShareableTab[];
    /** As typed; normalized when saved. */
    listingUrl: string;
  } | null>(null);
  const value = draft ?? {
    access: share?.access ?? "anyone",
    emails: share?.emails ?? [],
    tabs: share?.tabs ?? ALL_SHAREABLE_TABS,
    listingUrl: share?.listingUrl ?? "",
  };
  const listingUrl = normalizeListingUrl(value.listingUrl);
  // Flagged once they leave the field, not while they type.
  const [listingTouched, setListingTouched] = useState(false);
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
      [...value.tabs].sort().join() !== [...share.tabs].sort().join() ||
      listingUrl !== share.listingUrl);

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
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      notify.error("Couldn't copy the link", {
        description: "Your browser blocked the clipboard. Select the link and copy it instead.",
      });
      return false;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    return true;
  };

  const submit = async () => {
    const saved = await save
      .mutateAsync({
        reportId,
        access: value.access,
        emails: value.emails,
        tabs: value.tabs,
        listingUrl: value.listingUrl,
      })
      .catch(() => null);
    if (!saved) return;
    setDraft(null);
    // A new link goes straight to the clipboard.
    if (!share) {
      const copiedLink = await copy(`${window.location.origin}${sharePath(saved.token)}`);
      notify.success("Share link created", {
        description: copiedLink ? "Copied to your clipboard." : undefined,
      });
    } else {
      notify.success("Share settings saved", { description: "The link stays the same." });
    }
  };

  const needsEmails = value.access === "restricted" && value.emails.length === 0;
  const needsTabs = value.tabs.length === 0;
  const badListingUrl = listingUrl === undefined;

  return (
    <>
      <DialogHeader>
        <DialogMedia tone="info">
          <Share2Icon />
        </DialogMedia>
        <DialogTitle>Share analysis</DialogTitle>
        <DialogDescription>
          People with the link see the tabs you choose, view only. Marketing,
          Playbook, Video, your private note and chat stay with you.
        </DialogDescription>
      </DialogHeader>

      {/* Once loaded, the skeleton goes and the form eases in where it
          was. */}
      <AnimatePresence mode="wait" initial={false}>
      {shareQuery.isPending ? (
        <motion.div
          key="loading"
          className="min-w-0"
          exit={{ opacity: 0, transition: { duration: 0 } }}
        >
          <ShareFormSkeleton />
        </motion.div>
      ) : (
        <motion.div
          key="form"
          className="min-w-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.3, ease: "easeOut" } }}
        >
          {/* Spacing sits inside each section (pt-*), so sections that come
              and go (Collapse) slide everything below instead of jumping.
              Wide screens: what on the left, who and the link on the right,
              so the dialog grows sideways instead of down the screen. */}
          <div className="grid gap-x-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">What to share</p>
              <span className="flex items-center gap-1 text-xs text-foreground/55 tabular-nums">
                {value.tabs.length} of {SHAREABLE_TABS.length}
                <Button
                  variant="link"
                  size="xs"
                  className="h-auto px-1 text-xs"
                  onClick={() =>
                    setDraft({
                      ...value,
                      tabs:
                        value.tabs.length === SHAREABLE_TABS.length
                          ? ["overview"]
                          : ALL_SHAREABLE_TABS,
                    })
                  }
                >
                  {value.tabs.length === SHAREABLE_TABS.length ? "Only overview" : "Select all"}
                </Button>
              </span>
            </div>
            <ToggleTiles
              label="Tabs to share"
              items={TAB_TILES}
              value={value.tabs}
              onChange={(tabs) => setDraft({ ...value, tabs })}
              className="mt-2 sm:grid-cols-4 md:grid-cols-3"
            />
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

          <div className="md:border-l md:pl-8">
          <div className="space-y-2 pt-5 md:pt-0">
            <p className="text-sm font-medium">Who can view</p>
            <SegmentedChoice
              label="Who can view"
              options={ACCESS_OPTIONS}
              value={value.access}
              onChange={(access) => setDraft({ ...value, access })}
            />
            <p className="text-xs text-foreground/55">{ACCESS_NOTE[value.access]}</p>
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

          <div className="pt-5">
            <Label htmlFor="share-listing">
              Listing link <span className="font-normal text-foreground/55">(optional)</span>
            </Label>
            <Input
              id="share-listing"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_LISTING_URL}
              placeholder="realtor.ca/real-estate/…"
              value={value.listingUrl}
              aria-invalid={listingTouched && badListingUrl ? true : undefined}
              aria-describedby="share-listing-note"
              onChange={(e) => setDraft({ ...value, listingUrl: e.target.value })}
              onBlur={() => setListingTouched(true)}
              className="mt-2"
            />
            <p
              id="share-listing-note"
              className={
                listingTouched && badListingUrl
                  ? "pt-2 text-xs text-destructive"
                  : "pt-2 text-xs text-foreground/55"
              }
            >
              {listingTouched && badListingUrl
                ? "Enter the listing's web address, like realtor.ca/real-estate/…"
                : "The address on the shared page opens it. Empty: Google Maps."}
            </p>
          </div>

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
                  onClick={async () => {
                    if (url && (await copy(url))) notify.success("Link copied");
                  }}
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
              {/* Restricted links only open for the people named. */}
              {url && share?.access === "anyone" && (
                <SocialShare
                  url={url}
                  label="Post it"
                  subject="Neighbourhood analysis for this home"
                  text="What's around this home: amenities, schools, commute, safety and more."
                  className="pt-3"
                />
              )}
              <Collapse open={changed}>
                <p className="pt-2 text-xs text-foreground/60">
                  Save to apply your changes; the link stays the same.
                </p>
              </Collapse>
            </div>
          </Collapse>
          </div>
          </div>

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
              disabled={
                shareQuery.isPending ||
                save.isPending ||
                needsEmails ||
                needsTabs ||
                badListingUrl
              }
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
