import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { TravelModeProvider } from "@/components/globals/travel-mode";
import { parseTravelMode, TRAVEL_MODE_COOKIE } from "@/lib/travel";
import { QueryBoundary } from "@/components/globals/query-boundary";
import { ReportDocument } from "@/components/globals/report/report-document";
import { ReportPageSkeleton } from "@/components/globals/report/report-skeletons";
import { HydrateClient, prefetch, trpc } from "@/trpc/server";

export const metadata: Metadata = {
  title: "Property analysis",
  robots: { index: false, follow: false },
};

export default function ReportPage({
  params,
}: PageProps<"/reports/[reportId]">) {
  return (
    <div className="flex-1 bg-muted/50 px-4 pt-4 pb-6 sm:px-8 sm:pt-6 sm:pb-10 print:bg-transparent print:p-0">
      <QueryBoundary
        fallback={<ReportPageSkeleton />}
        errorTitle="We couldn't load this analysis"
      >
        <ReportPrefetch params={params} />
      </QueryBoundary>
    </div>
  );
}

/**
 * Starts the report query on the server without waiting for it, and streams
 * the result to the client, where ReportDocument picks it up with
 * useSuspenseQuery (no client-side request waterfall).
 */
async function ReportPrefetch({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  await connection();
  prefetch(trpc.report.byId.queryOptions({ id: reportId }));
  // Render travel times in the agent's saved mode from the first paint.
  const travelMode = parseTravelMode(
    (await cookies()).get(TRAVEL_MODE_COOKIE)?.value,
  );

  return (
    <HydrateClient>
      <TravelModeProvider mode={travelMode}>
        <ReportDocument reportId={reportId} />
      </TravelModeProvider>
    </HydrateClient>
  );
}
