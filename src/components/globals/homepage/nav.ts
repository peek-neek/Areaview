// The site's navigation, in one place: the header menu, the mobile menu,
// the footer columns and the sitemap all read it.
import { TOOLS, toolPath } from "@/components/globals/landing/tools";

export type NavLink = { href: string; label: string; description?: string };
export type NavGroup = { label: string; items: NavLink[]; all?: NavLink };
export type NavEntry = NavLink | NavGroup;

export const isGroup = (e: NavEntry): e is NavGroup => "items" in e;

export const productNav: NavGroup = {
  label: "Product",
  items: [
    { href: "/#features", label: "Features", description: "Everything in a report, section by section." },
    { href: "/#how-it-works", label: "How it works", description: "From an address to appointment-ready in minutes." },
    { href: "/sell-rent-ease-score", label: "Sell / rent ease score", description: "How the 1-to-5 score is worked out." },
    { href: "/#compliance", label: "Compliance", description: "Copy that follows the regulators' advertising rules." },
    { href: "/ai", label: "Use in ChatGPT and Claude", description: "Connect Areaview to your AI assistant." },
  ],
};

export const solutionsNav: NavGroup = {
  label: "Solutions",
  items: [
    { href: "/for/listing-agents", label: "For listing agents", description: "Know if a listing is worth taking." },
    { href: "/for/buyer-agents", label: "For buyer agents", description: "Is it a good buy for your client?" },
    { href: "/for/rentals-and-investors", label: "For rentals and investors", description: "Will it rent, and will it pay?" },
  ],
};

export const toolsNav: NavGroup = {
  label: "Free tools",
  items: TOOLS.map((t) => ({
    href: toolPath(t),
    label: t.h1.replace(/ calculator$/, ""),
  })),
  all: { href: "/tools", label: "All free calculators" },
};

export const mainNav: NavEntry[] = [
  productNav,
  solutionsNav,
  toolsNav,
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

/** Indexable pages in the menus (no in-page anchors), for the sitemap. */
export const navPages = (): string[] => {
  const links = mainNav.flatMap((e) =>
    isGroup(e) ? [...e.items, ...(e.all ? [e.all] : [])] : [e],
  );
  return [...new Set(links.map((l) => l.href).filter((h) => !h.includes("#")))];
};
