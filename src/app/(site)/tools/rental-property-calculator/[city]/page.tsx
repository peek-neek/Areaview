import { RevealSuspense } from "@/components/globals/fade-in";
import { notFound } from "next/navigation";
import {
  RENT_CITIES,
  rentCityBySlug,
} from "@/components/globals/landing/rent-cities";
import {
  RentCityPage,
  rentCityMetadata,
} from "@/components/globals/landing/rent-city-page";
import { Skeleton } from "@/components/ui/skeleton";

type Props = PageProps<"/tools/rental-property-calculator/[city]">;

// Every metro area CMHC publishes rents for, prerendered at build time,
// so each page's HTML is complete for search engines.
export function generateStaticParams() {
  return RENT_CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const city = rentCityBySlug((await params).city);
  return city ? rentCityMetadata(city) : {};
}

async function City({ params }: Pick<Props, "params">) {
  const city = rentCityBySlug((await params).city);
  if (!city) notFound();
  return <RentCityPage city={city} />;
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
