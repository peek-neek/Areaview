"use client";

import {
  CarIcon,
  HouseIcon,
  PlaneIcon,
  ShieldCheckIcon,
  TrainTrackIcon,
  Volume2Icon,
  WavesIcon,
  WindIcon,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { CRIME_TYPES, type SafetyData } from "@/lib/report-sections";
import {
  DashCard,
  Gauge,
  ProximityMeter as ProximityBar,
  StatTile,
  TileGrid,
} from "./dash-card";
import { formatDistance, formatShortDate } from "./report-format";
import { aqiColor, SECTION_ACCENT, tint } from "./section-theme";

const ACCENT = SECTION_ACCENT.safety;
const WARN = "#d97706";
import {
  AreaCrime,
  compare,
  FLOOD_BADGES,
  MIN_COUNT_TO_COMPARE,
  Sparkline,
  VerdictBadge,
} from "./safety-section";
import { VERDICT_COLOR, VersusDot, VersusLegend } from "./crime-visuals";

const NOISE_RADIUS_M = 500;

type NoiseSource = { id: string; label: string; icon: typeof CarIcon; meters: number | null };

/**
 * Home on the left, 500 m on the right: each noise source sits where it is.
 * Inside the shaded first half you'd likely hear it; past it, rarely.
 */
function NoiseLadder({ sources, covered }: { sources: NoiseSource[]; covered: boolean }) {
  const at = (m: number) => `${Math.min(1, m / NOISE_RADIUS_M) * 100}%`;
  const placed = sources.filter((s) => s.meters != null && s.meters <= NOISE_RADIUS_M);
  return (
    <div>
      <div className="relative mx-3 mt-9 mb-8 h-10">
        {/* audible zone */}
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/2"
          style={{ background: `linear-gradient(90deg, ${tint(WARN, 22)}, ${tint(WARN, 4)})` }}
        />
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-foreground/15" />
        {[0, 100, 250, 500].map((m) => (
          <span key={m} className={cn("absolute top-full mt-1.5 text-[10px] whitespace-nowrap text-foreground/45 tabular-nums", m === 500 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: at(m) }}>
            {m === 0 ? "" : m === 500 ? "500 m" : `${m} m`}
          </span>
        ))}
        <span className="absolute top-1/2 left-0 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center bg-foreground text-background shadow-sm [&_svg]:size-4">
          <HouseIcon aria-hidden />
        </span>
        {placed.map((s, i) => {
          const near = s.meters! < NOISE_RADIUS_M / 2;
          return (
            <span
              key={s.id}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ left: at(s.meters!) }}
            >
              <span
                className="grid size-8 place-items-center text-white shadow-[0_2px_8px_-2px_rgb(0_0_0/0.35)] ring-2 ring-card [&_svg]:size-4"
                style={{ backgroundColor: near ? WARN : "#64748b" }}
              >
                <s.icon aria-hidden />
              </span>
              <span
                className={cn(
                  "absolute left-1/2 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap tabular-nums",
                  i % 2 ? "top-full mt-1" : "bottom-full mb-1",
                )}
              >
                {s.label} · {formatDistance(s.meters!)}
              </span>
            </span>
          );
        })}
      </div>
      <ul className="flex flex-wrap gap-2">
        {sources.map((s) => {
          // Amber in the audible half, as on the ladder.
          const inside = s.meters != null && s.meters < NOISE_RADIUS_M / 2;
          return (
            <li
              key={s.id}
              className="flex items-center gap-2 bg-muted/60 py-1.5 pr-3 pl-1.5 text-xs"
            >
              <span
                className="grid size-6 place-items-center [&_svg]:size-3.5"
                style={{ backgroundColor: tint(inside ? WARN : ACCENT, 14), color: inside ? WARN : ACCENT }}
              >
                <s.icon aria-hidden />
              </span>
              <span className="font-medium">{s.label}</span>
              <span className="text-foreground/55 tabular-nums">
                {s.meters != null
                  ? formatDistance(s.meters)
                  : covered
                    ? "None within 500 m"
                    : "Not checked"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Three steps, the current one filled: clear → nearby → regulated. */
function FloodScale({ status }: { status: SafetyData["flood"]["status"] }) {
  const steps = [
    { id: "clear", label: "Clear", color: ACCENT },
    { id: "nearby", label: "Nearby", color: WARN },
    { id: "inside", label: "Regulated", color: "#dc2626" },
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-1">
      {steps.map((st) => {
        const on = st.id === status;
        return (
          <div key={st.id} className="space-y-1.5">
            <span
              className="block h-2 transition-colors"
              style={{ backgroundColor: on ? st.color : tint(st.color, 18) }}
            />
            <span
              className={cn("block text-[11px]", on ? "font-semibold" : "text-foreground/45")}
              style={on ? { color: st.color } : undefined}
            >
              {st.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** 0–100 Universal AQI (higher is cleaner) as a colour ramp with a marker. */
function AqiScale({ aqi, color }: { aqi: number; color: string | null }) {
  return (
    <div className="pt-1">
      <div
        className="relative h-2.5"
        style={{ background: "linear-gradient(90deg, #dc2626, #ea580c 25%, #ca8a04 50%, #65a30d 72%, #16a34a)" }}
      >
        <span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 ring-2 ring-card shadow-md"
          style={{ left: `${Math.min(100, Math.max(0, aqi))}%`, backgroundColor: color ?? "#16a34a" }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-foreground/45">
        <span>Poor</span>
        <span>Excellent</span>
      </div>
    </div>
  );
}

export { crimeTile } from "./section-tiles";
import { crimeTile } from "./section-tiles";

export function SafetyTab({ safety }: { safety: SafetyData }) {
  const { crime, areaCrime, flood, noise, airQuality } = safety;
  const tile = crimeTile(safety);
  const flag = FLOOD_BADGES[flood.status];
  const maxRate = crime
    ? Math.max(...crime.types.flatMap((t) => [t.rate ?? 0, t.cityRate ?? 0]))
    : 0;

  return (
    <div className="space-y-4">
      <TileGrid className="md:grid-cols-4">
        <StatTile
          icon={ShieldCheckIcon}
          label={tile.label}
          value={tile.value}
          caption={tile.caption}
          accent={tile.color}
          aside={
            tile.gauge != null && (
              <Gauge value={tile.gauge} color={tile.color ?? "#16a34a"} />
            )
          }
        />
        <StatTile
          icon={WavesIcon}
          label="Flood & erosion"
          value={
            {
              inside: "Regulated",
              nearby: "Nearby",
              clear: "Clear",
              unknown: "—",
            }[flood.status]
          }
          caption={flood.authority ?? "No conservation authority"}
          tone={
            flood.status === "inside" || flood.status === "nearby"
              ? "solid"
              : "default"
          }
          accent={
            flood.status === "inside" || flood.status === "nearby"
              ? "#d97706"
              : "#0891b2"
          }
        />
        <StatTile
          icon={CarIcon}
          label="Nearest highway"
          value={
            noise.highway
              ? formatDistance(noise.highway.meters)
              : noise.roadsCovered
                ? "500 m +"
                : "—"
          }
          caption={
            noise.roadsCovered
              ? "Straight-line distance"
              : noise.outsideCoverage
                ? "Regenerate to check"
                : "Couldn't be checked"
          }
          accent="#525252"
          visual={
            noise.roadsCovered && (
              <ProximityBar meters={noise.highway?.meters ?? null} />
            )
          }
        />
        <StatTile
          icon={WindIcon}
          label="Air quality"
          value={airQuality ? airQuality.aqi : "—"}
          unit={airQuality ? "/ 100" : undefined}
          caption={airQuality?.category ?? safety.airQualityNote ?? undefined}
          accent={airQuality ? aqiColor(airQuality.aqi) : undefined}
          aside={
            airQuality && (
              <Gauge
                value={airQuality.aqi / 100}
                color={aqiColor(airQuality.aqi)}
              />
            )
          }
        />
      </TileGrid>

      <div className="grid gap-4 lg:grid-cols-12">
        <DashCard
          title={
            crime
              ? `Crime · ${crime.neighbourhood}`
              : areaCrime?.level === "service"
                ? `Crime · ${areaCrime.service}`
                : "Crime"
          }
          icon={ShieldCheckIcon}
          className="lg:col-span-8"
        >
          {crime ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/60">
                {crime.population != null && (
                  <span>
                    {crime.population.toLocaleString("en-CA")} residents
                  </span>
                )}
                <span>Per 100,000 residents, {crime.year}</span>
                <span className="ml-auto">
                  <VersusLegend referenceLabel="Toronto" />
                </span>
              </div>
              <ul className="divide-y">
                {crime.types.map((t) => {
                  const label = CRIME_TYPES.find((c) => c.id === t.id)!.label;
                  const vs = compare(t.count, t.rate, t.cityRate);
                  return (
                    <li
                      key={t.id}
                      className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3.5rem_4.5rem] items-center gap-3 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)_3.5rem_4.5rem_3.5rem]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {label}
                        </span>
                        <span className="text-xs text-foreground/50 tabular-nums">
                          {t.count} reported
                        </span>
                      </span>
                      <VersusDot
                        value={t.rate}
                        reference={t.cityRate}
                        max={maxRate}
                        verdict={vs}
                        referenceLabel="Toronto"
                      />
                      <span className="text-right leading-tight tabular-nums">
                        <span
                          className="block text-sm font-semibold"
                          style={{ color: vs ? VERDICT_COLOR[vs] : undefined }}
                        >
                          {t.rate ?? "—"}
                        </span>
                        <span className="block text-[10px] text-foreground/50">
                          vs {t.cityRate ?? "—"}
                        </span>
                      </span>
                      <span>
                        {vs ? (
                          <VerdictBadge vs={vs} />
                        ) : (
                          <span className="text-xs text-foreground/40">
                            Too few
                          </span>
                        )}
                      </span>
                      <span className="hidden sm:block">
                      <Sparkline
                        values={t.trend}
                        label={`${label} per year, ${crime.firstYear}–${crime.year}: ${t.trend.map((v) => v ?? "n/a").join(", ")}`}
                      />
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-foreground/50">
                {crime.source}. Trend: {crime.firstYear}–{crime.year}. Under{" "}
                {MIN_COUNT_TO_COMPARE} incidents isn&apos;t compared.
              </p>
            </>
          ) : null}
          {areaCrime && (
            <div className={cn(crime && "mt-5 border-t pt-4")}>
              {crime && (
                <h4 className="mb-2 text-sm font-semibold">
                  Across the police service area
                </h4>
              )}
              <AreaCrime area={areaCrime} />
            </div>
          )}
          {!crime && !areaCrime && (
            <p className="text-sm text-foreground/60">{safety.crimeNote}</p>
          )}
        </DashCard>

        <div className="space-y-4 lg:col-span-4">
          <DashCard
            title="Flood & erosion"
            icon={WavesIcon}
            action={
              <Badge variant="outline" className={cn("text-xs", flag.className)}>
                {flag.label}
              </Badge>
            }
          >
            {flood.status !== "unknown" && <FloodScale status={flood.status} />}
            <p className="mt-3 line-clamp-3 text-sm text-foreground/70" title={flood.note}>
              {flood.note}
            </p>
            {flood.criteria.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {flood.criteria.map((c) => (
                  <Badge key={c} variant="secondary" className="font-normal">
                    {c}
                  </Badge>
                ))}
              </div>
            )}
            {flood.authority && (
              <p className="mt-3 text-xs text-foreground/50">
                {flood.authority}
              </p>
            )}
          </DashCard>

          <DashCard title="Air quality" icon={WindIcon}>
            {airQuality ? (
              <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span
                  className="grid size-16 shrink-0 place-items-center text-2xl font-semibold text-white tabular-nums"
                  style={{
                    backgroundColor: aqiColor(airQuality.aqi),
                  }}
                >
                  {airQuality.aqi}
                </span>
                <div className="min-w-0 text-sm">
                  <p className="font-semibold">{airQuality.category}</p>
                  {airQuality.dominantPollutant && (
                    <p className="text-xs text-foreground/60">
                      Main pollutant: {airQuality.dominantPollutant}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-foreground/50">
                    Snapshot {formatShortDate(airQuality.observedAt)}
                  </p>
                </div>
              </div>
              <AqiScale aqi={airQuality.aqi} color={aqiColor(airQuality.aqi)} />
              </div>
            ) : (
              <p className="text-sm text-foreground/60">
                {safety.airQualityNote}
              </p>
            )}
          </DashCard>
        </div>

        <DashCard
          title="Noise sources"
          icon={Volume2Icon}
          className="lg:col-span-12"
        >
          <NoiseLadder
            covered={noise.roadsCovered}
            sources={[
              { id: "highway", label: "Highway", icon: CarIcon, meters: noise.highway?.meters ?? null },
              { id: "rail", label: "Rail line", icon: TrainTrackIcon, meters: noise.railway?.meters ?? null },
            ]}
          />
          {noise.airport && (
            <p className="mt-3 flex items-center gap-2 text-xs text-foreground/65">
              <PlaneIcon aria-hidden className="size-3.5" />
              {noise.airport.name} · {noise.airport.km} km
            </p>
          )}
          <p className="mt-3 text-xs text-foreground/50">
            Straight-line distances. Visit at rush hour to judge.
          </p>
        </DashCard>
      </div>
    </div>
  );
}
