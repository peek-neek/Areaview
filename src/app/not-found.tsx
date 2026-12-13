import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, CalculatorIcon, HouseIcon } from "lucide-react";
import { Footer } from "@/components/globals/homepage/footer";
import { Header } from "@/components/globals/homepage/header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Every unmatched URL and every notFound() lands here, with the public
// site's header and footer. Next adds noindex on its own.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div data-site className="contents">
      <Header />
      <main id="top" className="flex flex-1 items-center overflow-x-clip">
        <section
          aria-labelledby="not-found-title"
          className="mx-auto flex w-full max-w-3xl flex-col items-center px-5 py-20 text-center sm:px-8 sm:py-28"
        >
          {/* 404, with the 0 as a house that's off the market. */}
          {/* CSS animations (tw-animate-css): visible even before JS loads. */}
          <div
            aria-hidden
            className="flex animate-in duration-700 ease-out fade-in slide-in-from-bottom-4 items-center gap-3 text-[clamp(5rem,16vw,9rem)] leading-none font-semibold tracking-tighter text-foreground/90 tabular-nums sm:gap-4"
          >
            <span>4</span>
            <span className="relative grid size-[0.82em] place-items-center border-2 border-foreground/15 bg-card">
              <HouseIcon className="size-[0.42em] text-primary" strokeWidth={1.5} />
              <span className="absolute -right-6 -bottom-3 -rotate-12 animate-in fill-mode-both delay-500 duration-500 ease-out fade-in zoom-in-150 sm:-right-8">
                <Badge className="h-auto px-2 py-1 text-[11px] font-semibold tracking-wide uppercase shadow-sm sm:text-xs">
                  Off the market
                </Badge>
              </span>
            </span>
            <span>4</span>
          </div>

          <div className="mt-12 flex animate-in flex-col items-center fill-mode-both delay-200 duration-700 ease-out fade-in">
            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-foreground/55 uppercase">
              <span className="h-px w-8 bg-primary" />
              Page not found
              <span className="h-px w-8 bg-primary" />
            </p>
            <h1
              id="not-found-title"
              className="mt-5 text-[clamp(2rem,4.4vw,3.2rem)] leading-[1.05] font-semibold tracking-tight text-balance"
            >
              Location, location… wrong location.
            </h1>
            <blockquote className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70 text-pretty">
              &ldquo;This page is like a detached house under $500K in
              Toronto: everyone&apos;s heard of one, but nobody can find
              it.&rdquo;
            </blockquote>
            <p className="mt-4 text-sm text-foreground/50">
              The link may be old, or the address has a typo.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/" />}
                className="group"
              >
                <ArrowLeftIcon
                  data-icon="inline-start"
                  className="transition-transform group-hover:-translate-x-0.5"
                />
                Back to the homepage
              </Button>
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="/tools" />}
              >
                <CalculatorIcon data-icon="inline-start" />
                Free calculators
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
