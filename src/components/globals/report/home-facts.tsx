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
  unit,
}: {
  icon: LucideIcon;
  label: string;
  children: React.ReactNode;
  /** A word after the value ("beds"), quieter than it. */
  unit?: string;
}) {
  return (
    // Plain text, not a box: facts read as a listing line, not as buttons.
    <li
      title={label}
      className="flex h-9 items-center gap-1.5 text-sm font-semibold tabular-nums"
    >
      <Icon aria-hidden className="size-4 text-foreground/40" />
      <span className="sr-only">{label}: </span>
      {children}
      {/* {unit && <span className="font-normal text-foreground/55">{unit}</span>} */}
    </li>
  );
}

const plural = (n: number, word: string) => (n === 1 ? word : `${word}s`);

/** The agent's details about the home, as one listing line, with an editor. */
export function HomeFacts({
  report,
  listing,
  onSaved,
}: {
  report: ReportData;
  listing: ListingData | null;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const { readOnly } = useReportAccess();
  const unit = report.property?.unitNumber;
  const facts = [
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
      unit: plural(listing.bedrooms, "bed"),
    },
    listing?.bathrooms != null && {
      icon: BathIcon,
      label: "Bathrooms",
      value: String(listing.bathrooms),
      unit: plural(listing.bathrooms, "bath"),
    },
    unit && { icon: DoorOpenIcon, label: "Unit", value: `Unit ${unit}` },
  ].filter(Boolean) as {
    icon: LucideIcon;
    label: string;
    value: string;
    unit?: string;
  }[];

  return (
    <>
      {facts.length > 0 ? (
        <ul
          aria-label="Home details"
          className="flex flex-wrap items-center gap-x-5 gap-y-0"
        >
          {facts.map((f) => (
            <Fact key={f.label} icon={f.icon} label={f.label} unit={f.unit}>
              {f.value}
            </Fact>
          ))}
          {!readOnly && (
            <li>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditing(true)}
                      aria-label="Edit home details"
                      className="size-9 text-foreground/45 hover:text-foreground"
                    />
                  }
                >
                  <PencilIcon />
                </TooltipTrigger>
                <TooltipContent>
                  {listing?.features
                    ? `Edit details · ${listing.features}`
                    : "Edit details"}
                </TooltipContent>
              </Tooltip>
            </li>
          )}
        </ul>
      ) : readOnly ? null : (
        <Button
          variant="outline"
          onClick={() => setEditing(true)}
          className="h-9 bg-card"
        >
          <PlusIcon data-icon="inline-start" />
          Add home details
        </Button>
      )}
      <EditListingDialog
        key={editing ? "open" : "closed"}
        reportId={report.id}
        unitNumber={unit ?? null}
        listing={listing}
        open={editing}
        onOpenChange={setEditing}
        onSaved={onSaved}
      />
    </>
  );
}
