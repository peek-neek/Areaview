import {
  CalculatorIcon,
  ClapperboardIcon,
  GraduationCapIcon,
  InboxIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MegaphoneIcon,
  PresentationIcon,
  RouteIcon,
  ShieldCheckIcon,
  StoreIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { JOB_KINDS, type JobKind } from "@/lib/report-sections";
import { ALL_SHAREABLE_TABS } from "@/lib/report-share";
import { SECTION_ACCENT } from "./section-theme";

/**
 * Every report tab. This is also the comparison's order; a single report
 * shows them as AGENT_TABS (the agent's page) or BUYER_TABS (a share link).
 */
export const REPORT_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboardIcon, kinds: [] },
  {
    id: "amenities",
    label: "Amenities",
    icon: StoreIcon,
    kinds: [JOB_KINDS.amenities],
  },
  {
    id: "commute",
    label: "Commute",
    icon: RouteIcon,
    kinds: [JOB_KINDS.commute],
  },
  {
    id: "schools",
    label: "Schools",
    icon: GraduationCapIcon,
    kinds: [JOB_KINDS.schools],
  },
  {
    id: "safety",
    label: "Safety",
    icon: ShieldCheckIcon,
    kinds: [JOB_KINDS.safety],
  },
  {
    id: "neighbourhood",
    label: "Neighbourhood",
    icon: UsersIcon,
    kinds: [JOB_KINDS.demographics],
  },
  {
    id: "upside",
    label: "Upside",
    icon: TrendingUpIcon,
    kinds: [JOB_KINDS.upside],
  },
  // Works from the list price alone: no background step to wait for.
  { id: "calculators", label: "Calculators", icon: CalculatorIcon, kinds: [] },
  { id: "video", label: "Video", icon: ClapperboardIcon, kinds: [] },
  {
    id: "marketing",
    label: "Marketing",
    icon: MegaphoneIcon,
    kinds: [JOB_KINDS.ai],
  },
  // Made on demand: its progress lives in the "video" section, not a job.
  {
    id: "playbook",
    label: "Playbook",
    icon: PresentationIcon,
    kinds: [JOB_KINDS.ai],
  },
  // People who asked for the PDF from the share link (Pro). Never shared.
  { id: "leads", label: "Leads", icon: InboxIcon, kinds: [] },
] as const satisfies readonly {
  id: string;
  label: string;
  icon: LucideIcon;
  kinds: readonly JobKind[];
}[];

export type TabId = (typeof REPORT_TABS)[number]["id"];

/** Each tab's colour (see section-theme): its icon, underline and cards. */
export const tabAccent = (id: TabId): string => SECTION_ACCENT[id];

export const parseTab = (value: string | null): TabId =>
  REPORT_TABS.some((t) => t.id === value) ? (value as TabId) : "overview";

type ReportTab = (typeof REPORT_TABS)[number];
const byId = new Map<TabId, ReportTab>(REPORT_TABS.map((t) => [t.id, t]));
const inOrder = (ids: readonly TabId[]) => ids.map((id) => byId.get(id)!);

/** The evidence a buyer weighs, in the order they weigh it (see SHAREABLE_TABS). */
const BUYER_EVIDENCE = ALL_SHAREABLE_TABS.filter(
  (id) => id !== "overview" && id !== "calculators",
);

/**
 * The agent's own report page. The summary first, then what they came to
 * use, ready-made (listing copy, the showing playbook, the video), then the
 * evidence behind it in the order buyers will ask about it, the numbers for
 * the financing talk, and Leads last: the follow-up once it's been shared.
 */
export const AGENT_TABS = inOrder([
  "overview",
  "marketing",
  "playbook",
  "video",
  ...BUYER_EVIDENCE,
  "calculators",
  "leads",
]);

/**
 * A share link: the buyer's order (SHAREABLE_TABS). A link only shows the
 * shareable tabs; the rest follow so the list still names every tab.
 */
export const BUYER_TABS = inOrder([
  ...ALL_SHAREABLE_TABS,
  ...REPORT_TABS.map((t) => t.id).filter(
    (id) => !(ALL_SHAREABLE_TABS as readonly string[]).includes(id),
  ),
]);

/** A comparison's tabs: a report's, minus the per-report Leads. */
export const COMPARE_TABS = REPORT_TABS.filter((t) => t.id !== "leads");
