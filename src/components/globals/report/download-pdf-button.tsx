"use client";

import { cn } from "cn";
import {
  AlertCircleIcon,
  BookOpenTextIcon,
  CalculatorIcon,
  DownloadIcon,
  FileDownIcon,
  GaugeIcon,
  GraduationCapIcon,
  HouseIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MegaphoneIcon,
  MoonIcon,
  PresentationIcon,
  RouteIcon,
  SendIcon,
  ShieldCheckIcon,
  StoreIcon,
  SunIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState } from "react";
import { useTravelMode } from "@/components/globals/travel-mode";
import { notify } from "@/lib/notify";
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
import {
  AgentBrandingTab,
  useBrandingDraft,
} from "@/components/globals/branding/agent-branding-tab";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  isPdfSectionId,
  isSellerPdfSection,
  PDF_SECTIONS,
  type PdfSectionId,
} from "@/lib/pdf-sections";
import { useSellerTools } from "./seller-tools";
import {
  SegmentedChoice,
  SegmentedTabsList,
  ToggleTiles,
} from "@/components/globals/option-tiles";
import { SECTION_ACCENT } from "./section-theme";

/** Each PDF section's icon and colour: the same ones its tab uses. */
const SECTION_LOOK: Record<PdfSectionId, { icon: LucideIcon; accent: string }> = {
  scores: { icon: GaugeIcon, accent: SECTION_ACCENT.overview },
  overview: { icon: LayoutDashboardIcon, accent: SECTION_ACCENT.overview },
  story: { icon: BookOpenTextIcon, accent: SECTION_ACCENT.neighbourhood },
  amenities: { icon: StoreIcon, accent: SECTION_ACCENT.amenities },
  commute: { icon: RouteIcon, accent: SECTION_ACCENT.commute },
  schools: { icon: GraduationCapIcon, accent: SECTION_ACCENT.schools },
  safety: { icon: ShieldCheckIcon, accent: SECTION_ACCENT.safety },
  neighbourhood: { icon: UsersIcon, accent: SECTION_ACCENT.neighbourhood },
  upside: { icon: TrendingUpIcon, accent: SECTION_ACCENT.upside },
  finance: { icon: CalculatorIcon, accent: SECTION_ACCENT.calculators },
  marketing: { icon: MegaphoneIcon, accent: SECTION_ACCENT.marketing },
  campaign: { icon: SendIcon, accent: SECTION_ACCENT.marketing },
  playbook: { icon: PresentationIcon, accent: SECTION_ACCENT.playbook },
  details: { icon: HouseIcon, accent: "#475569" },
};

/** The PDF's colours: light pages, or dark ones (maps too). */
const PDF_THEMES = [
  { id: "light", label: "Light", icon: SunIcon },
  { id: "dark", label: "Dark", icon: MoonIcon },
] as const;
type PdfTheme = (typeof PDF_THEMES)[number]["id"];

const SECTION_TILES = PDF_SECTIONS.map((s) => ({ id: s.id, label: s.label, ...SECTION_LOOK[s.id] }));

/**
 * Sections the agent left out last time. Stored as the left-out ones, so a
 * section added later starts ticked.
 */
const STORAGE_KEY = "pdf:excluded-sections:v1";

function readExcluded(): Set<PdfSectionId> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return new Set(
      Array.isArray(raw)
        ? raw.filter(
            (x): x is PdfSectionId =>
              typeof x === "string" && isPdfSectionId(x),
          )
        : [],
    );
  } catch {
    return new Set();
  }
}

function writeExcluded(excluded: Set<PdfSectionId>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...excluded]));
  } catch {
    // Storage blocked: the choice applies to this download only.
  }
}

/** File name from the server's Content-Disposition, if it sent one. */
function fileName(res: Response) {
  const match = res.headers
    .get("content-disposition")
    ?.match(/filename="?([^";]+)"?/);
  return match?.[1] ?? "property-report.pdf";
}

/**
 * The server doesn't report how far along the layout is, so the wait is an
 * estimate: it eases toward this share over a few seconds and never stalls
 * at a fixed point. The file's own download fills the rest.
 */
const BUILD_SHARE = 90;
const BUILD_EASE_MS = 8_000;

/**
 * Downloads the report as a PDF file (built on the server). First a dialog
 * picks the sections (remembered for next time); while it builds, the button
 * becomes a progress bar of the same size. The AI copy follows the selected
 * travel mode.
 */
