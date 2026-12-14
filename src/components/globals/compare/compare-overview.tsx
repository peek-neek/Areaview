"use client";

import { formatTouredDay, Stars } from "@/components/globals/report/your-take";
import { formatPerSqFt, formatSqFt, pricePerSqFt } from "@/lib/finance/size";
import {
  BedDoubleIcon,
  BathIcon,
  DollarSignIcon,
  GraduationCapIcon,
  HomeIcon,
  MapIcon,
  RulerIcon,
  ScaleIcon,
  ShieldCheckIcon,
  StarIcon,
  ShoppingBasketIcon,
  TrainFrontIcon,
  TrafficConeIcon,
  WavesIcon,
  BuildingIcon,
  Building2Icon,
} from "lucide-react";
import { type CondoFeeCheck, condoFeeCheck, formatFeePerSqFt } from "@/lib/condo-fee";
import { motion } from "motion/react";
import { useTravelMode } from "@/components/globals/travel-mode";
import { eqaoMean } from "@/lib/section-scores";
import { crimeCity, schoolTest, sharedSchoolTest, TRANSIT_KINDS } from "@/lib/report-sections";
import { sectionTiles } from "@/components/globals/report/overview-tab";
import {
  formatDistance,
  formatPrice,
} from "@/components/globals/report/report-format";
import { getJob, isJobActive } from "@/components/globals/report/report-hooks";
import {
  allSchools,
  downtownCommute,
  nearestPlace,
  nearestTransit,
} from "@/components/globals/report/report-insights";
import { crimeTile } from "@/components/globals/report/safety-tab";
import { FLOOD_BADGES } from "@/components/globals/report/safety-section";
import type { TabId } from "@/components/globals/report/report-tabs";
import { DashCard } from "@/components/globals/report/dash-card";
import { CompareMap } from "./compare-map";
import {
  best,
  bestOf,
  compareLayout,
  type CompareProperty,
  metresBetween,
  minutesTo,
  placeCell,
  propertyMarketScore,
  type Side,
  type Travel,
} from "./compare-shared";
import {
  type CompareCell,
  type CompareRow,
  CompareTable,
} from "./compare-table";
import { DuelTile } from "./compare-tiles";

/** Section scores this close count as a tie. */
const TIE = 0.2;

/** Flood status, best first, for picking the safer side. */
const FLOOD_RANK = { clear: 0, nearby: 1, inside: 2, unknown: null } as const;

/**
 * The overall leader: the property ahead on the most of the overview's duel
 * tiles (market ease plus the six sections, same tie rules). Null when two
 * or more share the most.
 */
export function compareLeader(
  props: readonly CompareProperty[],
  mode: Parameters<typeof sectionTiles>[1],
): Side | null {
  const tiles = props.map((p) => sectionTiles(p.data, mode));
  const winners = [
    best(props, (p) => propertyMarketScore(p, mode)?.rating),
    ...tiles[0].map((_, i) =>
      bestOf(
        props.map((p, j) => [p.side, tiles[j][i].score?.score] as const),
        { tolerance: TIE },
      ),
    ),
  ];
  const wins = props.map((p) => winners.filter((w) => w === p.side).length);
  const most = Math.max(...wins);
  if (most === 0 || wins.filter((w) => w === most).length > 1) return null;
  return props[wins.indexOf(most)].side;
}

