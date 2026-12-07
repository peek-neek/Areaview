"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircleIcon, DownloadIcon, ClapperboardIcon } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AgentBrandingTab,
  useBrandingDraft,
} from "@/components/globals/branding/agent-branding-tab";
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
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { SegmentedTabsList } from "@/components/globals/option-tiles";
import {
  currentRender,
  isRenderActive,
  type VideoSection,
  videoVersion,
} from "@/lib/video";
import { useTRPC } from "@/trpc/client";
import { errorText, notify } from "@/lib/notify";
// The route redirects to a signed download URL.
import { startDownload, trackVideoExport, videoDownloadUrl } from "./build-toasts";


/**
 * Download the MP4, the same way as the PDF: a dialog first (who the video
 * is from, on its closing card), then the button becomes a progress bar of
 * the same size while it exports, and the file downloads when it's ready.
 * An export already made with this script and branding downloads at once.
 */
export function VideoDownload({
  reportId,
  video,
}: {
  reportId: string;
  /** The live section (not memoized), so progress updates show. */
  video: VideoSection;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const exportVideo = useMutation(
    trpc.report.renderVideo.mutationOptions({
      onError: (error) =>
        notify.error("Couldn't start the MP4 export", { description: errorText(error) }),
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: trpc.report.byId.queryKey({ id: reportId }),
        }),
    }),
  );
  const brand = useBrandingDraft();
  const [open, setOpen] = useState(false);
  const downloadUrl = videoDownloadUrl(reportId);

  const render = video.render;
  const current = currentRender(video);
  const serverRendering = isRenderActive(video);
  const rendering = serverRendering || exportVideo.isPending;
  // Progress, the result and the download (when this page asked) are a
  // toast (build-toasts), so they carry on if the agent leaves.
  useEffect(() => {
    if (serverRendering) trackVideoExport(reportId);
  }, [serverRendering, reportId]);

  const openDialog = () => {
    brand.reset();
    void brand.query.refetch();
    setOpen(true);
  };

  const download = async () => {
    if (brand.error) return;
    try {
      // The closing card uses what's saved, so save edits first.
      await brand.saveIfChanged();
    } catch {
      return; // the tab shows the error
    }
    setOpen(false);
    const result = await exportVideo.mutateAsync({ id: reportId }).catch(() => null);
    if (!result) return; // a toast says why
    if (result.ready) {
      startDownload(downloadUrl);
      notify.success("Downloading your MP4");
    } else trackVideoExport(reportId, true);
  };

  const failed =
    render?.status === "failed" && render.version === videoVersion(video);
  const outdated = render?.status === "ready" && !current;

  return (
    <div className="mx-auto mt-4 flex w-full max-w-[22rem] flex-col gap-1.5">
      {rendering ? (
        // Progress is in a toast; the button just shows it's busy.
        <Button className="w-full" disabled>
          <Spinner data-icon="inline-start" />
          Exporting MP4…
        </Button>
      ) : (
        <Button
          className="w-full"
          variant={failed ? "destructive" : "default"}
          onClick={openDialog}
        >
          {failed ? (
            <AlertCircleIcon data-icon="inline-start" />
          ) : (
            <DownloadIcon data-icon="inline-start" />
          )}
          {failed ? "Try again" : "Download MP4"}
        </Button>
      )}

      {rendering ? (
        <p className="text-xs text-muted-foreground">
          Usually 2 to 4 minutes. It downloads when it&apos;s ready, even if
          you go to another page.
        </p>
      ) : failed ? (
        <p className="text-xs text-destructive">
          {render?.error ?? "The last export didn't finish."}
        </p>
      ) : current?.status === "ready" ? (
        <p className="text-center text-xs text-muted-foreground tabular-nums">
          {current.sizeBytes != null &&
            `${(current.sizeBytes / 1e6).toFixed(1)} MB · `}
          1080 × 1920 · 30 fps
        </p>
      ) : outdated ? (
        <p className="text-xs text-muted-foreground">
          The script changed since the last export, so it&apos;s made again.
        </p>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid-cols-1 sm:max-w-xl">
          <DialogHeader>
            <DialogMedia>
              <ClapperboardIcon />
            </DialogMedia>
            <DialogTitle>Download MP4</DialogTitle>
            <DialogDescription>
              Who the video is from: shown on its closing card.
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="agent">
            <SegmentedTabsList
              items={[{ value: "agent", label: "Agent / broker" }]}
            />
            <TabsContent value="agent" className="pt-3">
              <AgentBrandingTab draft={brand} />
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button onClick={download} disabled={brand.saving}>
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
    </div>
  );
}
