"use client";

import { ArrowRightIcon, CalculatorIcon, SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";
import { toolsNav } from "@/components/globals/homepage/nav";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { rankMatches } from "@/lib/text-search";
import { type Tool, TOOL_GROUPS, TOOLS, toolPath } from "./tools";

/** What a visitor might type to find a calculator, most telling first. */
const searchFields = (t: Tool) => [
  t.name,
  `${t.h1} ${t.metaTitle}`,
  [t.intro, ...t.covers].join(" "),
];

/**
 * Every free calculator by group, with a search box above. The server
 * renders the full list (search engines see every link); typing narrows
 * it, and Enter opens the first match.
 */
export function ToolsDirectory() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // Best match first: Enter opens it. The list itself stays in group order.
  const ranked = rankMatches(TOOLS, searchFields, query);
  const matches = TOOLS.filter((t) => ranked.includes(t));
  const best = ranked[0];
  const searching = query.trim() !== "";

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 pb-10 sm:px-8">
        <InputGroup className="h-12 max-w-xl bg-background">
          <InputGroupAddon className="pl-4">
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searching && best) {
                router.push(toolPath(best));
              }
              if (e.key === "Escape") setQuery("");
            }}
            placeholder="Search calculators: CMHC, penalty, land transfer…"
            aria-label="Search calculators"
            className="text-base"
          />
          {searching && (
            <InputGroupAddon align="inline-end" className="pr-2">
              <InputGroupButton size="icon-xs" onClick={() => setQuery("")} aria-label="Clear search">
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <p aria-live="polite" className="mt-2.5 min-h-5 text-sm text-foreground/55">
          {searching
            ? matches.length === 0
              ? null
              : `${matches.length} ${matches.length === 1 ? "calculator matches" : "calculators match"}. Press Enter to open the ${best.h1.toLowerCase()}.`
            : `${TOOLS.length} free calculators, by what you're doing.`}
        </p>
      </div>

      {searching && matches.length === 0 && (
        <section className="border-t">
          <Empty className="mx-auto max-w-7xl py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchIcon />
              </EmptyMedia>
              <EmptyTitle>No calculator matches &ldquo;{query.trim()}&rdquo;</EmptyTitle>
              <EmptyDescription>
                Try a shorter word, like &ldquo;mortgage&rdquo;, &ldquo;tax&rdquo; or
                &ldquo;rent&rdquo;.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => setQuery("")}>
                Show all calculators
              </Button>
            </EmptyContent>
          </Empty>
        </section>
      )}

      {TOOL_GROUPS.map((g) => {
        const tools = matches.filter((t) => t.group === g.id);
        if (tools.length === 0) return null;
        return (
          <section key={g.id} aria-label={g.label} className="border-t">
            <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
              <h2 className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                {g.label}
              </h2>
              {/* Borders on the cards, not a gap-filled background, so a
                  short last row leaves no grey blocks. */}
              <ul
                className={cn(
                  "mt-6 grid border-t border-l sm:grid-cols-2",
                  tools.length > 2 && "lg:grid-cols-3",
                )}
              >
                {tools.map((t) => {
                  const Icon =
                    toolsNav.items.find((i) => i.href === toolPath(t))?.icon ?? CalculatorIcon;
                  return (
                    <li
                      key={t.slug}
                      className="group relative flex flex-col border-r border-b bg-background p-6 transition-colors hover:bg-card"
                    >
                      <span className="grid size-11 place-items-center border bg-card text-primary">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <h3 className="mt-5 text-lg font-semibold">
                        <Link href={toolPath(t)} className="after:absolute after:inset-0">
                          {t.h1}
                        </Link>
                      </h3>
                      <p className="mt-2 flex-1 leading-relaxed text-foreground/65 text-pretty">
                        {t.intro}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                        Open the calculator
                        <ArrowRightIcon
                          aria-hidden
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        );
      })}
    </>
  );
}
