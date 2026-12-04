"use client";

// The Upside tab's top row: when the nearby public projects land (a
// timeline of coloured squares by year) and where development applications
// stand (one segmented bar by stage).
import { CalendarRangeIcon, ConstructionIcon, GitPullRequestArrowIcon } from "lucide-react";
import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { APPLICATION_STAGES, type ApplicationStage, type UpsideData } from "@/lib/report-sections";
import { DashCard } from "./dash-card";
import { tint } from "./section-theme";
import { PROJECT_ICONS } from "./upside-icons";

type Project = UpsideData["projects"][number];
type Application = NonNullable<UpsideData["development"]>["applications"][number];

const noop = () => () => {};
/** This year, read in the browser only: prerendering mustn't read the clock. */
const useThisYear = () =>
  useSyncExternalStore(noop, () => new Date().getFullYear(), () => null);

const yearOf = (p: Project) => {
  const m = p.targetCompletion?.match(/\b(20\d{2})\b/);
  return m ? Number(m[1]) : null;
};

export function UpsideOverview({
  projects,
  applications,
  categoryOf,
  onSelect,
}: {
  projects: Project[];
  applications: Application[] | null;
  categoryOf: (id: string) => { label: string; color: string };
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {projects.length > 0 && (
        <ProjectTimeline
          projects={projects}
          categoryOf={categoryOf}
          onSelect={onSelect}
          className={applications && applications.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}
        />
      )}
      {applications && applications.length > 0 && (
        <Pipeline
          applications={applications}
          className={projects.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}
        />
      )}
    </div>
  );
}

function ProjectTimeline({
  projects,
  categoryOf,
  onSelect,
  className,
}: {
  projects: Project[];
  categoryOf: (id: string) => { label: string; color: string };
  onSelect: (id: string) => void;
  className?: string;
}) {
  const now = useThisYear();
  const dated = projects.map((p) => ({ p, year: yearOf(p) }));
  const years = dated.map((d) => d.year).filter((y): y is number => y != null);
  const first = Math.min(now ?? Infinity, ...years);
  const last = Math.max(first + 3, ...years);
  const columns: (number | "tbd")[] = [
    // No dated projects (and no year yet): just the TBD column.
    ...(Number.isFinite(first) ? Array.from({ length: last - first + 1 }, (_, i) => first + i) : []),
    ...(dated.some((d) => d.year == null) ? (["tbd"] as const) : []),
  ];
  const at = (col: number | "tbd") => dated.filter((d) => (col === "tbd" ? d.year == null : d.year === col));
  const tallest = Math.max(1, ...columns.map((c) => at(c).length));
  const categories = [...new Map(projects.map((p) => [p.category, categoryOf(p.category)])).entries()];

  return (
    <DashCard title="What's coming, and when" icon={CalendarRangeIcon} className={className}>
      <div className="flex items-end gap-1 overflow-x-auto pb-1">
        {columns.map((col, ci) => {
          const items = at(col);
          return (
            <div key={col} className="flex min-w-9 flex-1 flex-col items-stretch">
              <div
                className="flex flex-col-reverse items-center gap-1"
                style={{ minHeight: `${tallest * 2.25 + 0.25}rem` }}
              >
                {items.map(({ p }, i) => {
                  const c = categoryOf(p.category);
                  const Icon = PROJECT_ICONS[p.category] ?? ConstructionIcon;
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: ci * 0.04 + i * 0.05, duration: 0.3 }}
                    >
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              aria-label={`${p.name}, ${p.targetCompletion ?? "date to be determined"}`}
                              onClick={() => onSelect(p.id)}
                              className="text-white shadow-[0_2px_6px_-2px_rgb(0_0_0/0.35)] hover:brightness-110 [&_svg]:size-4"
                              style={{ backgroundColor: c.color }}
                            />
                          }
                        >
                          <Icon />
                        </TooltipTrigger>
                        <TooltipContent>
                          <span className="font-semibold">{p.name}</span>
                          <span className="block opacity-75">
                            {p.status} · {p.targetCompletion ?? "Date TBD"}
                          </span>
                        </TooltipContent>
                      </Tooltip>
                    </motion.div>
                  );
                })}
              </div>
              <span
                className={
                  col === now
                    ? "mt-2 border-t-2 border-foreground pt-1 text-center text-[11px] font-semibold tabular-nums"
                    : "mt-2 border-t border-foreground/15 pt-1 text-center text-[11px] text-foreground/50 tabular-nums"
                }
              >
                {col === "tbd" ? "TBD" : col === now ? "Now" : `’${String(col).slice(2)}`}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
        {categories.map(([id, c]) => (
          <span key={id} className="flex items-center gap-1.5 text-[11px] text-foreground/60">
            <span aria-hidden className="size-2.5" style={{ backgroundColor: c.color }} />
            {c.label}
          </span>
        ))}
      </div>
    </DashCard>
  );
}

function Pipeline({ applications, className }: { applications: Application[]; className?: string }) {
  const stages = (Object.keys(APPLICATION_STAGES) as ApplicationStage[]).map((id) => {
    const list = applications.filter((a) => a.stage === id);
    return {
      id,
      ...APPLICATION_STAGES[id],
      count: list.length,
      units: list.reduce((sum, a) => sum + (a.units ?? 0), 0),
    };
  });
  const total = applications.length;

  return (
    <DashCard title="Development pipeline" icon={GitPullRequestArrowIcon} className={className}>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{total}</span>
        <span className="text-xs text-foreground/55">applications nearby</span>
      </div>
      <div className="mt-4 flex h-4 gap-0.5 overflow-hidden">
        {stages
          .filter((s) => s.count > 0)
          .map((s, i) => (
            <motion.span
              key={s.id}
              className="h-full"
              style={{ backgroundColor: s.color }}
              title={`${s.label}: ${s.count}`}
              initial={{ flexGrow: 0 }}
              whileInView={{ flexGrow: s.count }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
            />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-2">
        {stages.map((s) => (
          <li key={s.id} className="p-2.5" style={{ backgroundColor: tint(s.color, 8) }}>
            <span className="block text-xl leading-none font-semibold tabular-nums" style={{ color: s.color }}>
              {s.count}
            </span>
            <span className="mt-1 block text-[11px] leading-tight font-medium">{s.label}</span>
            {s.units > 0 && (
              <span className="block text-[10px] text-foreground/50 tabular-nums">
                {s.units.toLocaleString("en-CA")} homes
              </span>
            )}
          </li>
        ))}
      </ul>
    </DashCard>
  );
}
