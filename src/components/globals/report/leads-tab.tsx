"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { cn } from "cn";
import {
  ArrowDownUpIcon,
  BadgeCheckIcon,
  CalendarCheckIcon,
  InboxIcon,
  LayoutGridIcon,
  LockIcon,
} from "lucide-react";
import { UpgradeToProButton } from "@/components/globals/dashboard/see-plans-prompt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LEAD_STATUS, LEAD_STATUSES, type LeadStatus } from "@/lib/lead-status";
import { formatPhone } from "@/lib/format-phone";
import { useTRPC } from "@/trpc/client";
import { useReveal } from "@/hooks/use-presence-open";
import { CopyButton } from "./copy-button";
import { chipClass } from "./amenities-tab";
import { LeadStatusDot, LeadStatusSelect } from "./lead-status-select";
import { tint } from "./section-theme";

const when = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});


/** "Tour request": when suits them and their note, on hover or focus. */
function TourRequest({
  lead,
}: {
  lead: { tourRequestedAt: Date | string | null; tourTimes: string | null; tourMessage: string | null };
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Badge
            tabIndex={0}
            className="cursor-default gap-1 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
          />
        }
      >
        <CalendarCheckIcon aria-hidden />
        Tour request
      </TooltipTrigger>
      <TooltipContent className="max-w-72 text-left">
        <p className="font-medium">{lead.tourTimes ?? "Any time"}</p>
        {lead.tourMessage && <p className="mt-1 opacity-80">&ldquo;{lead.tourMessage}&rdquo;</p>}
        {lead.tourRequestedAt && (
          <p className="mt-1 opacity-60">Asked {when.format(new Date(lead.tourRequestedAt))}</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

function Verified({ how }: { how: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="inline-flex text-primary" aria-label={`Verified by ${how}`} />}
      >
        <BadgeCheckIcon className="size-4" aria-hidden />
      </TooltipTrigger>
      <TooltipContent>Verified with a code sent by {how}</TooltipContent>
    </Tooltip>
  );
}

type StatusFilter = "all" | LeadStatus;

const SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  az: "Name A–Z",
  za: "Name Z–A",
} as const;
type Sort = keyof typeof SORTS;

const byName = new Intl.Collator("en-CA", { sensitivity: "base" });

// "Follow-up" is the agent's own status (dot picker); "Code" is whether
// the lead entered their verification code.
const LEAD_COLUMNS = ["Follow-up", "Name", "Email", "Phone", "Requested", "Code"] as const;

/**
 * People who asked for this report's PDF from its share link, with a check
 * on the email or phone they proved with a code (Pro).
 */
export function LeadsTab({ reportId }: { reportId: string }) {
  const trpc = useTRPC();
  const { data, isPending, isError } = useQuery({
    ...trpc.report.leads.queryOptions({ id: reportId }),
    // New leads arrive while the agent has the tab open.
    refetchInterval: 30_000,
  });
  const reveal = useReveal(isPending);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<Sort>("newest");

  if (isPending) {
    return (
      // The leads table itself: real headings, rows at their loaded height.
      <div
        className="overflow-hidden rounded-xl border bg-card"
        aria-busy="true"
        aria-label="Loading leads"
      >
        <Table>
          <TableHeader>
            <TableRow>
              {LEAD_COLUMNS.map((c) => (
                <TableHead key={c}>{c}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {[0, 1, 2].map((i) => (
              <TableRow key={i}>
                {LEAD_COLUMNS.map((c, j) => (
                  <TableCell key={c}>
                    <span className="flex h-6 items-center">
                      <Skeleton
                        className={cn("h-3.5", ["w-28", "w-24", "w-40", "w-28", "w-20", "w-16"][j])}
                      />
                    </span>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }
  if (isError) {
    return (
      <Empty className={cn("border bg-card", reveal)}>
        <EmptyHeader>
          <EmptyTitle>We couldn&apos;t load your leads</EmptyTitle>
          <EmptyDescription>Refresh the page to try again.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (!data.pro) {
    return (
      <Empty className={cn("border bg-card", reveal)}>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LockIcon />
          </EmptyMedia>
          <EmptyTitle>Get leads from your shared analyses</EmptyTitle>
          <EmptyDescription>
            On Pro, people who open your share link can get the full PDF or request a tour
            after confirming their email or phone. Their details land here, and you get an
            email for each one.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <UpgradeToProButton />
        </EmptyContent>
      </Empty>
    );
  }
  if (data.leads.length === 0) {
    return (
      <Empty className={cn("border bg-card", reveal)}>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>No leads yet</EmptyTitle>
          <EmptyDescription>
            Share this analysis on your listing page or an open-house QR code. Anyone who asks
            for the PDF or requests a tour shows up here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const counts = { all: data.leads.length, new: 0, interested: 0, contacted: 0 };
  for (const lead of data.leads) counts[lead.status]++;

  const time = (d: Date | string) => new Date(d).getTime();
  const shown = data.leads
    .filter((lead) => filter === "all" || lead.status === filter)
    .sort((x, y) => {
      switch (sort) {
        case "newest":
          return time(y.createdAt) - time(x.createdAt);
        case "oldest":
          return time(x.createdAt) - time(y.createdAt);
        case "az":
          return byName.compare(x.name, y.name);
        case "za":
          return byName.compare(y.name, x.name);
      }
    });

  return (
    <div className={cn("space-y-3", reveal)}>
      {/* Filter by follow-up status (with counts), and sort. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {/* Chips styled like the Amenities category filter. */}
          <ToggleGroup
            aria-label="Filter leads by status"
            value={[filter]}
            onValueChange={(v) => v[0] && setFilter(v[0] as StatusFilter)}
            spacing={1}
            className="flex flex-wrap justify-start"
          >
            <ToggleGroupItem value="all" className={cn(chipClass, "py-1.5 pl-1.5")}>
              <span
                aria-hidden
                className="grid size-6 place-items-center bg-foreground text-background [&_svg]:size-3.5"
              >
                <LayoutGridIcon />
              </span>
              All
              <span className="text-xs text-foreground/50 tabular-nums">{counts.all}</span>
            </ToggleGroupItem>
            {LEAD_STATUSES.map((s) => {
              const { color, label } = LEAD_STATUS[s];
              return (
                <ToggleGroupItem
                  key={s}
                  value={s}
                  className={cn(
                    chipClass,
                    "py-1.5 pl-1.5 data-pressed:shadow-[0_4px_12px_-8px_rgb(0_0_0/0.4)]",
                  )}
                  style={
                    filter === s
                      ? { borderColor: color, backgroundColor: tint(color, 6) }
                      : undefined
                  }
                >
                  <span
                    aria-hidden
                    className="grid size-6 place-items-center"
                    style={{ backgroundColor: tint(color, 14) }}
                  >
                    <LeadStatusDot status={s} />
                  </span>
                  {label}
                  <span className="text-xs text-foreground/50 tabular-nums">{counts[s]}</span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>
        <Select
          value={sort}
          onValueChange={(v) => v && setSort(v as Sort)}
          items={Object.entries(SORTS).map(([value, label]) => ({ value, label }))}
        >
          <SelectTrigger size="sm" aria-label="Sort leads" className="min-w-36">
            <ArrowDownUpIcon aria-hidden className="text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false}>
            {Object.entries(SORTS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {shown.length === 0 ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyTitle>
              No {filter === "all" ? "" : LEAD_STATUS[filter].label.toLowerCase()} leads
            </EmptyTitle>
            <EmptyDescription>
              Change a lead&apos;s follow-up status, or pick another filter.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={() => setFilter("all")}>
              Show all leads
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  {LEAD_COLUMNS.map((c) => (
                    <TableHead key={c}>{c}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <LeadStatusSelect
                        reportId={reportId}
                        leadId={lead.id}
                        name={lead.name}
                        status={lead.status}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        {lead.name}
                        {lead.tourRequestedAt && <TourRequest lead={lead} />}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5">
                        <Button
                          variant="link"
                          className="h-auto p-0"
                          nativeButton={false}
                          render={<a href={`mailto:${lead.email}`} />}
                        >
                          {lead.email}
                        </Button>
                        {lead.emailVerifiedAt && <Verified how="email" />}
                        <CopyButton text={lead.email} label="" name="email" />
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5">
                        <Button
                          variant="link"
                          className="h-auto p-0"
                          nativeButton={false}
                          render={<a href={`tel:${lead.phone}`} />}
                        >
                          {formatPhone(lead.phone)}
                        </Button>
                        {lead.phoneVerifiedAt && <Verified how="text" />}
                        <CopyButton text={formatPhone(lead.phone)} label="" name="phone number" />
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {when.format(new Date(lead.createdAt))}
                    </TableCell>
                    <TableCell>
                      {lead.verifiedAt ? (
                        <Badge variant="secondary">
                          Verified ({lead.phoneVerifiedAt ? "text" : "email"})
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Didn&apos;t finish
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
      )}
    </div>
  );
}