export function CompareOverview({
  props,
  onNavigate,
}: {
  props: readonly CompareProperty[];
  onNavigate: (tab: TabId) => void;
}) {
  const travel = useTravelMode();
  const busy = (p: CompareProperty, kind: Parameters<typeof getJob>[1]) =>
    isJobActive(getJob(p.report, kind));
  const layout = compareLayout(props.length);

  // Duel tiles: the six sections. Market ease is in the header's market
  // badges, so it isn't repeated here (it still counts for the crown).
  const tiles = props.map((p) => sectionTiles(p.data, travel.mode));
  const duels = tiles[0].map((t, i) => ({
    id: t.id,
    label: t.label,
    icon: t.icon,
    accent: t.accent,
    tab: t.tab,
    winner: bestOf(
      props.map((p, j) => [p.side, tiles[j][i].score?.score] as const),
      { tolerance: TIE },
    ),
    sides: props.map((p, j) => {
      const tile = tiles[j][i];
      return {
        side: p.side,
        score: tile.score?.score ?? null,
        caption: tile.score ? tile.caption : tile.empty,
        loading: !tile.score && busy(p, tile.job),
      };
    }),
  }));

  // Two homes: how far apart. More: the widest spread between any two.
  const located = props.flatMap((p) => (p.home ? [p.home] : []));
  const apart =
    located.length > 1
      ? Math.max(
          ...located.flatMap((x, i) =>
            located.slice(i + 1).map((y) => metresBetween(x, y)),
          ),
        )
      : null;

  return (
    <div className="space-y-4">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        {duels.map((d) => (
          <DuelTile
            key={d.id}
            icon={d.icon}
            label={d.label}
            accent={d.accent}
            sides={d.sides}
            winner={d.winner}
            onClick={d.tab ? () => onNavigate(d.tab) : undefined}
          />
        ))}
      </motion.div>

      <div className={layout.grid}>
        <DashCard
          title="Where they are"
          icon={MapIcon}
          className={layout.wide ? undefined : "lg:col-span-7"}
          bodyClassName="px-0 pb-0"
          action={
            apart != null && (
              <span className="text-xs text-foreground/55 tabular-nums">
                {props.length > 2 ? "Up to " : ""}
                {formatDistance(apart)} apart
              </span>
            )
          }
        >
          <CompareMap props={props} className="h-80 lg:h-[26rem]" />
        </DashCard>

        <CompareTable
          title="The homes"
          icon={HomeIcon}
          props={props}
          className={layout.wide ? undefined : "lg:col-span-5"}
          rows={homeRows(props)}
          footer="From the property details. Edit them on each property's own view."
        />
      </div>

      <CompareTable
        title="Key numbers"
        icon={RulerIcon}
        props={props}
        rows={keyRows(props, travel)}
        footer={`Times are by ${travel.verb === "walk" ? "walking" : "car"}; change it at the top of the page.`}
      />
    </div>
  );
}

/** Their stars, with the tour day beneath. */
const takeCell = ({ report }: CompareProperty) => ({
  value: report.rating != null ? <Stars value={report.rating} /> : <span className="text-foreground/50">Not rated</span>,
  sub: report.touredAt ? `Toured ${formatTouredDay(report.touredAt)}` : "Not toured yet",
});

/** A side's condo fee check, or null without a fee. */
const fee = (p: CompareProperty) =>
  condoFeeCheck({
    fee: p.data.listing?.condoFee,
    squareFeet: p.data.listing?.squareFeet,
    covers: p.data.listing?.condoFeeIncludes,
  });

function feeCell(c: CondoFeeCheck | null): CompareCell | null {
  if (!c) return null;
  const parts = [
    c.perSqFt != null && c.band && `${formatFeePerSqFt(c.perSqFt)} · ${c.band.label.toLowerCase()}`,
    c.included.length > 0 && `Covers ${c.included.join(", ").toLowerCase()}`,
  ].filter(Boolean);
  return {
    value: `${formatPrice(c.fee)}/mo`,
    sub: parts.length ? parts.join(" · ") : undefined,
  };
}

