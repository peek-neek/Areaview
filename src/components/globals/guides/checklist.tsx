"use client";

import { ArrowUpRightIcon, PrinterIcon, RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import type { GuideChecklist } from "./guides";

// Ticks are kept in this browser only (localStorage), one key per guide, so
// a buyer can come back to the list without an account.
const key = (slug: string) => `areaview:checklist:${slug}`;
const EVENT = "areaview:checklist";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function read(slug: string) {
  try {
    return localStorage.getItem(key(slug)) ?? "";
  } catch {
    return "";
  }
}

function write(slug: string, ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(key(slug), JSON.stringify(ids));
    else localStorage.removeItem(key(slug));
  } catch {
    // Private mode or storage full: the ticks just won't be remembered.
  }
  window.dispatchEvent(new Event(EVENT));
}

function parse(raw: string): Set<string> {
  if (!raw) return new Set();
  try {
    const v: unknown = JSON.parse(raw);
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function Checklist({ slug, checklist }: { slug: string; checklist: GuideChecklist }) {
  const raw = useSyncExternalStore(subscribe, () => read(slug), () => "");
  const done = useMemo(() => parse(raw), [raw]);
  const ids = checklist.groups.flatMap((g) => g.items.map((i) => i.id));
  const count = ids.filter((id) => done.has(id)).length;
  const pct = ids.length ? Math.round((count / ids.length) * 100) : 0;

  const toggle = (id: string, on: boolean) => {
    const next = new Set(done);
    if (on) next.add(id);
    else next.delete(id);
    write(slug, ids.filter((x) => next.has(x)));
  };

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <Progress value={pct} aria-label="Checklist progress" className="max-w-sm gap-2">
            <span className="text-sm font-medium tabular-nums">
              {count} of {ids.length} done
            </span>
          </Progress>
          <p className="mt-2 text-[13px] text-foreground/55">
            Your ticks are saved in this browser, so you can come back to the list.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Print
          </Button>
          <Button variant="ghost" size="sm" disabled={count === 0} onClick={() => write(slug, [])}>
            <RotateCcwIcon data-icon="inline-start" />
            Reset
          </Button>
        </div>
      </div>

      <ol className="divide-y">
        {checklist.groups.map((g, gi) => {
          const groupDone = g.items.filter((i) => done.has(i.id)).length;
          return (
            <li key={g.id} id={`step-${g.id}`} className="scroll-mt-24 p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold tracking-tight">
                  <span className="mr-2 text-primary tabular-nums">{gi + 1}.</span>
                  {g.heading}
                </h3>
                <span className="shrink-0 text-[13px] text-foreground/50 tabular-nums">
                  {groupDone}/{g.items.length}
                </span>
              </div>
              <ul className="mt-3 space-y-1">
                {g.items.map((item) => {
                  const checked = done.has(item.id);
                  const inputId = `${slug}-${item.id}`;
                  return (
                    <li key={item.id} className="flex gap-3 rounded-md px-2 py-2 hover:bg-muted/50">
                      <Checkbox
                        id={inputId}
                        checked={checked}
                        onCheckedChange={(v) => toggle(item.id, v)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={inputId}
                          className={
                            checked
                              ? "cursor-pointer text-sm leading-snug text-foreground/50 line-through decoration-foreground/30"
                              : "cursor-pointer text-sm leading-snug font-medium"
                          }
                        >
                          {item.text}
                        </label>
                        {item.detail || item.link ? (
                          <p className="mt-1 text-[13px] leading-relaxed text-foreground/60">
                            {item.detail}
                            {item.link ? (
                              <>
                                {item.detail ? " " : null}
                                <Link
                                  href={item.link.href}
                                  className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-4 hover:underline print:hidden"
                                >
                                  {item.link.label}
                                  <ArrowUpRightIcon aria-hidden className="size-3" />
                                </Link>
                              </>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
