import { RevealSuspense } from "@/components/globals/fade-in";
import { notFound } from "next/navigation";
import {
  ClosingPlacePage,
  closingPlaceMetadata,
} from "@/components/globals/landing/closing-place-page";
import { CLOSING_PLACES, closingPlaceBySlug } from "@/components/globals/landing/closing-places";
import { Skeleton } from "@/components/ui/skeleton";

type Props = PageProps<"/tools/closing-costs-calculator/[place]">;

// Every province, territory, Toronto and Montréal, prerendered at build
// time, so each page's HTML is complete for search engines.
export function generateStaticParams() {
  return CLOSING_PLACES.map((p) => ({ place: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const place = closingPlaceBySlug((await params).place);
  return place ? closingPlaceMetadata(place) : {};
}

async function Place({ params }: Pick<Props, "params">) {
  const place = closingPlaceBySlug((await params).place);
  if (!place) notFound();
  return <ClosingPlacePage place={place} />;
}

/** The page's shape while a client navigation streams the province in. */
function PlaceFallback() {
  return (
    <main className="mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-8 lg:pt-12">
      <Skeleton className="h-4 w-56" />
      <Skeleton className="mt-6 h-14 w-full max-w-xl" />
      <Skeleton className="mt-5 h-20 w-full max-w-2xl" />
      <Skeleton className="mt-10 h-[40rem] w-full" />
    </main>
  );
}

// The province comes from the URL, so it's read inside Suspense: the shared
// shell for client navigations can't depend on one URL.
export default function Page({ params }: Props) {
  return (
    <RevealSuspense fallback={<PlaceFallback />}>
      <Place params={params} />
    </RevealSuspense>
  );
}