function homeRows(props: readonly CompareProperty[]): CompareRow[] {
  const listing = (p: CompareProperty) => p.data.listing;
  const price = (p: CompareProperty) => p.data.listing?.listPrice ?? null;
  const perSqFt = (p: CompareProperty) =>
    pricePerSqFt(p.data.listing?.listPrice, p.data.listing?.squareFeet);
  const perBed = (p: CompareProperty) => {
    const l = p.data.listing;
    return l?.listPrice && l.bedrooms ? l.listPrice / l.bedrooms : null;
  };
  const fees = props.map(fee);
  return [
    {
      id: "price",
      label: "List price",
      icon: DollarSignIcon,
      cells: props.map((p) =>
        price(p) ? { value: formatPrice(price(p)!) } : null,
      ),
      winner: best(props, price, { higher: false }),
    },
    {
      id: "type",
      label: "Property type",
      icon: BuildingIcon,
      cells: props.map((p) =>
        listing(p)?.propertyType ? { value: listing(p)!.propertyType } : null,
      ),
    },
    {
      id: "beds",
      label: "Bedrooms",
      icon: BedDoubleIcon,
      cells: props.map((p) =>
        listing(p)?.bedrooms != null ? { value: listing(p)!.bedrooms } : null,
      ),
      winner: best(props, (p) => listing(p)?.bedrooms),
    },
    {
      id: "baths",
      label: "Bathrooms",
      icon: BathIcon,
      cells: props.map((p) =>
        listing(p)?.bathrooms != null ? { value: listing(p)!.bathrooms } : null,
      ),
      winner: best(props, (p) => listing(p)?.bathrooms),
    },
    {
      id: "size",
      label: "Size",
      icon: RulerIcon,
      cells: props.map((p) =>
        listing(p)?.squareFeet != null
          ? { value: formatSqFt(listing(p)!.squareFeet!) }
          : null,
      ),
      winner: best(props, (p) => listing(p)?.squareFeet),
    },
    {
      id: "perSqFt",
      label: "Price per sq ft",
      icon: ScaleIcon,
      cells: props.map((p) =>
        perSqFt(p) ? { value: formatPerSqFt(perSqFt(p)!) } : null,
      ),
      winner: best(props, perSqFt, { higher: false }),
    },
    {
      id: "perBed",
      label: "Price per bedroom",
      icon: ScaleIcon,
      cells: props.map((p) =>
        perBed(p) ? { value: formatPrice(perBed(p)!) } : null,
      ),
      winner: best(props, perBed, { higher: false }),
    },
    // Condo fees, when any home has one: the fee, per sq ft and its band.
    ...(fees.some(Boolean)
      ? [
          {
            id: "condoFee",
            label: "Condo fee",
            icon: Building2Icon,
            cells: fees.map(feeCell),
            // Cheaper per sq ft when every fee has a size; else the lower fee.
            winner: fees
              .filter(Boolean)
              .every((f) => f!.perSqFt != null)
              ? best(props, (p) => fees[props.indexOf(p)]?.perSqFt, {
                  higher: false,
                })
              : best(props, (p) => fees[props.indexOf(p)]?.fee, {
                  higher: false,
                }),
          },
        ]
      : []),
    // Their own take, once they've toured or rated any of the homes.
    ...(props.some((p) => p.report.touredAt || p.report.rating != null)
      ? [
          {
            id: "take",
            label: "Your rating",
            icon: StarIcon,
            cells: props.map(takeCell),
            winner: best(props, (p) => p.report.rating),
          },
        ]
      : []),
  ];
}

