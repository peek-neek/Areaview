"use client";

import { FileDownIcon, GlobeIcon, MailIcon, PhoneIcon } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LeadDialog } from "./lead-dialog";

export type LeadAgent = {
  name: string;
  brokerage: string;
  phone: string;
  email: string;
  website: string;
  /** URL of their logo or headshot, null for initials. */
  logoSrc: string | null;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

const websiteHref = (site: string) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);

/**
 * A Pro agent's shared report: who it's from at the top, the report, and a
 * way to get the full PDF (after confirming an email or phone) at both ends.
 */
export function LeadCapture({
  token,
  agent,
  smsAvailable,
  children,
}: {
  token: string;
  agent: LeadAgent;
  smsAvailable: boolean;
  /** The shared report. */
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const getReport = (
    <Button onClick={() => setOpen(true)} className="h-10 px-4">
      <FileDownIcon data-icon="inline-start" aria-hidden />
      Get the full report (PDF)
    </Button>
  );

  return (
    <>
      <Card className="mx-auto mb-4 w-full max-w-[90rem] flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar className="size-12 rounded-lg">
            {agent.logoSrc && (
              <AvatarImage src={agent.logoSrc} alt="" className="object-contain" />
            )}
            <AvatarFallback className="rounded-lg">{initials(agent.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Report prepared by</p>
            <p className="truncate font-semibold">{agent.name}</p>
            {agent.brokerage && agent.brokerage !== agent.name && (
              <p className="truncate text-sm text-muted-foreground">{agent.brokerage}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {agent.phone && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`tel:${agent.phone.replace(/[^\d+]/g, "")}`} />}
            >
              <PhoneIcon data-icon="inline-start" aria-hidden />
              {agent.phone}
            </Button>
          )}
          {agent.email && (
            <Button
              variant="outline"
              size="icon"
              aria-label={`Email ${agent.name}`}
              nativeButton={false}
              render={<a href={`mailto:${agent.email}`} />}
            >
              <MailIcon aria-hidden />
            </Button>
          )}
          {agent.website && (
            <Button
              variant="outline"
              size="icon"
              aria-label={`${agent.name}'s website`}
              nativeButton={false}
              render={<a href={websiteHref(agent.website)} target="_blank" rel="noopener noreferrer" />}
            >
              <GlobeIcon aria-hidden />
            </Button>
          )}
          {getReport}
        </div>
      </Card>

      {children}

      <Card className="mx-auto mt-6 w-full max-w-[90rem] flex-col items-center gap-3 p-6 text-center">
        <p className="text-lg font-semibold">Want this report to keep?</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Get every section as a PDF from {agent.name}, with photos, maps and the numbers.
        </p>
        {getReport}
      </Card>

      <LeadDialog
        token={token}
        agentName={agent.name}
        smsAvailable={smsAvailable}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
