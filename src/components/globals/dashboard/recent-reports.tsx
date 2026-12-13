"use client";

import {
  useMutation,
  useQueries,
  useQueryClient,
} from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { CircleCheckIcon, FileTextIcon, HistoryIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { startNavigationProgress } from "@/components/globals/top-progress";
import { formatTouredDay, Stars } from "@/components/globals/report/your-take";
import { errorText, notify } from "@/lib/notify";
import { useTRPC } from "@/trpc/client";

const SHOWN = 10;

const noop = () => () => {};
/** False in the server render and hydration, true once in the browser. */
const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

/** "2 hours ago", "yesterday", "3 days ago". */
const ago = (date: Date | string) => {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" });
  if (minutes < 60) return rtf.format(-Math.max(minutes, 1), "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / (60 * 24)), "day");
};

/**
 * Under the address search: the analyses they last opened, to pick up
 * where they left off, with what they made of each (toured, stars). One
 * row that scrolls sideways; hover a card to take it off the list.
 * Nothing until they've opened one.
 */
export function RecentReports() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const listKey = trpc.report.list.queryKey();
  // Read only in the browser: a query made during the server render leaves
  // an empty cache entry that the sidebar's prefetched list can't fill, so
  // the sidebar refetched on the server without the agent's cookies
  // (UNAUTHORIZED, "Switched to client rendering"). By the time this mounts
  // the sidebar's list is in the cache, so nothing is fetched twice.
  const mounted = useMounted();
  const data = useQueries({
    queries: (mounted ? [null] : []).map(() =>
      trpc.report.list.queryOptions(),
    ),
  })[0]?.data;
  const forget = useMutation(trpc.report.forgetOpened.mutationOptions());

  const recent = (data ?? [])
    .filter((r) => r.lastOpenedAt)
    .sort((a, b) => new Date(b.lastOpenedAt!).getTime() - new Date(a.lastOpenedAt!).getTime())
    .slice(0, SHOWN);
  if (recent.length === 0) return null;

  const remove = (id: string) => {
    const before = queryClient.getQueryData(listKey);
    queryClient.setQueryData(listKey, (old) =>
      old?.map((r) => (r.id === id ? { ...r, lastOpenedAt: null } : r)),
    );
    forget.mutate(
      { id },
      {
        onError: (error) => {
          queryClient.setQueryData(listKey, before);
          notify.error("Couldn't remove it", { description: errorText(error) });
        },
      },
    );
  };

  return (
    <section aria-labelledby="recent-title" className="mt-8">
      <h2 id="recent-title" className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-foreground/60">
        <HistoryIcon aria-hidden className="size-3.5" />
        Recently opened
      </h2>
      <ul className="-mx-1 flex snap-x scroll-px-1 gap-2 overflow-x-auto overscroll-x-contain scroll-fade-x no-scrollbar px-1 py-0.5">
        {recent.map((r) => {
          const full = r.property?.formattedAddress ?? r.inputAddress;
          const [street, ...rest] = full.split(",").map((s) => s.trim());
          const place = r.property?.city ?? rest.find((s) => s !== "Canada") ?? "";
          const title = r.name ?? street;
          return (
            <li key={r.id} className="group/recent relative w-60 shrink-0 snap-start">
              <Item
                variant="outline"
                size="sm"
                className="h-full flex-nowrap items-start bg-card pr-8 transition-colors hover:bg-muted/60"
                render={<Link href={`/reports/${r.id}`} title={full} onNavigate={startNavigationProgress} />}
              >
                <ItemMedia variant="icon" className="mt-0.5">
                  <FileTextIcon aria-hidden />
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0.5">
                  <ItemTitle className="w-full truncate">{title}</ItemTitle>
                  <ItemDescription className="truncate text-xs">
                    {[place, ago(r.lastOpenedAt!)].filter(Boolean).join(" · ")}
                  </ItemDescription>
                  {(r.touredAt || r.rating != null) && (
                    <span className="mt-0.5 flex items-center gap-2 text-xs whitespace-nowrap text-foreground/60">
                      {r.touredAt && (
                        <span className="flex items-center gap-1">
                          <CircleCheckIcon aria-hidden className="size-3 text-emerald-600" />
                          Toured {formatTouredDay(r.touredAt)}
                        </span>
                      )}
                      {r.rating != null && <Stars value={r.rating} />}
                    </span>
                  )}
                </ItemContent>
              </Item>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => remove(r.id)}
                      aria-label={`Remove ${title} from recently opened`}
                      className="absolute top-1.5 right-1.5 text-foreground/50 opacity-0 transition-opacity group-hover/recent:opacity-100 focus-visible:opacity-100 hover:text-foreground pointer-coarse:opacity-100"
                    />
                  }
                >
                  <XIcon />
                </TooltipTrigger>
                <TooltipContent>Remove from recently opened</TooltipContent>
              </Tooltip>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
