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

// The report's tabs in the agent's order (AGENT_TABS in
// components/globals/report/report-tabs.ts, which Remotion can't import: it
// uses the @/ alias). Keep the labels and icons in step with it.
export const AGENT_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboardIcon },
  { id: "marketing", label: "Marketing", icon: MegaphoneIcon },
  { id: "playbook", label: "Playbook", icon: PresentationIcon },
  { id: "video", label: "Video", icon: ClapperboardIcon },
  { id: "amenities", label: "Amenities", icon: StoreIcon },
  { id: "commute", label: "Commute", icon: RouteIcon },
  { id: "schools", label: "Schools", icon: GraduationCapIcon },
  { id: "safety", label: "Safety", icon: ShieldCheckIcon },
  { id: "neighbourhood", label: "Neighbourhood", icon: UsersIcon },
  { id: "upside", label: "Upside", icon: TrendingUpIcon },
  { id: "calculators", label: "Calculators", icon: CalculatorIcon },
  { id: "leads", label: "Leads", icon: InboxIcon },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[];

export type TabId = (typeof AGENT_TABS)[number]["id"];
