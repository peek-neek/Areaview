"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleCheckIcon, FileTextIcon, HistoryIcon } from "lucide-react";
import Link from "next/link";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { startNavigationProgress } from "@/components/globals/top-progress";
import { formatTouredDay, Stars } from "@/components/globals/report/your-take";
import { useTRPC } from "@/trpc/client";

const SHOWN = 3;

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
 * where they left off, with what they made of each (toured, stars).
 * Nothing until they've opened one.
 */
export function RecentReports() {
  const trpc = useTRPC();
  const { data } = useQuery(trpc.report.list.queryOptions());
  const recent = (data ?? [])
    .filter((r) => r.lastOpenedAt)
    .sort((a, b) => new Date(b.lastOpenedAt!).getTime() - new Date(a.lastOpenedAt!).getTime())
    .slice(0, SHOWN);
  if (recent.length === 0) return null;

  return (
    <section aria-labelledby="recent-title" className="mt-8">
      <h2 id="recent-title" className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-foreground/60">
        <HistoryIcon aria-hidden className="size-3.5" />
        Recently opened
      </h2>
      <div className="grid gap-2 sm:grid-cols-3">
        {recent.map((r) => {
          const full = r.property?.formattedAddress ?? r.inputAddress;
          const [street, ...rest] = full.split(",").map((s) => s.trim());
          const place = r.property?.city ?? rest.find((s) => s !== "Canada") ?? "";
          return (
            <Item
              key={r.id}
              variant="outline"
              size="sm"
              className="bg-card transition-colors hover:bg-muted/60"
              render={<Link href={`/reports/${r.id}`} title={full} onNavigate={startNavigationProgress} />}
            >
              <ItemMedia variant="icon">
                <FileTextIcon aria-hidden />
              </ItemMedia>
              <ItemContent className="min-w-0 gap-0.5">
                <ItemTitle className="w-full truncate">{r.name ?? street}</ItemTitle>
                <ItemDescription className="truncate text-xs">
                  {[place, ago(r.lastOpenedAt!)].filter(Boolean).join(" · ")}
                </ItemDescription>
                {(r.touredAt || r.rating != null) && (
                  <span className="flex items-center gap-2 text-xs text-foreground/60">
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
          );
        })}
      </div>
    </section>
  );
}
