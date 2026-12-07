import { RevealSuspense } from "@/components/globals/fade-in";
import { notFound } from "next/navigation";
import { GuidePage, guideMetadata } from "@/components/globals/guides/guide-page";
import { GUIDES, guideBySlug } from "@/components/globals/guides/guides";
import { Skeleton } from "@/components/ui/skeleton";

type Props = PageProps<"/guides/[slug]">;

// Every guide prerendered at build time, so its HTML is complete for search engines.
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props) {
  const guide = guideBySlug((await params).slug);
  return guide ? guideMetadata(guide) : {};
}

async function Guide({ params }: Pick<Props, "params">) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  return <GuidePage guide={guide} />;
}

function GuideFallback() {
  return (
    <main className="mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-8 lg:pt-12">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-6 h-14 w-full max-w-2xl" />
      <Skeleton className="mt-5 h-20 w-full max-w-3xl" />
      <Skeleton className="mt-10 h-[40rem] w-full" />
    </main>
  );
}

// The guide comes from the URL, so it's read inside Suspense: the shared
// shell for client navigations can't depend on one URL.
export default function Page({ params }: Props) {
  return (
    <RevealSuspense fallback={<GuideFallback />}>
      <Guide params={params} />
    </RevealSuspense>
  );
}
