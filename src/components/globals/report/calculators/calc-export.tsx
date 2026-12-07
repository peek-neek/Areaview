"use client";

// "Download" for a calculator: a PNG made in the browser (no server, no
// cost), ready to text or email to a client. The calculator is captured as
// it looks on screen, between a header (which calculator, the address, the
// date) and a footer (who prepared it). It downloads straight away on every
// device (no share sheet), with its progress in a toast like the PDF's.
import { useQueryClient } from "@tanstack/react-query";
import { DownloadIcon, type LucideIcon } from "lucide-react";
import { type RefObject, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AREAVIEW, type Branding } from "@/lib/branding";
import { notify } from "@/lib/notify";
import { useTRPC } from "@/trpc/client";
import { useReportAccess } from "../report-access";

/** Mark elements that only make sense on screen ("Results update as you type"). */
export const EXPORT_HIDE = { "data-export-hide": "" } as const;

type Frame = { width: number; date: string; branding: Branding };

const nextFrame = () =>
  new Promise((r) => requestAnimationFrame(() => r(null)));

export function CalcExportButton({
  target,
  title,
  group,
  color,
  icon: Icon,
  address,
}: {
  /** The calculator (inputs and results) to capture. */
  target: RefObject<HTMLElement | null>;
  title: string;
  group: string;
  color: string;
  icon: LucideIcon;
  /** The home's address, when there is one. */
  address?: string | null;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const access = useReportAccess();
  const [frame, setFrame] = useState<Frame | null>(null);
  const [failed, setFailed] = useState(false);

  // The agent's branding: handed to a shared link; fetched for the owner;
  // Areaview's when there's none (or no one is signed in).
  const brandingNow = async (): Promise<Branding> => {
    if (access.branding) return access.branding;
    if (access.readOnly) return { kind: "areaview" };
    try {
      return (await queryClient.fetchQuery(trpc.branding.get.queryOptions()))
        .applied;
    } catch {
      return { kind: "areaview" };
    }
  };

  const run = async () => {
    const node = target.current;
    if (!node || frame) return;
    setFailed(false);
    const toastId = `calc-image:${title}`;
    // Each step's share of the work; a frame between them lets the toast
    // repaint before the next (heavy) capture starts.
    const step = async (progress: number) => {
      notify.loading("Preparing your image", { id: toastId, progress });
      await nextFrame();
    };
    try {
      await step(5);
      const branding = await brandingNow();
      await step(15);
      const date = new Date().toLocaleDateString("en-CA", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      // Header and footer render off-screen at the calculator's width.
      flushSync(() => setFrame({ width: node.offsetWidth, date, branding }));
      await nextFrame();
      const header = document.getElementById("calc-export-header");
      const footer = document.getElementById("calc-export-footer");
      if (!header || !footer) throw new Error("export frame missing");

      // A copied <select> shows its first option unless the chosen one
      // carries the `selected` attribute (React only sets the property).
      for (const select of node.querySelectorAll("select")) {
        for (const option of select.options)
          option.toggleAttribute("selected", option.selected);
      }
      const { domToCanvas } = await import("modern-screenshot");
      const background =
        getComputedStyle(document.body).backgroundColor || "#ffffff";
      const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      // Real CSS properties only. Tailwind v4 puts hundreds of custom
      // properties on every element; copying them all freezes the page,
      // and computed values already have var() resolved.
      const includeStyleProperties = Array.from(
        getComputedStyle(document.documentElement),
      ).filter((p) => !p.startsWith("--"));
      const options = {
        scale,
        includeStyleProperties,
        backgroundColor: background,
        // Keep layout, blank out screen-only bits.
        onCloneEachNode: (cloned: Node) => {
          if (!(cloned instanceof HTMLElement)) return;
          if (cloned.hasAttribute("data-export-hide")) {
            cloned.style.visibility = "hidden";
          }
          // A sticky panel would keep its scroll offset in the picture.
          if (cloned.style.position === "sticky") {
            cloned.style.position = "static";
          }
        },
      };
      // Fit-mode panes (a screen tall, scrolling inside) open to their full
      // height for the picture, so nothing below their fold is cut off.
      node.setAttribute("data-exporting", "");
      await nextFrame();
      let parts: Awaited<ReturnType<typeof domToCanvas>>[];
      try {
        await step(25);
        const headerPart = await domToCanvas(header, options);
        await step(40);
        const body = await domToCanvas(node, options);
        await step(80);
        const footerPart = await domToCanvas(footer, options);
        parts = [headerPart, body, footerPart];
      } finally {
        node.removeAttribute("data-exporting");
      }

      const pad = Math.round(24 * scale);
      const gap = Math.round(16 * scale);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(...parts.map((p) => p.width)) + pad * 2;
      canvas.height =
        parts.reduce((h, p) => h + p.height, 0) + pad * 2 + gap * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      let y = pad;
      for (const p of parts) {
        ctx.drawImage(p, pad, y);
        y += p.height + gap;
      }

      await step(90);
      const blob = await new Promise<Blob | null>((r) =>
        canvas.toBlob(r, "image/png"),
      );
      if (!blob) throw new Error("no image");
      const name =
        `${[title, address?.split(",")[0]].filter(Boolean).join(" - ")}.png`.replace(
          /[\\/:*?"<>|]+/g,
          "",
        );
      await step(100);

      // A plain download everywhere (phones too): no share sheet to pick
      // "Save Image" from. In the page, so every browser follows it.
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      // Give the browser a moment to start the download before freeing it.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      notify.success("Your image is downloading", {
        id: toastId,
        description: name,
      });
    } catch (error) {
      console.error("Calculator image failed", error);
      setFailed(true);
      notify.error("Couldn't make the image", {
        id: toastId,
        description: "Try again in a moment.",
      });
    } finally {
      setFrame(null);
    }
  };

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={run}
              disabled={frame != null}
              aria-label={
                failed ? "Download failed, try again" : "Download as image"
              }
              className={failed ? "text-destructive" : undefined}
            />
          }
        >
          {frame ? <Spinner /> : <DownloadIcon />}
        </TooltipTrigger>
        <TooltipContent>
          {failed
            ? "Couldn't make the image. Try again"
            : "Download as image, to send to a client"}
        </TooltipContent>
      </Tooltip>
      {frame &&
        createPortal(
          <div
            aria-hidden
            className="pointer-events-none fixed top-0 -left-[10000px] space-y-4"
            style={{ width: frame.width }}
          >
            <ExportHeader
              title={title}
              group={group}
              color={color}
              icon={Icon}
              address={address}
              date={frame.date}
            />
            <ExportFooter branding={frame.branding} />
          </div>,
          document.body,
        )}
    </>
  );
}

