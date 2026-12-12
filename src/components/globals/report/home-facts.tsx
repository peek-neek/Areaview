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
  TagIcon,
} from "lucide-react";
import { cn } from "cn";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type ListingData } from "@/lib/report-sections";
import { EditListingDialog } from "./edit-listing-dialog";
import { formatPrice, type ReportData } from "./report-format";

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    // Plain text, like the place and date lines around it.
    <li title={label} className="flex shrink-0 items-center gap-1.5 tabular-nums">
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
}: {
  report: ReportData;
  listing: ListingData | null;
  className?: string;
}) {
  const facts = homeFacts(report, listing);
  if (facts.length === 0) return null;
  return (
    <ul
      aria-label="Home details"
      className={cn(
        "mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-foreground/60",
        className,
      )}
    >
      {facts.map((f) => (
        <Fact key={f.label} icon={f.icon} label={f.label}>
          {f.value}
        </Fact>
      ))}
    </ul>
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
  const adding = homeFacts(report, listing).length === 0;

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
          {adding
            ? "Add home details"
            : listing?.features
              ? `Edit details · ${listing.features}`
              : "Edit details"}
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
