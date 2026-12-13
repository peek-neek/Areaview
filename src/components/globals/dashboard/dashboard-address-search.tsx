"use client";

import { useSearchParams } from "next/navigation";
import { AddressSearch } from "@/components/globals/homepage/address-search";

/**
 * The dashboard's address search. `?compareWith=<report id>&address=…`
 * (the sidebar's "Compare" on an analysis) opens it in Compare mode with
 * that analysis as property A; keyed, so a new one starts fresh.
 */
export function DashboardAddressSearch() {
  const params = useSearchParams();
  const reportId = params.get("compareWith");
  const address = params.get("address");
  const compareWith = reportId && address ? { reportId, address } : null;
  return <AddressSearch key={reportId ?? "none"} compareWith={compareWith} />;
}
