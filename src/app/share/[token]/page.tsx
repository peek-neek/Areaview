import { LockIcon, Link2OffIcon, SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Logo } from "@/components/globals/homepage/logo";
import { LeadCapture } from "@/components/globals/report/lead-capture";
import { MadeWithAreaview } from "@/components/globals/report/made-with-areaview";
import { SharedReportView } from "@/components/globals/report/shared-report-view";
import { SocialShare } from "@/components/globals/report/social-share";
import { TravelModeToggle } from "@/components/globals/travel-mode";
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
import { ReportPageSkeleton } from "@/components/globals/report/report-skeletons";
import { upcomingOpenHouses } from "@/lib/open-house";
import { listingSchema, SECTION_KEYS } from "@/lib/report-sections";
import { sharePath } from "@/lib/report-share";
import { parseTravelMode, TRAVEL_MODE_COOKIE } from "@/lib/travel";
import { brandingFor } from "@/server/branding";
import { agentDisplayName } from "@/server/lead-share";
import {
  checkShare,
  lockedScores,
  lockedTabs,
  openTabs,
  sharedReport,
} from "@/server/report-share";
import { smsConfigured } from "@/server/twilio-verify";
import { SwitchAccountButton } from "./switch-account-button";
import { RevealSuspense } from "@/components/globals/fade-in";

const shareDescription =
  "A property analysis shared with you: the neighbourhood, schools, commute and more.";

export const metadata: Metadata = {
  title: "Shared property analysis",
  description: shareDescription,
  // What the link preview says when an agent texts or emails it (the image
  // is the site's OG image; no report details, the link is private).
  openGraph: { title: "Shared property analysis", description: shareDescription },
  twitter: { title: "Shared property analysis", description: shareDescription },
  // Private links: never indexed, even if one is posted somewhere public.
  robots: { index: false, follow: false },
};

/** A report someone shared: every tab, read-only. */
export default function SharedReportPage({
  params,
}: PageProps<"/share/[token]">) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/50">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-8">
        <Logo />
        {/* <Badge variant="outline" className="text-foreground/65"> 
          View only
        </Badge> */}
        <div className="ml-auto flex items-center gap-2">
          {/* For buyers who want a report on another home: a new tab, so
              this one stays open. Tagged like the "Made with Areaview" link
              (same source), with its own utm_content. */}
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <a
                href="/?utm_source=shared-report&utm_medium=referral&utm_content=header-analyze"
                target="_blank"
                rel="noopener"
              />
            }
          >
            <SearchIcon data-icon="inline-start" aria-hidden />
            <span className="sm:hidden">Analyze</span>
            <span className="hidden sm:inline">Analyze a property</span>
          </Button>
          <TravelModeToggle />
        </div>
      </header>
      <main className="flex-1 px-4 py-6 sm:px-8 sm:py-10">
        <RevealSuspense fallback={<ReportPageSkeleton readOnly />}>
          <SharedReportLoader params={params} />
        </RevealSuspense>
      </main>
    </div>
  );
}

async function SharedReportLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  await connection();
  const access = await checkShare(token);

  if (access.status === "not-found") {
    return (
      <Notice
        icon={<Link2OffIcon />}
        title="This link isn't active"
        description="The agent may have stopped sharing this analysis, or the link was copied incompletely. Ask them for a new one."
      />
    );
  }
  if (access.status === "sign-in") {
    return (
      <Notice
        icon={<LockIcon />}
        title="Sign in to view this analysis"
        description="It's shared with specific people. Sign in with Google, or with the email it was shared with."
        action={
          <Button
            nativeButton={false}
            render={
              <a
                href={`/sign-in?redirect_url=${encodeURIComponent(sharePath(token))}`}
              />
            }
          >
            Sign in
          </Button>
        }
      />
    );
  }
  if (access.status === "forbidden") {
    return (
      <Notice
        icon={<LockIcon />}
        title="You don't have access"
        description={`This analysis isn't shared with ${access.email ?? "this account"}. Sign in with the email it was shared with, or ask the agent to add you.`}
        action={<SwitchAccountButton redirectUrl={sharePath(token)} />}
      />
    );
  }

  // Pro links show Overview and Calculators until the buyer confirms their
  // email or phone; the locked tabs' data never leaves the server till then.
  const locked = await lockedTabs({ token, ...access });
  const [report, scores, branding] = await Promise.all([
    sharedReport(access.reportId, openTabs(access.tabs, locked)),
    // Their scores still show, as a teaser (just the numbers).
    lockedScores(access.reportId, locked),
    // The agent's branding for the video's closing card (Pro: their own).
    brandingFor(
      access.ownerId,
      (_pathname, updatedAt) =>
        `/api/branding/logo?report=${access.reportId}&v=${updatedAt.getTime()}`,
    ),
  ]);
  if (!report) {
    return (
      <Notice
        icon={<Link2OffIcon />}
        title="This analysis no longer exists"
        description="The agent deleted it."
      />
    );
  }
  const travelMode = parseTravelMode(
    (await cookies()).get(TRAVEL_MODE_COOKIE)?.value,
  );
  const address = report.property?.formattedAddress ?? report.inputAddress;
  const street = address.split(",")[0]!;
  const listingRow = report.sections.find((s) => s.key === SECTION_KEYS.listing);
  const listing = listingRow ? listingSchema.safeParse(listingRow.data) : null;
  const openHouses = upcomingOpenHouses(listing?.success ? listing.data.openHouses : null);
  // Links for anyone can be passed on; restricted ones only open for the
  // people they name, so there's nothing to share.
  const shareRow = access.access === "anyone" && (
    <div className="mx-auto mb-4 flex w-full max-w-[90rem] justify-end">
      <SocialShare
        label="Share this home"
        subject={`Neighbourhood analysis: ${street}`}
        text={`What's around ${street}: amenities, schools, commute, safety and more.`}
      />
    </div>
  );
  const view = (
    <SharedReportView
      // A fresh view once unlocked: its seeded data now has every tab.
      key={locked.length ? "locked" : "open"}
      token={token}
      report={report}
      branding={branding}
      travelMode={travelMode}
      tabs={access.tabs}
      listingUrl={access.listingUrl}
      locked={locked}
      lockedScores={scores}
    />
  );
  if (branding.kind === "areaview") {
    return (
      <>
        {shareRow}
        {view}
        <MadeWithAreaview />
      </>
    );
  }
  // Pro: the agent's card, and the PDF for a confirmed email or phone (leads).
  return (
    <LeadCapture
      token={token}
      smsAvailable={smsConfigured()}
      locked={locked.length > 0}
      address={address}
      openHouses={openHouses}
      agent={{
        name: await agentDisplayName(access.ownerId, branding.brokerage),
        brokerage: branding.brokerage,
        phone: branding.phone,
        email: branding.email,
        website: branding.website,
        logoSrc: branding.logoSrc,
      }}
    >
      {shareRow}
      {view}
    </LeadCapture>
  );
}

function Notice({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Empty className="mx-auto max-w-lg border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
