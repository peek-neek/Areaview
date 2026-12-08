import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * Under a shared report from a plan without custom branding: every report
 * an agent sends is seen by sellers, buyers and the agent on the other
 * side of the deal. Pro reports carry the agent's own branding instead.
 */
export function MadeWithAreaview() {
  return (
    <aside
      aria-label="Made with Areaview"
      className="mx-auto mt-10 flex w-full max-w-[90rem] flex-col gap-4 border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div>
        <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
          Made with Areaview
        </p>
        <p className="mt-2 text-lg leading-snug font-medium text-pretty">
          Are you a real estate agent? Make an analysis like this for any
          Canadian address.
        </p>
        <p className="mt-1 text-sm text-foreground/60">
          See how easy it will be to sell, rent or buy, with the research,
          listing copy and a branded PDF done in minutes. Your first address
          is free.
        </p>
      </div>
      <Button
        nativeButton={false}
        render={
          <Link href="/for/listing-agents?utm_source=shared-report&utm_medium=referral" />
        }
        className="group h-11 shrink-0 px-5"
      >
        Try it free
        <ArrowRightIcon
          data-icon="inline-end"
          className="transition-transform group-hover:translate-x-0.5"
        />
      </Button>
    </aside>
  );
}
