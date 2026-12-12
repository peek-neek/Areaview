import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cn } from "cn";
import { CompareDocument } from "@/components/globals/compare/compare-document";
import { QueryBoundary } from "@/components/globals/query-boundary";
import { COMPARE_TABS } from "@/components/globals/report/report-tabs";
import { WIDGET } from "@/components/globals/report/widget-styles";
import { LoadingSignal } from "@/components/globals/top-progress";
import { TravelModeProvider } from "@/components/globals/travel-mode";
import { Skeleton } from "@/components/ui/skeleton";
import { parseTravelMode, TRAVEL_MODE_COOKIE } from "@/lib/travel";
import { getQueryClient, HydrateClient, prefetch, trpc } from "@/trpc/server";

export const metadata: Metadata = {
  title: "Comparison",
  robots: { index: false, follow: false },
};

export default function ComparePage({
  params,
}: PageProps<"/compare/[comparisonId]">) {
  return (
    <div className="flex-1 bg-muted/50 px-4 pt-4 pb-6 sm:px-8 sm:pt-6 sm:pb-10 print:bg-transparent print:p-0">
      <QueryBoundary
        fallback={<CompareSkeleton />}
        errorTitle="We couldn't load this comparison"
      >
        <ComparePrefetch params={params} />
      </QueryBoundary>
    </div>
  );
}

/**
 * Looks up which two reports are compared, then starts both report queries
 * without waiting for them; CompareDocument picks everything up with
 * useSuspenseQuery (no client-side waterfall).
 */
async function ComparePrefetch({
  params,
}: {
  params: Promise<{ comparisonId: string }>;
}) {
  const { comparisonId } = await params;
  await connection();
  const comparison = await getQueryClient().fetchQuery(
    trpc.comparison.byId.queryOptions({ id: comparisonId }),
  );
  if (comparison) {
    prefetch(trpc.report.byId.queryOptions({ id: comparison.reportAId }));
    prefetch(trpc.report.byId.queryOptions({ id: comparison.reportBId }));
  }
  const travelMode = parseTravelMode(
    (await cookies()).get(TRAVEL_MODE_COOKIE)?.value,
  );

  return (
    <HydrateClient>
      <TravelModeProvider mode={travelMode}>
        <CompareDocument comparisonId={comparisonId} />
      </TravelModeProvider>
    </HydrateClient>
  );
}

/** Mirrors the comparison: "A vs B", the view switch, tabs and duel tiles. */
function CompareSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[90rem] space-y-4"
      aria-busy="true"
      aria-label="Loading comparison"
    >
      <LoadingSignal />
      <header className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex h-4 items-center">
            <Skeleton className="h-3 w-40" />
          </div>
          {/* A, "vs", B: chip + street, place, home details. Side by side
              from md, stacked on phones, as CompareDocument lays them out. */}
          <div className="flex flex-col items-start gap-y-2 md:flex-row md:justify-between md:gap-x-3 md:gap-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="contents">
                {i > 0 && (
                  <span className="flex h-8 items-center self-center sm:h-9 md:self-auto">
                    <Skeleton className="h-4 w-5" />
                  </span>
                )}
                <div
                  className={cn(
                    "flex max-w-full min-w-0 flex-col gap-1",
                    i > 0 && "md:items-end",
                  )}
                >
                  <span className="flex h-8 items-center gap-2 sm:h-9">
                    <Skeleton className="size-6 shrink-0" />
                    <Skeleton className="h-6 w-56 max-w-full sm:h-7 sm:w-72" />
                  </span>
                  <span className={cn("flex h-5 items-center pl-8", i > 0 && "md:pl-0")}>
                    <Skeleton className="h-3.5 w-44" />
                  </span>
                  <div className={cn("flex gap-1.5 pt-1.5 pl-8", i > 0 && "md:pl-0")}>
                    <Skeleton className="h-9 w-24" />
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="size-9" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="-mx-4 border-b bg-muted/50 px-4 pt-1 sm:-mx-8 sm:px-8">
        <div className="flex gap-1 overflow-hidden">
          {COMPARE_TABS.map((t) => (
            <span
              key={t.id}
              className="flex h-11 flex-none items-center gap-2 px-3 text-sm text-foreground/30"
            >
              <t.icon aria-hidden className="size-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Duel tiles: label, then per side the score, its bar and caption. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={cn(WIDGET, "flex flex-col gap-3 p-4")}>
            <span className="flex h-4 items-center">
              <Skeleton className="h-3.5 w-20" />
            </span>
            {[0, 1].map((side) => (
              <span key={side} className="block space-y-1.5">
                <span className="flex items-center gap-2">
                  <Skeleton className="size-5" />
                  <Skeleton className="h-6 w-12" />
                </span>
                <Skeleton className="h-1.5 w-full" />
                <span className="flex h-4 items-center">
                  <Skeleton className="h-3 w-3/4" />
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* "Where they are" map beside "The homes". */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className={cn(WIDGET, "flex flex-col lg:col-span-7")}>
          <div className="flex h-12 items-center gap-2 px-4">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-80 w-full lg:h-[26rem]" />
        </section>
        <section className={cn(WIDGET, "flex flex-col lg:col-span-5")}>
          <div className="flex h-12 items-center gap-2 px-4">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="divide-y px-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="grid grid-cols-[38%_1fr_1fr] gap-3 py-3">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
