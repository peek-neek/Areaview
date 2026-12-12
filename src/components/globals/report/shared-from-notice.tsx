import { MapPinnedIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { SharedFrom } from "@/lib/report-sections";
import { formatDistance } from "./report-format";

/**
 * Says a section was built from a recent analysis of a home nearby (same
 * neighbourhood) rather than its own lookups. Nothing for normal sections.
 */
export function SharedFromNotice({
  sharedFrom,
  what,
}: {
  sharedFrom?: SharedFrom;
  /** e.g. "Places", "Stops and commute times". */
  what: string;
}) {
  if (!sharedFrom) return null;
  const source = sharedFrom.address
    ? `your analysis of ${sharedFrom.address}`
    : "a recent analysis of a home nearby";
  return (
    <Alert className="border-foreground/15 bg-muted/60 print:hidden">
      <MapPinnedIcon />
      <AlertTitle>
        Same neighbourhood as a home {formatDistance(sharedFrom.distanceMeters)} away
      </AlertTitle>
      <AlertDescription className="text-foreground/65">
        {what} come from {source}, measured again from this home. Times are
        estimates from distance.
      </AlertDescription>
    </Alert>
  );
}
