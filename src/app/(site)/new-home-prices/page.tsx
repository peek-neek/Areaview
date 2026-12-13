import { NewHomesIndexPage, newHomesIndexMetadata } from "@/components/globals/landing/new-homes-pages";
import { getAllAreaMarkets } from "@/server/housing-market";

export const metadata = newHomesIndexMetadata();

export default async function Page() {
  return <NewHomesIndexPage markets={await getAllAreaMarkets()} />;
}
