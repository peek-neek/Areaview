"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRightIcon, GlobeIcon, MapPinnedIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  boardOf,
  type Catchment,
  CATCHMENT_LEVELS,
  catchmentSourcesAt,
  LEVEL_LABEL,
  locatorForBoard,
  locatorsFor,
} from "@/lib/school-catchments";
import { useTRPC } from "@/trpc/client";
import { DashCard } from "./dash-card";

const DAY = 24 * 60 * 60 * 1000;

/** One board's assigned schools, one column per level. */
function Levels({ catchment }: { catchment: Catchment }) {
  const board = boardOf(catchment);
  const levels = CATCHMENT_LEVELS.filter((level) =>
    catchment.schools.some((s) => s.level === level),
  );
  const doubled = levels.some(
    (level) => catchment.schools.filter((s) => s.level === level).length > 1,
  );
  return (
    <div>
      <p className="mb-2 text-xs text-foreground/55">
        <span className="font-medium text-foreground">{board.name}</span> ·{" "}
        <a
          href={catchment.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:text-primary hover:underline"
        >
          the board&apos;s {catchment.edition}
        </a>
      </p>
      <dl
        className="grid grid-cols-1 gap-px bg-foreground/10 ring-1 ring-foreground/10 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
        style={{ "--cols": levels.length } as React.CSSProperties}
      >
        {levels.map((level) => (
          <div key={level} className="bg-card p-3">
            <dt className="text-[0.68rem] font-semibold tracking-wide text-foreground/50 uppercase">
              {LEVEL_LABEL[level]}
            </dt>
            {catchment.schools
              .filter((s) => s.level === level)
              .map((s) => (
                <dd key={s.name} className="mt-1.5">
                  {s.website ? (
                    <a
                      href={s.website}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium hover:text-primary"
                    >
                      {s.name}
                    </a>
                  ) : (
                    <span className="font-medium">{s.name}</span>
                  )}
                  {(s.grades || s.note) && (
                    <span className="block text-xs text-foreground/55">
                      {[s.grades && `Grades ${s.grades}`, s.note].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </dd>
              ))}
          </div>
        ))}
      </dl>
      {doubled && (
        <p className="mt-2 text-xs text-foreground/55">
          Two schools at one level usually means separate English and French
          Immersion programs, or grades split between buildings.
        </p>
      )}
    </div>
  );
}

/**
 * Which schools the home is assigned to. Where the board publishes its
 * attendance boundaries, the assigned schools themselves; everywhere, links
 * to each board's own school locator to confirm (the nearest school isn't
 * always the assigned one).
 */
export function CatchmentCard({
  home,
  boards,
  city,
  province,
}: {
  home: { lat: number; lng: number };
  /** Boards of the nearby schools, with their websites when known. */
  boards: { name: string; website: string | null }[];
  city: string | null | undefined;
  province: string | null | undefined;
}) {
  const trpc = useTRPC();
  const covered = catchmentSourcesAt(home.lat, home.lng).length > 0;
  const { data, isPending } = useQuery({
    ...trpc.schools.catchment.queryOptions(home),
    enabled: covered,
    staleTime: DAY,
  });
  const catchments = data ?? [];
  const locators = locatorsFor({ boards: boards.map((b) => b.name), city, province });
  // Boards without a known locator: their website, where we have it.
  const websites = boards.filter((b) => b.website && !locatorForBoard(b.name));
  const loading = covered && isPending;

  return (
    <DashCard
      title={catchments.length || loading ? "Catchment schools" : "Check the catchment school"}
      icon={MapPinnedIcon}
      bodyClassName="space-y-4"
    >
      {loading ? (
        <div className="grid gap-px sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : catchments.length > 0 ? (
        catchments.map((c) => <Levels key={c.board} catchment={c} />)
      ) : (
        <p className="max-w-prose text-sm text-foreground/65">
          The nearest school isn&apos;t always the one a home is assigned to.
          Public, Catholic and French-language boards each draw their own
          boundaries: check this address with each board before you buy.
        </p>
      )}

      <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-foreground/55 sm:max-w-md">
          {catchments.length > 0 || loading
            ? "Boundaries change, and French Immersion and specialty programs have their own. Confirm with the board before you buy."
            : locators.length + websites.length > 0
              ? "Enter the address in each board's school finder."
              : "Ask the local school board or district which schools serve this address."}{" "}
          <Link href="/school-catchments" className="underline underline-offset-2 hover:text-primary">
            How catchments work
          </Link>
        </p>
        {locators.length + websites.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {locators.map((l) => (
              <Button
                key={l.id}
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href={l.url} target="_blank" rel="noreferrer" />}
              >
                {l.short} school finder
                <ArrowUpRightIcon data-icon="inline-end" />
              </Button>
            ))}
            {websites.map((b) => (
              <Button
                key={b.name}
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<a href={b.website!} target="_blank" rel="noreferrer" />}
              >
                <GlobeIcon data-icon="inline-start" />
                {b.name}
              </Button>
            ))}
          </div>
        )}
      </div>
    </DashCard>
  );
}
