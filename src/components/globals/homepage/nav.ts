// The site's navigation, in one place: the header menu, the mobile menu,
// the footer columns and the sitemap all read it.
import {
  ArrowLeftRightIcon,
  BadgeAlertIcon,
  BadgeDollarSignIcon,
  BanknoteIcon,
  Building2Icon,
  BuildingIcon,
  BookOpenIcon,
  BotIcon,
  CalculatorIcon,
  CircleHelpIcon,
  ClipboardListIcon,
  GaugeIcon,
  GraduationCapIcon,
  HandCoinsIcon,
  HardHatIcon,
  HouseIcon,
  KeyRoundIcon,
  GiftIcon,
  LandmarkIcon,
  LayoutGridIcon,
  MapPinnedIcon,
  PercentIcon,
  PiggyBankIcon,
  type LucideIcon,
  ReceiptTextIcon,
  RefreshCcwIcon,
  RouteIcon,
  RulerIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SignpostIcon,
  TrendingDownIcon,
  UmbrellaIcon,
  WalletCardsIcon,
  WalletIcon,
} from "lucide-react";
import { TOOL_GROUPS, type ToolGroup, TOOLS, toolPath } from "@/components/globals/landing/tools";

export type NavLink = {
  href: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
};
export type NavSection = { label: string; items: NavLink[] };
export type NavGroup = {
  label: string;
  icon: LucideIcon;
  /** Every link, flat (footer, sitemap). */
  items: NavLink[];
  all?: NavLink;
  /** The same links sorted into titled columns (the desktop mega menu). */
  columns?: NavSection[][];
  /** A side panel of related links beside the columns. */
  aside?: NavSection;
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
    { href: "/guides", label: "Guides", icon: BookOpenIcon, description: "Buying checklists, first-time buyer programs and taxes." },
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

/** One icon per calculator page (two pages can share a calculator). */
const TOOL_ICONS: Record<string, LucideIcon> = {
  "seller-net-sheet-calculator": HandCoinsIcon,
  "real-estate-commission-calculator": BadgeDollarSignIcon,
  "land-transfer-tax-calculator": LandmarkIcon,
  "first-time-home-buyer-calculator": GiftIcon,
  "mortgage-affordability-calculator": WalletCardsIcon,
  "closing-costs-calculator": ReceiptTextIcon,
  "rental-property-calculator": ClipboardListIcon,
  "rent-vs-buy-calculator": ScaleIcon,
  "mortgage-payment-calculator": BanknoteIcon,
  "cmhc-mortgage-insurance-calculator": UmbrellaIcon,
  "property-tax-calculator": Building2Icon,
  "down-payment-calculator": PiggyBankIcon,
  "price-per-square-foot-calculator": RulerIcon,
  "condo-fee-calculator": BuildingIcon,
  "cost-of-owning-a-home-calculator": WalletIcon,
  "mortgage-prepayment-calculator": TrendingDownIcon,
  "mortgage-refinance-calculator": RefreshCcwIcon,
  "mortgage-penalty-calculator": BadgeAlertIcon,
  "bridge-loan-calculator": ArrowLeftRightIcon,
};

const toolLink = (t: (typeof TOOLS)[number]): NavLink => ({
  href: toolPath(t),
  label: t.h1.replace(/ calculator$/, ""),
  icon: TOOL_ICONS[t.slug] ?? CalculatorIcon,
});

const toolSection = (id: ToolGroup): NavSection => ({
  label: TOOL_GROUPS.find((g) => g.id === id)!.label,
  items: TOOLS.filter((t) => t.group === id).map(toolLink),
});

const ratesLink: NavLink = {
  href: "/mortgage-rates",
  label: "Mortgage rates today",
  icon: PercentIcon,
  description: "Bank of Canada, updated daily",
};

const newHomesLink: NavLink = {
  href: "/new-home-prices",
  label: "New home prices",
  icon: HardHatIcon,
  description: "Prices and housing starts, 36 cities",
};

const catchmentsLink: NavLink = {
  href: "/school-catchments",
  label: "School catchments",
  icon: GraduationCapIcon,
  description: "Find the assigned school",
};

export const toolsNav: NavGroup = {
  label: "Free tools",
  icon: CalculatorIcon,
  items: [...TOOLS.map(toolLink), ratesLink, newHomesLink, catchmentsLink],
  all: { href: "/tools", label: `All ${TOOLS.length} free calculators`, icon: CalculatorIcon },
  columns: [
    [toolSection("buying")],
    [toolSection("owning")],
    [toolSection("selling"), toolSection("agents"), toolSection("investing")],
  ],
  aside: {
    label: "Rates and local numbers",
    items: [
      ratesLink,
      newHomesLink,
      catchmentsLink,
      { href: "/tools/rental-property-calculator#rent-cities-title", label: "Average rent by city", icon: KeyRoundIcon, description: "40 metro areas, CMHC" },
      { href: "/tools/property-tax-calculator#tax-cities-title", label: "Property tax by city", icon: Building2Icon, description: "Ontario's larger cities" },
      { href: "/tools/mortgage-affordability-calculator#afford-cities-title", label: "Affordability by city", icon: WalletCardsIcon, description: "Income needed, Ontario" },
      { href: "/tools/land-transfer-tax-calculator#ltt-places-title", label: "Land transfer tax", icon: LandmarkIcon, description: "Every province" },
    ],
  },
};

export const mainNav: NavEntry[] = [
  productNav,
  solutionsNav,
  toolsNav,
  { href: "/mortgage-rates", label: "Rates", icon: PercentIcon },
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
