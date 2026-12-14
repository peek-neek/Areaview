"use client";

import {
  BuildingIcon,
  CarIcon,
  ConstructionIcon,
  CircleCheckIcon,
  GraduationCapIcon,
  HardHatIcon,
  KeyRoundIcon,
  LockIcon,
  PlaneIcon,
  TrainFrontIcon,
  TrainTrackIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
  WavesIcon,
  WindIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { ModeSwap, useTravelMode } from "@/components/globals/travel-mode";
import { Reveal } from "@/components/globals/reveal";
import { ListSkeleton, ParagraphSkeleton } from "./report-skeletons";
import { type TravelTimes } from "@/lib/travel";
import { JOB_KINDS, type JobKind, schoolTest } from "@/lib/report-sections";
import { DashCard, GlanceRow, KpiTile } from "./dash-card";
import { NeighbourhoodMap } from "./neighbourhood-map";
import { SECTION_ACCENT } from "./section-theme";
import {
  useLockedScore,
  useReportAccess,
  useTabLocked,
  useTabVisible,
} from "./report-access";
import { useRequestUnlock } from "./share-unlock";
import { LockedFactsCard } from "./locked-tab-panel";
import { FastFactsCard, NeighbourhoodTourCard } from "./shared-overview-cards";
import { OverviewLeadsCard } from "./overview-leads-card";
import { useSellerTabHidden } from "./seller-tools";
import { formatDistance, formatPrice, type ReportData } from "./report-format";
import { getJob, isJobActive } from "./report-hooks";
import {
  allSchools,
  dominantHomeType,
  eqaoAverage,
  versus,
} from "./report-insights";
import type { TabId } from "./report-tabs";

export type { ReportSectionsData } from "./section-data";
import type { ReportSectionsData } from "./section-data";

export { ScoreBar } from "./score-bar";
import { ScoreBar } from "./score-bar";

const Muted = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-foreground/55">{children}</p>
);

export { sectionTiles, type SectionTile } from "./section-tiles";
import { sectionTiles, type SectionTile } from "./section-tiles";

