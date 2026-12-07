import { RevealSuspense } from "@/components/globals/fade-in";
import { notFound } from "next/navigation";
import {
  AFFORDABILITY_CITIES,
  affordabilityCityBySlug,
} from "@/components/globals/landing/affordability-cities";
import {
  AffordabilityCityPage,
  affordabilityCityMetadata,
} from "@/components/globals/landing/affordability-city-page";
import { Skeleton } from "@/components/ui/skeleton";

type Props = PageProps<"/tools/mortgage-affordability-calculator/[city]">;

// Every city with a property tax rate on file, prerendered at build time,
// so each page's HTML is complete for search engines.
export function generateStaticParams() {
  return AFFORDABILITY_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const city = affordabilityCityBySlug((await params).city);
  return city ? affordabilityCityMetadata(city) : {};
}

async function City({ params }: Pick<Props, "params">) {
  const city = affordabilityCityBySlug((await params).city);
  if (!city) notFound();
  return <AffordabilityCityPage city={city} />;
}

function CityFallback() {
  return (
    <main className="mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-8 lg:pt-12">
      <Skeleton className="h-4 w-56" />
      <Skeleton className="mt-6 h-14 w-full max-w-xl" />
      <Skeleton className="mt-5 h-20 w-full max-w-2xl" />
      <Skeleton className="mt-10 h-[40rem] w-full" />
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
