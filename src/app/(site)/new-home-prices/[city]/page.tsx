import { notFound } from "next/navigation";
import { RevealSuspense } from "@/components/globals/fade-in";
import { NewHomesCityPage, newHomesCityMetadata } from "@/components/globals/landing/new-homes-pages";
import { Skeleton } from "@/components/ui/skeleton";
import { MARKET_AREAS, marketAreaBySlug } from "@/lib/housing-market";
import { getAreaMarket } from "@/server/housing-market";

type Props = PageProps<"/new-home-prices/[city]">;

// Every metro with a price index or starts, prerendered so each page's HTML
// is complete for search engines; the figures refresh with the data cache.
export function generateStaticParams() {
  return MARKET_AREAS.map((a) => ({ city: a.slug }));
}

export async function generateMetadata({ params }: Props) {
  const area = marketAreaBySlug((await params).city);
  return area ? newHomesCityMetadata(area) : {};
}

async function City({ params }: Pick<Props, "params">) {
  const area = marketAreaBySlug((await params).city);
  if (!area) notFound();
  return <NewHomesCityPage area={area} market={await getAreaMarket(area, area.province)} />;
}

function CityFallback() {
  return (
    <main className="mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-8 lg:pt-12">
      <Skeleton className="h-4 w-56" />
      <Skeleton className="mt-6 h-14 w-full max-w-xl" />
      <Skeleton className="mt-5 h-20 w-full max-w-2xl" />
      <Skeleton className="mt-10 h-[32rem] w-full" />
    </main>
  );
}

// The city comes from the URL, so it's read inside Suspense: the shared
// shell for client navigations can't depend on one URL.
export default function Page({ params }: Props) {
  return (
    <RevealSuspense fallback={<CityFallback />}>
      <City params={params} />
    </RevealSuspense>
  );
}
