import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { site } from "@/components/globals/homepage/content";
import { AREAVIEW } from "@/lib/branding";
import { MotionProvider } from "@/components/globals/homepage/motion-provider";
import { LocationProvider } from "@/components/globals/location/location-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { TRPCReactProvider } from "@/trpc/client";
import { SmoothScroll } from "@/components/globals/smooth-scroll";
import { AppToaster } from "@/components/globals/app-toaster";
import { HashLinks } from "@/components/globals/hash-links";
import { InlineScript } from "@/components/globals/inline-script";
import { SHORTCUTS_PREF_SCRIPT } from "@/components/globals/report/shortcuts-pref-script";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const description = `${site.tagline}. Branded, data-backed property analysis for any Canadian address.`;

// Defaults for every page; pages override title, description and robots.
// Icons and the OG image come from the file conventions in this folder
// (icon.tsx, apple-icon.tsx, opengraph-image.tsx, manifest.ts). favicon.ico
// is a static copy of the mark (16/32/48 px, built from /icon/48) for
// browsers and crawlers that only ask for /favicon.ico; rebuild it if the
// mark changes.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description,
  applicationName: site.name,
  creator: site.name,
  publisher: site.name,
  category: "business",
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_CA",
    title: site.name,
    description,
  },
  twitter: { card: "summary_large_image", title: site.name, description },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  // Addresses and prices in reports aren't phone numbers.
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  // Light and dark themes: the browser's own UI (address bar on phones,
  // scrollbars, form controls) follows the system setting.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: AREAVIEW.colors.paper },
    { media: "(prefers-color-scheme: dark)", color: "#1f1f1f" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html>
    // before React hydrates (no flash of the wrong theme).
    <html
      lang="en-CA"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* Before anything paints: whether the report header (and its
            skeleton) shows the amenity tiles (see shortcuts-pref-script). */}
        <InlineScript html={SHORTCUTS_PREF_SCRIPT} />
        {/* Fallbacks only: a redirect_url (e.g. back to a report) wins. */}
        <ClerkProvider
          appearance={{
            theme: shadcn,
            variables: {
              borderRadius: "0",
              // The shadcn theme fills fields with --input, a border colour
              // here, so they read as dark slabs. --auth-input (globals.css)
              // matches our own Input: transparent in light mode, muted in
              // dark. Every Clerk form: sign in/up, Manage account…
              colorInput: "var(--auth-input)",
            },
          }}
          signInFallbackRedirectUrl="/dashboard"
          signUpFallbackRedirectUrl="/dashboard"
        >
          {/* Light, dark or the system's choice (ModeToggle / ThemeSubmenu). */}
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <TRPCReactProvider>
              <LocationProvider>
                {/* One MotionConfig for the app: honours reduced motion. */}
                <MotionProvider>{children}</MotionProvider>
              </LocationProvider>
              {/* Toasts with sounds, and report progress (lib/notify). */}
              <AppToaster />
            </TRPCReactProvider>
          </ThemeProvider>
        </ClerkProvider>
        {/* Eased wheel/trackpad scrolling across the site. */}
        <SmoothScroll />
        {/* Section links scroll without leaving #section in the URL. */}
        <HashLinks />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
