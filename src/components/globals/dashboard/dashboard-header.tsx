import { Suspense } from "react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Logo } from "@/components/globals/homepage/logo";
import { MarketScoreBadge } from "@/components/globals/report/market-score-badge";
import { TravelModeToggle } from "@/components/globals/travel-mode";
import { TopProgressBar } from "@/components/globals/top-progress";
import { HelpDialog } from "./help-dialog";
import { ModeToggle } from "@/components/globals/mode-toggle";

export function DashboardHeader({ nav }: { nav: React.ReactNode }) {
  return (
    <header
      data-slot="dashboard-header"
      className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-foreground/10 bg-background/85 px-3 backdrop-blur-md sm:px-4 print:hidden"
    >
      <SidebarTrigger />
      {/* Phones: the logo beside the sidebar button, since there's no icon
          rail to show it (the sidebar is a drawer there). The name shows
          only on pages without the report switches (see BareHeader); on a
          report the header is full, so just the mark. */}
      <Logo
        href="/dashboard"
        className="md:hidden [&>[data-slot=wordmark]]:hidden"
        data-mobile-logo
      />
      {/* data-report-only: hidden on pages whose nav slot is a BareHeader
          (dashboard home, calculators, analytics). */}
      <Separator
        data-report-only
        orientation="vertical"
        className="mx-1 h-5 data-vertical:self-center"
      />
      {/* "Property reports", or Report | Chat on a report (the @nav slot). */}
      {nav}
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {/* On a report: how easy the location makes it to sell or rent.
            Suspense: it reads the URL's reportId (useParams), which is only
            known at request time, so it can't be in the prerendered shell. */}
        <Suspense fallback={null}>
          <MarketScoreBadge />
        </Suspense>
        <Separator
          data-report-only
          orientation="vertical"
          className="mx-1 h-5 data-vertical:self-center"
        />
        {/* Walk / car: switches every travel time in the app. */}
        <div data-report-only className="flex">
          <TravelModeToggle />
        </div>
        {/* Bug reports, ideas and questions, emailed to us. */}
        <HelpDialog />
        {/* Light / dark / system, on every screen size (also in the
            account menu). */}
        <ModeToggle className="bg-card dark:border-muted dark:bg-muted dark:hover:bg-accent dark:aria-expanded:bg-accent" />
      </div>
      {/* Loading bar along the bottom edge (pages, reports, chat). */}
      <Suspense fallback={null}>
        <TopProgressBar />
      </Suspense>
    </header>
  );
}