export function DownloadPdfButton({
  reportId,
  disabled,
  label = "PDF",
  className,
  iconOnlyOnPhones = false,
}: {
  reportId: string;
  disabled?: boolean;
  label?: string;
  className?: string;
  /** Below the sm breakpoint: the icon alone (the label stays for screen readers). */
  iconOnlyOnPhones?: boolean;
}) {
  const { mode } = useTravelMode();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"report" | "agent">("report");
  const brand = useBrandingDraft();
  const [excluded, setExcluded] = useState<Set<PdfSectionId>>(new Set());
  // Starts as the app's theme each time the dialog opens: dark mode, dark PDF.
  const { resolvedTheme } = useTheme();
  const [pdfTheme, setPdfTheme] = useState<PdfTheme>("light");
  const themeLabelId = useId();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const ticker = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(ticker.current), []);

  // Marketing, campaign and playbook are Pro: not offered without it.
  const seller = useSellerTools() === true;
  const offered = seller
    ? PDF_SECTIONS
    : PDF_SECTIONS.filter((s) => !isSellerPdfSection(s.id));
  const tiles = SECTION_TILES.filter((t) => offered.some((s) => s.id === t.id));
  const included = offered.filter((s) => !excluded.has(s.id));

  const openDialog = () => {
    // Read on open (not during render): storage only exists in the browser.
    setExcluded(readExcluded());
    setPdfTheme(resolvedTheme === "dark" ? "dark" : "light");
    brand.reset();
    void brand.query.refetch();
    setTab("report");
    setOpen(true);
  };

  const download = async () => {
    if (included.length === 0) return;
    // The agent's edits go into this PDF, so save them first.
    if (brand.error) {
      setTab("agent");
      return;
    }
    try {
      await brand.saveIfChanged();
    } catch {
      setTab("agent"); // the tab shows the error
      return;
    }
    writeExcluded(excluded);
    setOpen(false);
    setState("loading");
    setProgress(0);
    const started = Date.now();
    clearInterval(ticker.current);
    ticker.current = setInterval(() => {
      const t = Date.now() - started;
      setProgress(BUILD_SHARE * (1 - Math.exp(-t / (BUILD_EASE_MS / 3))));
    }, 150);

    try {
      const query = new URLSearchParams({ mode });
      if (pdfTheme === "dark") query.set("theme", "dark");
      // Everything ticked: no filter, so new sections are never dropped.
      if (excluded.size > 0) {
        query.set("sections", included.map((s) => s.id).join(","));
      }
      const res = await fetch(`/api/reports/${reportId}/pdf?${query}`);
      clearInterval(ticker.current);
      if (!res.ok || !res.body) throw new Error(`PDF ${res.status}`);

      // The file itself: real progress when the size is known.
      const total = Number(res.headers.get("content-length")) || 0;
      const reader = res.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;
      setProgress((p) => Math.max(p, BUILD_SHARE));
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) {
          setProgress(
            BUILD_SHARE + (100 - BUILD_SHARE) * Math.min(1, received / total),
          );
        }
      }
      setProgress(100);

      const url = URL.createObjectURL(
        new Blob(chunks, { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName(res);
      document.body.append(link);
      link.click();
      link.remove();
      // Give the browser a moment to start the download before freeing it.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      notify.success("Your PDF is downloading", { id: toastId, description: link.download });
      setState("idle");
    } catch (error) {
      clearInterval(ticker.current);
      console.error("[pdf]", error);
      notify.error("Couldn't make the PDF", {
        id: toastId,
        description: "Try again in a moment.",
      });
      setState("error");
    }
  };

  const loading = state === "loading";
  const percent = Math.round(progress);
  const toastId = `pdf:${reportId}`;
  useEffect(() => {
    if (loading) {
      notify.loading("Preparing your PDF", { id: toastId, progress: percent });
    }
  }, [loading, percent, toastId]);

  return (
    <>
      {loading ? (
        // Progress is in a toast; the button just shows it's busy.
        <Button disabled className={className} title={iconOnlyOnPhones ? "Preparing PDF" : undefined}>
          <Spinner data-icon={iconOnlyOnPhones ? undefined : "inline-start"} />
          <span className={cn(iconOnlyOnPhones && "max-sm:sr-only")}>Preparing PDF…</span>
        </Button>
      ) : (
        <Button
          onClick={openDialog}
          disabled={disabled}
          variant={state === "error" ? "destructive" : "default"}
          className={className}
          title={iconOnlyOnPhones ? (state === "error" ? "Try again" : label) : undefined}
        >
          {/* Icon-only on phones: no inline-start padding, so it's centred. */}
          {state === "error" ? (
            <AlertCircleIcon data-icon={iconOnlyOnPhones ? undefined : "inline-start"} />
          ) : (
            <DownloadIcon data-icon={iconOnlyOnPhones ? undefined : "inline-start"} />
          )}
          <span className={cn(iconOnlyOnPhones && "max-sm:sr-only")}>
            {state === "error" ? "Try again" : label}
          </span>
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid-cols-1 sm:max-w-xl">
          <DialogHeader>
            <DialogMedia>
              <FileDownIcon />
            </DialogMedia>
            <DialogTitle>Download PDF</DialogTitle>
            <DialogDescription>
              {tab === "report"
                ? "Tap a section to leave it out. We remember your picks."
                : "Who the PDF is from: shown at the bottom left of every page."}
            </DialogDescription>
          </DialogHeader>

          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <SegmentedTabsList
              items={[
                { value: "report", label: "Analysis data" },
                { value: "agent", label: "Agent / broker" },
              ]}
            />
            <TabsContent value="report" className="space-y-3 pt-3">
              <ToggleTiles
                label="Sections in the PDF"
                density="compact"
                items={tiles}
                value={included.map((s) => s.id)}
                onChange={(ids) => {
                  const on = new Set(ids);
                  setExcluded(new Set(offered.filter((s) => !on.has(s.id)).map((s) => s.id)));
                }}
                className="grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3"
              />

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <span id={themeLabelId} className="text-sm font-medium">
                  PDF colours
                </span>
                <SegmentedChoice
                  labelledBy={themeLabelId}
                  size="sm"
                  options={PDF_THEMES}
                  value={pdfTheme}
                  onChange={setPdfTheme}
                  className="w-full sm:w-56"
                />
              </div>

              <div className="flex items-center gap-1 text-xs text-foreground/60">
                <span className="mr-auto">
                  {included.length} of {offered.length} sections
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setExcluded(new Set())}
                  disabled={excluded.size === 0}
                >
                  Select all
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    setExcluded(new Set(offered.map((s) => s.id)))
                  }
                  disabled={included.length === 0}
                >
                  Clear
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="agent" className="pt-3">
              <AgentBrandingTab draft={brand} />
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              onClick={download}
              disabled={included.length === 0 || brand.saving}
            >
              {brand.saving ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <DownloadIcon data-icon="inline-start" />
              )}
              Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
