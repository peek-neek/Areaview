/** A lead's follow-up status, set by the agent in the Leads tab. */
export const LEAD_STATUSES = ["new", "interested", "contacted"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

/**
 * Label, dot class and the same colour as a hex value (for tinted filter
 * chips) for each status: red, orange, green.
 */
export const LEAD_STATUS: Record<
  LeadStatus,
  { label: string; dot: string; color: string }
> = {
  new: { label: "New lead", dot: "bg-red-500", color: "#ef4444" },
  interested: { label: "Interested", dot: "bg-orange-500", color: "#f97316" },
  contacted: { label: "Contacted", dot: "bg-green-500", color: "#22c55e" },
};