function ExportHeader({
  title,
  group,
  color,
  icon: Icon,
  address,
  date,
}: {
  title: string;
  group: string;
  color: string;
  icon: LucideIcon;
  address?: string | null;
  date: string;
}) {
  return (
    <div
      id="calc-export-header"
      className="flex items-center gap-4 bg-card px-5 py-4 shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
      style={{
        backgroundImage: `linear-gradient(100deg, color-mix(in oklch, ${color} 10%, transparent), transparent 60%)`,
      }}
    >
      <span
        className="grid size-12 shrink-0 place-items-center text-white [&_svg]:size-6"
        style={{ backgroundColor: color }}
      >
        <Icon />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className="text-xs font-semibold tracking-wide uppercase"
          style={{ color }}
        >
          {group}
        </p>
        <p className="text-xl leading-tight font-semibold tracking-tight">
          {title}
        </p>
        {address && (
          <p className="truncate text-sm text-foreground/60">{address}</p>
        )}
      </div>
      <p className="shrink-0 text-right text-xs text-foreground/55">
        Prepared
        <span className="block text-sm font-medium text-foreground">
          {date}
        </span>
      </p>
    </div>
  );
}

function ExportFooter({ branding }: { branding: Branding }) {
  const agent = branding.kind === "agent" ? branding : null;
  const contacts = agent
    ? [agent.phone, agent.email, agent.website].filter(Boolean)
    : [];
  return (
    <div
      id="calc-export-footer"
      className="flex items-center gap-4 border-t border-foreground/10 pt-4"
    >
      {agent?.logoSrc && (
        // eslint-disable-next-line @next/next/no-img-element -- captured to canvas; next/image adds nothing here
        <img
          src={agent.logoSrc}
          alt=""
          className="h-10 w-auto max-w-32 object-contain"
        />
      )}
      <div className="min-w-0 flex-1 text-xs text-foreground/60">
        {agent && (agent.brokerage || contacts.length > 0) ? (
          <>
            {agent.brokerage && (
              <p className="text-sm font-semibold text-foreground">
                {agent.brokerage}
              </p>
            )}
            {contacts.length > 0 && <p>{contacts.join(" · ")}</p>}
          </>
        ) : (
          <p>
            Made with{" "}
            <span className="font-semibold text-foreground">
              {AREAVIEW.name}
            </span>{" "}
            · areaview.co
          </p>
        )}
      </div>
      <p className="max-w-72 text-right text-[11px] leading-snug text-foreground/45">
        Estimates for discussion, not financial or legal advice. Lenders,
        insurers and lawyers confirm the final figures.
      </p>
    </div>
  );
}
