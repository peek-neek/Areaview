"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";

export function CopyButton({
  text,
  label = "Copy",
  name,
}: {
  text: string;
  /** Visible text; "" for an icon-only button (still named for readers). */
  label?: string;
  /** What's copied, for the icon-only button's name ("Copy email"). */
  name?: string;
}) {
  const [copied, setCopied] = useState(false);
  const iconOnly = label === "";
  return (
    <Button
      variant="ghost"
      size={iconOnly ? "icon-xs" : "xs"}
      aria-label={
        iconOnly ? (copied ? "Copied" : name ? `Copy ${name}` : "Copy") : undefined
      }
      title={iconOnly && name ? `Copy ${name}` : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          notify.error("Couldn't copy", {
            description: "Your browser blocked the clipboard. Select the text and copy it instead.",
          });
          return;
        }
        notify.success(name ? `Copied ${name}` : "Copied to clipboard");
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="text-foreground/65 print:hidden"
    >
      {copied ? (
        <CheckIcon data-icon="inline-start" />
      ) : (
        <CopyIcon data-icon="inline-start" />
      )}
      {/* {!iconOnly && (copied ? "Copied" : label)} */}
    </Button>
  );
}
