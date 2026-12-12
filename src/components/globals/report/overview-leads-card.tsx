"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheckIcon,
  InboxIcon,
  LockIcon,
  MailIcon,
  MessageSquareTextIcon,
} from "lucide-react";
import { UpgradeToProButton } from "@/components/globals/dashboard/see-plans-prompt";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Reveal } from "@/components/globals/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPhone } from "@/lib/format-phone";
import { useTRPC } from "@/trpc/client";
import { DashCard } from "./dash-card";
import { LeadStatusDot } from "./lead-status-select";
import { LEAD_STATUS } from "@/lib/lead-status";
import { SECTION_ACCENT, tint } from "./section-theme";

/** How many of the newest leads the card shows; the Leads tab has them all. */
const SHOWN = 3;

const when = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "Jordan Lee" → "JL"; one name → its first two letters. */
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const accent = SECTION_ACCENT.leads;

const Muted = ({ children }: { children: React.ReactNode }) => (
  <p className="py-1 text-sm text-foreground/55">{children}</p>
);

/**
 * The report's newest leads on the agent's Overview: who asked for the PDF,
 * how they got their code (email or text, and where it went) and whether
 * they entered it. Each opens the Leads tab, with every detail. Pro only,
 * like the Leads tab; shares its query, so the two stay in step.
 */
export function OverviewLeadsCard({
  reportId,
  onOpen,
  className,
}: {
  reportId: string;
  onOpen: () => void;
  className?: string;
}) {
  const trpc = useTRPC();
  const { data, isPending, isError } = useQuery(
    trpc.report.leads.queryOptions({ id: reportId }),
  );
  const total = data?.pro ? data.leads.length : 0;

  return (
    <DashCard
      title="Leads"
      icon={InboxIcon}
      accent={accent}
      onOpen={onOpen}
      className={className}
      action={
        total > 0 && (
          <span className="text-xs text-foreground/55 tabular-nums">
            {total} total
          </span>
        )
      }
    >
      <Reveal
        loading={isPending}
        skeleton={
          <LeadGrid>
            {Array.from({ length: SHOWN }, (_, i) => (
              <li
                key={i}
                aria-hidden
                className="flex items-start gap-3 rounded-lg border px-3 py-2.5"
              >
                <Skeleton className="size-9 shrink-0 rounded-full" />
                <span className="flex-1 space-y-2 py-0.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-3 w-24" />
                </span>
              </li>
            ))}
          </LeadGrid>
        }
      >
        {!isPending &&
          (isError ? (
            <Muted>
              We couldn&apos;t load your leads. Refresh the page to try again.
            </Muted>
          ) : !data.pro ? (
            <Item variant="muted" className="gap-3">
              <ItemMedia variant="icon">
                <LockIcon />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>Get leads from this analysis</ItemTitle>
                <ItemDescription>
                  On Pro, people who open your share link confirm their email or
                  phone to get the PDF, and their details show up here.
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <UpgradeToProButton variant="outline" />
              </ItemActions>
            </Item>
          ) : data.leads.length === 0 ? (
            <Muted>
              No leads yet. Share this analysis on your listing page or an
              open-house QR code: anyone who asks for the PDF shows up here.
            </Muted>
          ) : (
            <LeadGrid>
              {data.leads.slice(0, SHOWN).map((lead) => {
                const sms = lead.channel === "sms";
                const ChannelIcon = sms ? MessageSquareTextIcon : MailIcon;
                const verified = lead.verifiedAt != null;
                return (
                  <li key={lead.id} className="min-w-0">
                    <Item
                      variant="outline"
                      render={<button type="button" onClick={onOpen} />}
                      className="h-full flex-nowrap items-start gap-3 text-left hover:bg-muted"
                      aria-label={`${lead.name}: open Leads`}
                    >
                      <Avatar className="size-9">
                        <AvatarFallback
                          className="text-xs font-semibold"
                          style={{
                            backgroundColor: tint(accent, 16),
                            color: accent,
                          }}
                        >
                          {initials(lead.name)}
                        </AvatarFallback>
                      </Avatar>
                      <ItemContent className="min-w-0 gap-1">
                        <ItemTitle className="flex w-full min-w-0 items-center gap-1.5">
                          <LeadStatusDot status={lead.status} />
                          <span className="sr-only">
                            {LEAD_STATUS[lead.status].label}:{" "}
                          </span>
                          <span className="truncate">{lead.name}</span>
                          {verified && (
                            <BadgeCheckIcon
                              aria-label="Verified"
                              className="size-4 shrink-0"
                              style={{ color: accent }}
                            />
                          )}
                        </ItemTitle>
                        <ItemDescription className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/70">
                          <ChannelIcon
                            aria-hidden
                            className="size-3.5 shrink-0"
                          />
                          <span className="shrink-0 font-medium">
                            {sms ? "Text" : "Email"}
                          </span>
                          <span aria-hidden>·</span>
                          <span className="truncate">
                            {sms ? formatPhone(lead.phone) : lead.email}
                          </span>
                        </ItemDescription>
                        <ItemDescription className="flex min-w-0 items-center gap-2 text-xs">
                          <span className="truncate">
                            {when.format(new Date(lead.createdAt))}
                          </span>
                          <Badge
                            variant="outline"
                            className="shrink-0 px-1.5 text-[10px]"
                            style={verified ? { color: accent } : undefined}
                          >
                            {verified ? "Verified" : "Code not entered"}
                          </Badge>
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  </li>
                );
              })}
            </LeadGrid>
          ))}
      </Reveal>
    </DashCard>
  );
}

function LeadGrid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </ul>
  );
}
