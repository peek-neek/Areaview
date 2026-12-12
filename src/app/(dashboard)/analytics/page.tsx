import type { Metadata } from "next";
import { AnalyticsOverview } from "@/components/globals/dashboard/analytics-overview";

export const metadata: Metadata = {
  title: "Analytics",
  robots: { index: false, follow: false },
};

/** What the agent has made and what it brought in, over a time range. */
export default function AnalyticsPage() {
  return (
    <div className="flex-1 bg-muted/50 px-4 pt-4 pb-6 sm:px-8 sm:pt-6 sm:pb-10">
      <div className="mx-auto w-full max-w-[90rem]">
        <AnalyticsOverview
          heading={
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Analytics
            </h1>
          }
        />
      </div>
    </div>
  );
}
