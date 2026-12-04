"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { BadgeCheckIcon, InboxIcon, LockIcon } from "lucide-react";
import { SeePlansButton } from "@/components/globals/dashboard/see-plans-prompt";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTRPC } from "@/trpc/client";
import { useReveal } from "@/hooks/use-presence-open";
import { CopyButton } from "./copy-button";

const when = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "+14162040199" → "(416) 204-0199". */
const formatPhone = (e164: string) => {
  const d = e164.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : e164;
};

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

const LEAD_COLUMNS = ["Name", "Email", "Phone", "Requested", "Status"] as const;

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
                        className={cn("h-3.5", ["w-24", "w-40", "w-28", "w-20", "w-16"][j])}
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
          <EmptyTitle>Get leads from your shared reports</EmptyTitle>
          <EmptyDescription>
            On Pro, people who open your share link can get the full PDF after confirming
            their email or phone. Their details land here, and you get an email for each one.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <SeePlansButton label="Upgrade to Pro" variant="default" />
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
            Share this report on your listing page or an open-house QR code. Anyone who asks
            for the PDF shows up here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card", reveal)}>
      <Table>
        <TableHeader>
          <TableRow>
            {LEAD_COLUMNS.map((c) => (
              <TableHead key={c}>{c}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.leads.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell className="font-medium">{lead.name}</TableCell>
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
  );
}
