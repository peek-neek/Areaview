// The site's navigation, in one place: the header menu, the mobile menu,
// the footer columns and the sitemap all read it.
import {
  BadgeDollarSignIcon,
  BookOpenIcon,
  BotIcon,
  CalculatorIcon,
  CircleHelpIcon,
  ClipboardListIcon,
  GaugeIcon,
  HandCoinsIcon,
  HouseIcon,
  KeyRoundIcon,
  LandmarkIcon,
  LayoutGridIcon,
  MapPinnedIcon,
  type LucideIcon,
  ReceiptTextIcon,
  RouteIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SignpostIcon,
  WalletCardsIcon,
} from "lucide-react";
import { TOOLS, toolPath } from "@/components/globals/landing/tools";

export type NavLink = {
  href: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
};
export type NavGroup = {
  label: string;
  icon: LucideIcon;
  items: NavLink[];
  all?: NavLink;
};
export type NavEntry = NavLink | NavGroup;

export const isGroup = (e: NavEntry): e is NavGroup => "items" in e;

export const productNav: NavGroup = {
  label: "Product",
  icon: LayoutGridIcon,
  items: [
    { href: "/#features", label: "Features", icon: LayoutGridIcon, description: "Everything in an analysis, section by section." },
    { href: "/#how-it-works", label: "How it works", icon: RouteIcon, description: "From an address to appointment-ready in minutes." },
    { href: "/sell-rent-ease-score", label: "Sell / rent / buy score", icon: GaugeIcon, description: "How the 1-to-5 score is worked out." },
    { href: "/#compliance", label: "Compliance", icon: ShieldCheckIcon, description: "Copy that follows the regulators' advertising rules." },
    { href: "/ai", label: "Use in ChatGPT and Claude", icon: BotIcon, description: "Connect Areaview to your AI assistant." },
    { href: "/coverage", label: "Coverage across Canada", icon: MapPinnedIcon, description: "What analyses include in each province." },
    { href: "/guides", label: "Guides", icon: BookOpenIcon, description: "Closing costs, taxes and listing copy, explained." },
  ],
};

export const solutionsNav: NavGroup = {
  label: "Solutions",
  icon: SignpostIcon,
  items: [
    { href: "/for/listing-agents", label: "For listing agents", icon: SignpostIcon, description: "Know if a listing is worth taking." },
    { href: "/for/buyer-agents", label: "For buyer agents", icon: HouseIcon, description: "Is it a good buy for your client?" },
    { href: "/for/rentals-and-investors", label: "For rentals and investors", icon: KeyRoundIcon, description: "Will it rent, and will it pay?" },
  ],
};

const TOOL_ICONS: Record<string, LucideIcon> = {
  sellerNet: HandCoinsIcon,
  commission: BadgeDollarSignIcon,
  landTransfer: LandmarkIcon,
  affordability: WalletCardsIcon,
  closing: ReceiptTextIcon,
  rental: ClipboardListIcon,
  rentVsBuy: ScaleIcon,
};

export const toolsNav: NavGroup = {
  label: "Free tools",
  icon: CalculatorIcon,
  items: TOOLS.map((t) => ({
    href: toolPath(t),
    label: t.h1.replace(/ calculator$/, ""),
    icon: TOOL_ICONS[t.calculator] ?? CalculatorIcon,
  })),
  all: { href: "/tools", label: "All free calculators", icon: CalculatorIcon },
};

export const mainNav: NavEntry[] = [
  productNav,
  solutionsNav,
  toolsNav,
  { href: "/#pricing", label: "Pricing", icon: BadgeDollarSignIcon },
  { href: "/#faq", label: "FAQ", icon: CircleHelpIcon },
];

/** Indexable pages in the menus (no in-page anchors), for the sitemap. */
export const navPages = (): string[] => {
  const links = mainNav.flatMap((e) =>
    isGroup(e) ? [...e.items, ...(e.all ? [e.all] : [])] : [e],
  );
  return [...new Set(links.map((l) => l.href).filter((h) => !h.includes("#")))];
};
