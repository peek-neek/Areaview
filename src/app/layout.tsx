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
import { OVERVIEW_PREFS_SCRIPT } from "@/components/globals/dashboard/overview-prefs";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const description = `${site.tagline}. Branded, data-backed property reports for any Canadian address.`;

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
  themeColor: AREAVIEW.colors.paper,
  colorScheme: "light",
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
        {/* Before anything paints: the dashboard overview's skeleton takes
            the shape it had last time (see overview-prefs). */}
        <InlineScript html={OVERVIEW_PREFS_SCRIPT} />
        {/* Fallbacks only: a redirect_url (e.g. back to a report) wins. */}
        <ClerkProvider
          appearance={{ theme: shadcn, variables: { borderRadius: "0" } }}
          signInFallbackRedirectUrl="/dashboard"
          signUpFallbackRedirectUrl="/dashboard"
        >
          {/* Light only for now: dark mode is switched off (forcedTheme
              also overrides a "dark" choice saved earlier). To bring it
              back, restore defaultTheme="system" + enableSystem, drop
              forcedTheme and uncomment the ModeToggle / ThemeSubmenu. */}
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            forcedTheme="light"
            // defaultTheme="system"
            // enableSystem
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
