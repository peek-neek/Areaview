"use client";

import { CheckIcon, LinkIcon, MailIcon, Share2Icon } from "lucide-react";
import { cn } from "cn";
import { useState } from "react";
import { useHydrated } from "@/components/globals/travel-mode";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { notify } from "@/lib/notify";

/** The brands' own marks (lucide has none), drawn at the icon size. */
const MARKS = {
  facebook:
    "M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07",
  x: "M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.63 7.58H.49l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.48 3.24H4.3l13.31 17.41Z",
  whatsapp:
    "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.48-8.4",
  linkedin:
    "M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z",
} as const;

function Mark({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d={path} />
    </svg>
  );
}

/** Where each network's "share" page lives, prefilled. */
export function shareTargets(url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  return [
    { id: "facebook", label: "Facebook", path: MARKS.facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { id: "x", label: "X", path: MARKS.x, href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { id: "whatsapp", label: "WhatsApp", path: MARKS.whatsapp, href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
    { id: "linkedin", label: "LinkedIn", path: MARKS.linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ] as const;
}

/**
 * One-tap sharing: the networks, email, copy link, and the phone's own share
 * sheet where there is one. `url` defaults to the page itself.
 */
export function SocialShare({
  url: givenUrl,
  text,
  subject,
  label = "Share",
  className,
}: {
  url?: string;
  /** The words that go with the link. */
  text: string;
  /** The email's subject line. */
  subject: string;
  label?: string;
  className?: string;
}) {
  // After hydration: the browser's own URL and share sheet.
  const hydrated = useHydrated();
  const pageUrl = hydrated ? window.location.href.split("#")[0]! : null;
  const canShare = hydrated && typeof navigator.share === "function";
  const [copied, setCopied] = useState(false);
  const url = givenUrl ?? pageUrl;
  if (!url) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify.error("Couldn't copy the link", { description: "Copy it from the address bar instead." });
    }
  };

  const iconButton = (id: string, name: string, icon: React.ReactNode, props: React.ComponentProps<typeof Button>) => (
    <Tooltip key={id}>
      <TooltipTrigger
        render={<Button variant="outline" size="icon-sm" aria-label={name} data-track="share" {...props} />}
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-xs font-medium text-foreground/60">{label}</span>
      <ButtonGroup>
        {shareTargets(url, text).map((t) =>
          iconButton(t.id, `Share on ${t.label}`, <Mark path={t.path} />, {
            nativeButton: false,
            render: <a href={t.href} target="_blank" rel="noopener noreferrer" />,
          }),
        )}
        {iconButton("email", "Share by email", <MailIcon />, {
          nativeButton: false,
          render: (
            <a href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`} />
          ),
        })}
        {iconButton("copy", copied ? "Copied" : "Copy link", copied ? <CheckIcon /> : <LinkIcon />, {
          onClick: () => void copy(),
        })}
        {canShare &&
          iconButton("more", "More ways to share", <Share2Icon />, {
            onClick: () => void navigator.share({ title: subject, text, url }).catch(() => {}),
          })}
      </ButtonGroup>
    </div>
  );
}