export function OverviewTab({
  report,
  data,
  onNavigate,
}: {
  report: ReportData;
  data: ReportSectionsData;
  onNavigate: (tab: TabId, focus?: string) => void;
}) {
  const {
    amenities,
    commute,
    schools,
    demographics,
    safety,
    insights,
    upside,
  } = data;
  const busy = (kind: JobKind) => isJobActive(getJob(report, kind));
  const travel = useTravelMode();
  const mins = (p: TravelTimes) => travel.time(p).minutes;
  const unit = `min ${travel.verb}`;
  /** Time in the selected mode, or distance when walking is too far. */
  const timeOrDistance = (s: TravelTimes) =>
    travel.showsTime(s)
      ? { value: mins(s), unit }
      : { value: (s.distanceMeters / 1000).toFixed(1), unit: "km" };
  const nearbySchools = allSchools(schools).slice(0, 4);
  const test = schools ? schoolTest(schools) : null;
  const homeType = dominantHomeType(demographics);
  const area = demographics?.area.values;
  const city = demographics?.city?.values;

  // A shared link: only its tabs, and buyer-facing cards (no agent scripts).
  const { readOnly } = useReportAccess();
  const tabVisible = useTabVisible();
  // Pro links before the buyer confirms: those tiles show a lock (their
  // data isn't here) and open the unlock form.
  const tabLocked = useTabLocked();
  // Basic and Starter: no selling content (the Pro tabs are hidden).
  const sellerTabHidden = useSellerTabHidden();
  const requestUnlock = useRequestUnlock();
  const lockedScore = useLockedScore();
  const tiles = sectionTiles(data, travel.mode).filter(
    (t) => tabVisible(t.tab) || tabLocked(t.tab),
  );

  return (
    <div className="space-y-4">
      {/* Glance: one 1–5 tile per section. */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        {tiles.map((t) =>
          tabLocked(t.tab) ? (
            // The score shows; why it's that score is what unlocking gives.
            <LockedTile
              key={t.id}
              tile={t}
              score={lockedScore(t.tab)}
              onClick={requestUnlock ?? (() => onNavigate(t.tab))}
            />
          ) : (
            <KpiTile
              key={t.id}
              icon={t.icon}
              accent={t.accent}
              label={t.label}
              value={t.score ? t.score.score.toFixed(1) : "—"}
              unit={t.score ? "/ 5" : undefined}
              caption={t.score ? t.caption : t.empty}
              loading={!t.score && busy(t.job)}
              onClick={() => onNavigate(t.tab)}
              visual={t.score && <ScoreBar score={t.score.score} />}
            />
          ),
        )}
      </motion.div>

      {/* {tiles.some((t) => tabLocked(t.tab)) && (
        <UnlockBanner
          scores={tiles
            .filter((t) => tabLocked(t.tab))
            .map((t) => ({ label: t.label, score: lockedScore(t.tab) }))}
        />
      )} */}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* The visual anchor: the home among what's around it (OpenFreeMap). */}
        <NeighbourhoodMap
          report={report}
          amenities={amenities}
          commute={commute}
          schools={schools}
          busy={
            busy(JOB_KINDS.amenities) ||
            busy(JOB_KINDS.commute) ||
            busy(JOB_KINDS.schools)
          }
          onOpen={
            tabVisible("amenities") ? () => onNavigate("amenities") : undefined
          }
        />

        {/* Buyers (shared links) and the owner without Pro: the facts and
            the neighbourhood write-up, never the selling points and scripts. */}
        {readOnly || sellerTabHidden("marketing") ? (
          <>
            {/* Its facts come from the locked tabs, when there are any. */}
            {readOnly && tiles.some((t) => tabLocked(t.tab)) ? (
              <LockedFactsCard className="lg:col-span-7" />
            ) : (
              <FastFactsCard data={data} className="lg:col-span-7" />
            )}
            <NeighbourhoodTourCard
              insights={insights}
              loading={busy(JOB_KINDS.ai)}
              className="lg:col-span-5"
            />
          </>
        ) : (
          <>
            {/* Selling points: titles first; detail is one muted line. */}
            <DashCard
              title="Selling points"
              icon={CircleCheckIcon}
              accent={SECTION_ACCENT.marketing}
              onOpen={() => onNavigate("marketing")}
              className="lg:col-span-7"
            >
              <Reveal
                loading={!insights && busy(JOB_KINDS.ai)}
                skeleton={
                  <>
                    <>
                      <ParagraphSkeleton
                        lines={2}
                        box="h-[1.375rem]"
                        bar="h-4"
                      />
                      <div className="mt-3">
                        <ListSkeleton rows={5} />
                      </div>
                    </>
                  </>
                }
              >
                {insights ? (
                  <>
                    <p className="text-base leading-snug font-semibold text-balance">
                      {insights.headline}
                    </p>
                    <ul className="mt-3 divide-y">
                      {insights.highlights.slice(0, 5).map((h) => (
                        <li key={h.title} className="flex gap-3 py-2.5">
                          <CircleCheckIcon
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0 text-emerald-600"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium">
                              {h.title}
                            </span>
                            <span
                              className="block truncate text-xs text-foreground/55"
                              title={h.detail}
                            >
                              {h.detail}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <Muted>
                    Selling points appear once the AI copy is written.
                  </Muted>
                )}
              </Reveal>
            </DashCard>

            <DashCard
              title="Buyers may ask"
              icon={TriangleAlertIcon}
              accent={SECTION_ACCENT.playbook}
              onOpen={() => onNavigate("playbook")}
              className="lg:col-span-5"
            >
              <Reveal
                loading={!insights && busy(JOB_KINDS.ai)}
                skeleton={
                  <>
                    <ListSkeleton rows={3} detailLines={2} />
                  </>
                }
              >
                {insights ? (
                  <ul className="divide-y">
                    {insights.watchOuts.slice(0, 3).map((w) => (
                      <li key={w.title} className="py-2.5">
                        <span className="flex items-start gap-3">
                          <TriangleAlertIcon
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0 text-amber-600"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium">
                              {w.title}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-xs text-foreground/60">
                              <span className="font-medium text-foreground/75">
                                Say:{" "}
                              </span>
                              {w.reframe}
                            </span>
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Muted>
                    Likely questions appear once the AI copy is written.
                  </Muted>
                )}
              </Reveal>
            </DashCard>
          </>
        )}

        {/* Quick looks: one card per section, each opens the full tab. */}
        {tabVisible("neighbourhood") && (
          <DashCard
            title="Neighbourhood"
            icon={UsersIcon}
            accent={SECTION_ACCENT.neighbourhood}
            onOpen={() => onNavigate("neighbourhood")}
            className="lg:col-span-6 xl:col-span-3"
            bodyClassName="py-1"
          >
            <Reveal
              loading={!(demographics && area) && busy(JOB_KINDS.demographics)}
              skeleton={
                <>
                  <ListSkeleton rows={4} trailing />
                </>
              }
            >
              {demographics && area ? (
                <div className="divide-y">
                  <GlanceRow
                    icon={WalletIcon}
                    label="Household income"
                    hint="Median, before tax"
                    value={
                      area.medianIncome != null
                        ? formatPrice(area.medianIncome)
                        : "—"
                    }
                    delta={versus(area.medianIncome, city?.medianIncome)}
                  />
                  <GlanceRow
                    icon={KeyRoundIcon}
                    label="Owners"
                    value={
                      area.owners != null ? `${Math.round(area.owners)}%` : "—"
                    }
                    delta={versus(area.owners, city?.owners)}
                  />
                  <GlanceRow
                    icon={UserIcon}
                    label="Median age"
                    value={
                      area.medianAge != null ? area.medianAge.toFixed(0) : "—"
                    }
                    delta={versus(area.medianAge, city?.medianAge)}
                  />
                  {homeType && (
                    <GlanceRow
                      icon={BuildingIcon}
                      label="Most common home"
                      hint={homeType.label}
                      value={`${Math.round(homeType.share)}%`}
                    />
                  )}
                </div>
              ) : (
                <div className="py-3">
                  <Muted>Census figures unavailable.</Muted>
                </div>
              )}
            </Reveal>
          </DashCard>
        )}

        {tabVisible("schools") && (
          <DashCard
            title="Schools"
            icon={GraduationCapIcon}
            accent={SECTION_ACCENT.schools}
            onOpen={() => onNavigate("schools")}
            className="lg:col-span-6 xl:col-span-3"
            bodyClassName="py-1"
          >
            <Reveal
              loading={!(nearbySchools.length > 0) && busy(JOB_KINDS.schools)}
              skeleton={
                <>
                  <ListSkeleton rows={4} trailing />
                </>
              }
            >
              {nearbySchools.length > 0 ? (
                <ul className="divide-y">
                  {nearbySchools.map((s) => {
                    const eqao = eqaoAverage(s.results);
                    const dist = timeOrDistance(s);
                    return (
                      <li key={s.id} className="flex items-center gap-3 py-2.5">
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0"
                          style={{ backgroundColor: s.color }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">
                            {s.name}
                          </span>
                          <span className="block truncate text-xs text-foreground/55">
                            {s.systemLabel} · {s.gradeRange?.replace("-", "–")}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums">
                            <ModeSwap>
                              {dist.value} {dist.unit === "km" ? "km" : "min"}
                            </ModeSwap>
                          </span>
                          {eqao != null && test && (
                            <span className="block text-[11px] text-foreground/55 tabular-nums">
                              {test.name} {test.format(eqao)}
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="py-3">
                  <Muted>No school data yet.</Muted>
                </div>
              )}
            </Reveal>
          </DashCard>
        )}

        {tabVisible("safety") && (
          <DashCard
            title="Environment"
            icon={WavesIcon}
            accent={SECTION_ACCENT.safety}
            onOpen={() => onNavigate("safety")}
            className="lg:col-span-6 xl:col-span-3"
            bodyClassName="py-1"
          >
            <Reveal
              loading={!safety && busy(JOB_KINDS.safety)}
              skeleton={
                <>
                  <ListSkeleton rows={4} trailing />
                </>
              }
            >
              {safety ? (
                <div className="divide-y">
                  <GlanceRow
                    icon={WavesIcon}
                    label="Flood & erosion"
                    hint={safety.flood.authority ?? undefined}
                    value={
                      <Badge
                        variant="outline"
                        className={
                          safety.flood.status === "inside" ||
                          safety.flood.status === "nearby"
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                            : "text-foreground/70"
                        }
                      >
                        {
                          {
                            inside: "Hazard area",
                            nearby: "Nearby",
                            clear: "Clear",
                            unknown: "Not mapped",
                          }[safety.flood.status]
                        }
                      </Badge>
                    }
                  />
                  <GlanceRow
                    icon={CarIcon}
                    label="Highway"
                    value={
                      safety.noise.highway
                        ? formatDistance(safety.noise.highway.meters)
                        : safety.noise.roadsCovered
                          ? "500 m +"
                          : "—"
                    }
                  />
                  <GlanceRow
                    icon={TrainTrackIcon}
                    label="Rail line"
                    value={
                      safety.noise.railway
                        ? formatDistance(safety.noise.railway.meters)
                        : safety.noise.roadsCovered
                          ? "500 m +"
                          : "—"
                    }
                  />
                  {safety.noise.airport ? (
                    <GlanceRow
                      icon={PlaneIcon}
                      label="Airport"
                      hint={safety.noise.airport.name}
                      value={`${safety.noise.airport.km} km`}
                    />
                  ) : (
                    <GlanceRow
                      icon={WindIcon}
                      label="Air quality"
                      value={
                        safety.airQuality
                          ? `${safety.airQuality.aqi} · ${safety.airQuality.category}`
                          : "—"
                      }
                    />
                  )}
                </div>
              ) : (
                <div className="py-3">
                  <Muted>Environment checks unavailable.</Muted>
                </div>
              )}
            </Reveal>
          </DashCard>
        )}

        {tabVisible("upside") && (
          <DashCard
            title="Coming soon"
            icon={TrendingUpIcon}
            accent={SECTION_ACCENT.upside}
            onOpen={() => onNavigate("upside")}
            className="lg:col-span-6 xl:col-span-3"
            bodyClassName="py-1"
          >
            <Reveal
              loading={!upside && busy(JOB_KINDS.upside)}
              skeleton={
                <>
                  <ListSkeleton rows={4} trailing />
                </>
              }
            >
              {upside ? (
                upside.projects.length === 0 &&
                !upside.development?.applications.length ? (
                  <div className="py-3">
                    <Muted>
                      {upside.federal?.projects.length
                        ? `${upside.federal.projects.length} federally funded project${upside.federal.projects.length === 1 ? "" : "s"} in ${upside.federal.municipality}: see Future upside.`
                        : upside.projectsNote
                          ? "Located projects are published for Ontario, Alberta and BC so far."
                          : "Nothing major planned close by."}
                    </Muted>
                  </div>
                ) : (
                  <div className="divide-y">
                    {upside.projects.slice(0, 3).map((p) => (
                      <GlanceRow
                        key={p.id}
                        icon={
                          p.category === "Transit"
                            ? TrainFrontIcon
                            : ConstructionIcon
                        }
                        label={p.name}
                        hint={`${p.status}${p.targetCompletion ? ` · ${p.targetCompletion}` : ""}`}
                        value={formatDistance(p.distanceMeters)}
                      />
                    ))}
                    {upside.development &&
                      upside.development.applications.length > 0 && (
                        <GlanceRow
                          icon={HardHatIcon}
                          label={`${upside.development.applications.length} development applications`}
                          hint={
                            upside.development.totalUnits
                              ? `${upside.development.totalUnits.toLocaleString("en-CA")} homes proposed`
                              : "Within 500 m"
                          }
                          value="500 m"
                        />
                      )}
                  </div>
                )
              ) : (
                <div className="py-3">
                  <Muted>Nearby projects unavailable.</Muted>
                </div>
              )}
            </Reveal>
          </DashCard>
        )}

        {/* The agent's newest leads: the follow-up (never on a share link). */}
        {!readOnly && !sellerTabHidden("leads") && (
          <OverviewLeadsCard
            reportId={report.id}
            onOpen={() => onNavigate("leads")}
            className="lg:col-span-12"
          />
        )}
      </div>
    </div>
  );
}

/** A locked section's tile: its real score, with the reasons locked. */
function LockedTile({
  tile,
  score,
  onClick,
}: {
  tile: SectionTile;
  score: number | null;
  onClick: () => void;
}) {
  return (
    <KpiTile
      icon={tile.icon}
      accent={tile.accent}
      label={tile.label}
      value={
        score != null ? (
          score.toFixed(1)
        ) : (
          <LockIcon
            aria-label="Locked"
            className="my-1 size-6 text-foreground/30"
          />
        )
      }
      unit={score != null ? "/ 5" : undefined}
      caption={
        <span className="inline-flex items-center gap-1 font-medium text-primary">
          <LockIcon aria-hidden className="size-3" />
          {score != null ? "See why" : "Unlock to see the score"}
        </span>
      }
      onClick={onClick}
      visual={score != null && <ScoreBar score={score} />}
    />
  );
}
