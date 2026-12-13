"use client";

import { useReportAccess } from "./report-access";
import {
  BathIcon,
  BedDoubleIcon,
  DoorOpenIcon,
  HomeIcon,
  type LucideIcon,
  PencilIcon,
  PlusIcon,
  RulerIcon,
  TagIcon,
} from "lucide-react";
import { formatPerSqFt, formatSqFt, pricePerSqFt } from "@/lib/finance/size";
import { cn } from "cn";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type ListingData } from "@/lib/report-sections";
import { upcomingOpenHouses } from "@/lib/open-house";
import { EditListingDialog } from "./edit-listing-dialog";
import { CondoFeeFact } from "./condo-fee-fact";
import { OpenHouseFact } from "./open-house";
import { useSellerTools } from "./seller-tools";
import { formatPrice, type ReportData } from "./report-format";

function Fact({
  icon: Icon,
  label,
  strong,
  children,
}: {
  icon: LucideIcon;
  label: string;
  /** Stands out on phones (the price), where the line is all there is. */
  strong?: boolean;
  children: React.ReactNode;
}) {
  return (
    // Plain text, like the place and date lines around it.
    <li
      title={label}
      className={cn(
        "flex shrink-0 items-center gap-1.5 tabular-nums",
        strong && "max-sm:font-medium max-sm:text-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0 text-foreground" />
      <span className="sr-only">{label}: </span>
      {children}
    </li>
  );
}

type FactItem = {
  icon: LucideIcon;
  label: string;
  value: string;
};

/** "1,450 sq ft ($896/sq ft)", the price part only with a list price. */
export function sizeText(squareFeet: number, listPrice: number | null) {
  const per = pricePerSqFt(listPrice, squareFeet);
  return `${formatSqFt(squareFeet)}${per ? ` (${formatPerSqFt(per)})` : ""}`;
}

/** The facts the agent has given about the home, in display order. */
function homeFacts(report: ReportData, listing: ListingData | null) {
  const unit = report.property?.unitNumber;
  return [
    listing?.propertyType && {
      icon: HomeIcon,
      label: "Type",
      value: listing.propertyType,
    },
    listing?.listPrice != null && {
      icon: TagIcon,
      label: "List price",
      value: formatPrice(listing.listPrice),
    },
    listing?.bedrooms != null && {
      icon: BedDoubleIcon,
      label: "Bedrooms",
      value: String(listing.bedrooms),
    },
    listing?.bathrooms != null && {
      icon: BathIcon,
      label: "Bathrooms",
      value: String(listing.bathrooms),
    },
    listing?.squareFeet != null && {
      icon: RulerIcon,
      label: "Size",
      value: sizeText(listing.squareFeet, listing.listPrice),
    },
    unit && { icon: DoorOpenIcon, label: "Unit", value: `Unit ${unit}` },
  ].filter(Boolean) as FactItem[];
}

type FactsProps = {
  report: ReportData;
  listing: ListingData | null;
  onSaved: () => void;
};

/**
 * The home's details as a line under the address, between the place and
 * the date, in their muted colour. Nothing until there are details. Its
 * editor is the pen beside the address (EditHomeDetailsButton).
 */
export function HomeFactsLine({
  report,
  listing,
  className,
  afterPrice,
  after,
}: {
  report: ReportData;
  listing: ListingData | null;
  className?: string;
  /** Shown right after the list price, such as the monthly estimate. */
  afterPrice?: React.ReactNode;
  /** Last on the line, such as the owner's fit score (may render nothing). */
  after?: React.ReactNode;
}) {
  const facts = homeFacts(report, listing);
  // Open houses are for selling: Pro, and on shared links (always "true").
  const seller = useSellerTools() === true;
  const openHouses = seller ? upcomingOpenHouses(listing?.openHouses) : [];
  const hasFee = (listing?.condoFee ?? 0) > 0;
  if (facts.length === 0 && !hasFee && openHouses.length === 0 && !after) return null;
  // One row on wider screens (both lists `sm:contents`). On phones the facts
  // wrap on their own, and the open house and fit sit under them as chips.
  return (
    <div
      className={cn(
        "flex flex-col gap-2 text-[13px] text-foreground/60 max-sm:mt-1.5 sm:mt-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-0.5 sm:text-sm",
        className,
      )}
    >
      {(facts.length > 0 || hasFee) && (
        <ul
          aria-label="Home details"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:contents"
        >
          {facts.map((f) => (
            <Fragment key={f.label}>
              <Fact icon={f.icon} label={f.label} strong={f.label === "List price"}>
                {f.value}
              </Fact>
              {f.label === "List price" && afterPrice}
            </Fragment>
          ))}
          <CondoFeeFact listing={listing} province={report.property?.province} />
        </ul>
      )}
      {/* empty:hidden: `after` may render nothing. */}
      <ul
        aria-label="Visits and fit"
        className="flex flex-wrap items-center gap-2 empty:hidden sm:contents"
      >
        <OpenHouseFact
          slots={openHouses}
          address={report.property?.formattedAddress ?? report.inputAddress}
        />
        {after}
      </ul>
    </div>
  );
}

/**
 * Beside the address after the note (same size as it): a pen that edits
 * the home's details, or a plus that adds them while there are none.
 * Never on a shared link.
 */
export function EditHomeDetailsButton({ report, listing, onSaved }: FactsProps) {
  const [editing, setEditing] = useState(false);
  const { readOnly } = useReportAccess();
  if (readOnly) return null;
  const adding =
    homeFacts(report, listing).length === 0 && !listing?.openHouses?.length;

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              onClick={() => setEditing(true)}
              aria-label={adding ? "Add home details" : "Edit home details"}
              className="size-7 shrink-0 text-foreground/45 hover:text-foreground sm:size-8"
            />
          }
        >
          {adding ? <PlusIcon /> : <PencilIcon />}
        </TooltipTrigger>
        <TooltipContent>
          {adding ? "Add home details" : "Edit details"}
        </TooltipContent>
      </Tooltip>
      <EditListingDialog
        key={editing ? "open" : "closed"}
        reportId={report.id}
        unitNumber={report.property?.unitNumber ?? null}
        listing={listing}
        open={editing}
        onOpenChange={setEditing}
        onSaved={onSaved}
      />
    </>
  );
}