function keyRows(
  props: readonly CompareProperty[],
  travel: Travel,
): CompareRow[] {
  const grocery = props.map((p) => nearestPlace(p.data.amenities, "groceries"));
  const transit = props.map((p) => nearestTransit(p.data.commute));
  const downtown = props.map((p) => downtownCommute(p.data.commute));
  const school = props.map(
    (p) =>
      allSchools(p.data.schools).find((s) => s.level === "Elementary") ?? null,
  );
  const results = props.map((p) => {
    const eqaos = allSchools(p.data.schools)
      .slice(0, 4)
      .map((s) => eqaoMean(s.results))
      .filter((v): v is number => v != null);
    return eqaos.length
      ? Math.round(eqaos.reduce((x, y) => x + y, 0) / eqaos.length)
      : null;
  });
  const sharedTest = sharedSchoolTest(props.map((p) => p.data.schools));
  const crime = props.map((p) =>
    p.data.safety ? crimeTile(p.data.safety) : null,
  );
  // The neighbourhood ranking when every home has one in the same city,
  // else crime severity.
  const rankedCities = new Set(
    props.map((p) => {
      const c = p.data.safety?.crime;
      return c?.lowerRateThanShare != null ? crimeCity(c) : null;
    }),
  );
  const crimeWinner =
    rankedCities.size === 1 && !rankedCities.has(null)
    ? best(props, (p) => p.data.safety?.crime?.lowerRateThanShare, {
        tolerance: 0.05,
      })
    : best(props, (p) => p.data.safety?.areaCrime?.csi, {
        higher: false,
        tolerance: 3,
      });
  const flood = props.map((p) => p.data.safety?.flood.status ?? null);
  // No highway within range counts as far (quiet), where roads are covered.
  const highway = (p: CompareProperty) => {
    const n = p.data.safety?.noise;
    if (!n) return null;
    return n.highway?.meters ?? (n.roadsCovered ? 10_000 : null);
  };
  const highwayCell = (p: CompareProperty) => {
    const n = p.data.safety?.noise;
    if (!n) return null;
    if (n.highway) return { value: formatDistance(n.highway.meters) };
    return n.roadsCovered ? { value: "None nearby" } : null;
  };
  /** Winner over a per-property list, in props order. */
  const bestIn = (
    values: readonly (number | null | undefined)[],
    opts?: { higher?: boolean; tolerance?: number },
  ) => bestOf(props.map((p, i) => [p.side, values[i]] as const), opts);
  // Downtown: only comparable when every home gets there the same way.
  const modes = new Set(downtown.filter(Boolean).map((d) => d!.mode));

  return [
    {
      id: "grocery",
      label: "Nearest grocery",
      icon: ShoppingBasketIcon,
      cells: grocery.map((g) => placeCell(g, travel)),
      winner: bestIn(
        grocery.map((g) => minutesTo(g, travel)),
        { higher: false },
      ),
    },
    {
      id: "transit",
      label: "Nearest transit",
      icon: TrainFrontIcon,
      cells: transit.map((t) =>
        placeCell(
          t,
          travel,
          t && `${t.name} · ${TRANSIT_KINDS[t.kind].label}`,
        ),
      ),
      winner: bestIn(
        transit.map((t) => minutesTo(t, travel)),
        { higher: false },
      ),
    },
    {
      id: "downtown",
      label: "Downtown",
      hint: "Transit, else driving",
      icon: TrafficConeIcon,
      cells: downtown.map(
        (d) =>
          d && {
            value: `${d.minutes} min`,
            sub: `${d.label} by ${d.mode === "transit" ? "transit" : "car"}`,
          },
      ),
      winner:
        modes.size === 1
          ? bestIn(
              downtown.map((d) => d?.minutes),
              { higher: false, tolerance: 2 },
            )
          : null,
    },
    {
      id: "school",
      label: "Nearest elementary school",
      icon: GraduationCapIcon,
      cells: school.map((x) => placeCell(x, travel)),
      winner: bestIn(
        school.map((x) => minutesTo(x, travel)),
        { higher: false },
      ),
    },
    {
      id: "eqao",
      label: "School results",
      hint: `${sharedTest?.name ?? "Test"} average, 4 nearest schools`,
      icon: GraduationCapIcon,
      cells: results.map((r, i) => {
        const test = props[i].data.schools ? schoolTest(props[i].data.schools) : null;
        return r != null && test ? { value: test.format(r), sub: sharedTest ? undefined : test.name } : null;
      }),
      // Only on one test: EQAO and FSA aren't on one scale.
      winner: sharedTest ? bestIn(results, { tolerance: sharedTest.scoreSpan / 30 }) : null,
    },
    {
      id: "crime",
      label: "Crime",
      icon: ShieldCheckIcon,
      cells: crime.map((c) =>
        c && c.value !== "—"
          ? { value: `${c.label} ${c.value}`, sub: c.caption }
          : null,
      ),
      winner: crimeWinner,
    },
    {
      id: "flood",
      label: "Flood hazard",
      icon: WavesIcon,
      cells: flood.map((f) =>
        f && f !== "unknown" ? { value: FLOOD_BADGES[f].label } : null,
      ),
      winner: bestIn(
        flood.map((f) => (f ? FLOOD_RANK[f] : null)),
        { higher: false },
      ),
    },
    {
      id: "highway",
      label: "Nearest highway",
      hint: "Further is quieter",
      icon: TrafficConeIcon,
      cells: props.map(highwayCell),
      winner: best(props, highway, { tolerance: 50 }),
    },
  ];
}
