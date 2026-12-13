import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressSearch } from "@/components/globals/homepage/address-search";
import { FlashToast } from "@/components/globals/flash-toast";
import { BillingRefusalDialog } from "@/components/globals/dashboard/billing-refusal-dialog";
import { DashboardAddressSearch } from "@/components/globals/dashboard/dashboard-address-search";
import { RecentReports } from "@/components/globals/dashboard/recent-reports";
import { RotatingGreeting } from "@/components/globals/dashboard/rotating-greeting";
import { legal } from "@/components/globals/homepage/content";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    // Centred on the page, nudged a little above the middle (optical centre).
    <div className="flex flex-1 flex-col items-center justify-center px-4 pt-12 pb-[12vh] sm:px-8">
      {/* No entrance animation: it started hidden in the server HTML, so the
          heading and search showed as a blank space, then slid in. */}
      <div className="w-full max-w-2xl">
        <RotatingGreeting className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl" />
        {/* <motion.p
          variants={fadeIn}
          className="mt-3 text-center text-foreground/65 text-pretty"
        >
          The more you know about a home, the more confident you are, and the
          more confident you are, the more you sell. Enter a Canadian address
          and we&apos;ll build the report while you get on with your day.
        </motion.p> */}
        <div className="mt-8">
          {/* Reads ?compareWith= (the sidebar's "Compare"); the plain search
              stands in until the URL is known. */}
          <Suspense fallback={<AddressSearch />}>
            <DashboardAddressSearch />
          </Suspense>
        </div>
        <RecentReports />
        {/* <motion.div variants={fadeIn} className="mt-6">
          <Suspense fallback={<BillingPanelSkeleton />}>
            <BillingPanel searchParams={searchParams} />
          </Suspense>
        </motion.div> */}
      </div>
      {/* Back from Stripe Checkout (?checkout=…): a toast, once. */}
      <Suspense fallback={null}>
        <CheckoutToast searchParams={searchParams} />
      </Suspense>
      {/* An analysis was refused (?billing=…): why, in a popup. */}
      <Suspense fallback={null}>
        <BillingRefusalDialog />
      </Suspense>
    </div>
  );
}

const CHECKOUT_TOASTS = {
  success: {
    type: "success",
    title: "Payment received",
    description: "Thanks! Your plan is active in a few seconds. Your next analysis is a search away.",
  },
  canceled: {
    type: "info",
    title: "Checkout canceled",
    description: "Nothing was charged. You can choose a plan any time.",
  },
  error: {
    type: "error",
    title: "Checkout didn't open",
    description: `Nothing was charged. Please try again in a moment. If it keeps happening, email ${legal.contactEmail}.`,
  },
} as const;

async function CheckoutToast({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const { checkout } = await searchParams;
  const toast =
    typeof checkout === "string" && checkout in CHECKOUT_TOASTS
      ? CHECKOUT_TOASTS[checkout as keyof typeof CHECKOUT_TOASTS]
      : null;
  return toast && <FlashToast {...toast} clearParam="checkout" />;
}
