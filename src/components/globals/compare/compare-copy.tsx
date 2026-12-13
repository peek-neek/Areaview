"use client";

import {
  MegaphoneIcon,
  MessageSquareQuoteIcon,
  PresentationIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTravelMode } from "@/components/globals/travel-mode";
import { formatRating } from "@/lib/market-score";
import { JOB_KINDS } from "@/lib/report-sections";
import {
  MarketingPanel,
  PlaybookPanel,
} from "@/components/globals/report/copy-panels";
import { DashCard } from "@/components/globals/report/dash-card";
import { sectionTiles } from "@/components/globals/report/overview-tab";
import {
  getJob,
  isJobActive,
  useRerunJob,
} from "@/components/globals/report/report-hooks";
import {
  bestOf,
  type CompareProperty,
  propertyMarketScore,
  SideChip,
  CrownedChip,
  type Side,
} from "./compare-shared";

/** Section scores this close count as level. */
const TIE = 0.2;

/** One property's own Marketing or Playbook tab, with its own regenerate. */
function SideCopyPanel({
  p,
  kind,
}: {
  p: CompareProperty;
  kind: "marketing" | "playbook";
}) {
  const rerun = useRerunJob(p.report.id);
  const regenerating =
    isJobActive(getJob(p.report, JOB_KINDS.ai)) || rerun.isPending;
  const onGenerate = () =>
    rerun.mutate({ id: p.report.id, kind: JOB_KINDS.ai });
  const Panel = kind === "marketing" ? MarketingPanel : PlaybookPanel;
  return (
    <Panel
      report={p.report}
      data={p.data}
      regenerating={regenerating}
      onGenerate={onGenerate}
    />
  );
}

/** Interleaves lists: A1, B1, C1, A2, B2, C2… */
function interleave<T>(lists: T[][]) {
  const longest = Math.max(0, ...lists.map((l) => l.length));
  return Array.from({ length: longest }, (_, i) =>
    lists.map((l) => l[i]).filter((x): x is T => x !== undefined),
  ).flat();
}

/**
 * Marketing and Playbook in a comparison: what sets the homes apart (one
 * list, each point in its property's colour), then the full kit for the
 * property picked below it.
 */
export function CompareCopy({
  props,
  kind,
}: {
  props: readonly CompareProperty[];
  kind: "marketing" | "playbook";
}) {
  const [picked, setSide] = useState<Side>("a");
  // A home taken out of the comparison: back to the first.
  const current = props.find((p) => p.side === picked) ?? props[0];

  return (
    <div className="space-y-4">
      {kind === "marketing" ? (
        <SellingPoints props={props} />
      ) : (
        <Positioning props={props} />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium">
          {kind === "marketing" ? "Marketing kit for" : "Playbook for"}
        </span>
        <ToggleGroup
          aria-label="Property"
          value={[current.side]}
          onValueChange={(value) => {
            const next = value[0] as Side | undefined;
            if (next) setSide(next);
          }}
          spacing={1}
          className="flex-wrap"
        >
          {props.map((p) => (
            <ToggleGroupItem
              key={p.side}
              value={p.side}
              className="h-9 max-w-64 gap-2 border bg-card px-3 data-pressed:border-foreground data-pressed:bg-card"
            >
              <SideChip side={p.side} />
              <span className="truncate">{p.street}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Keyed: each property's kit keeps none of another's state. */}
      <SideCopyPanel key={current.side} p={current} kind={kind} />
    </div>
  );
}

/** Every home's AI selling points in one list, colour-coded by property. */
function SellingPoints({ props }: { props: readonly CompareProperty[] }) {
  // Fewer each with more homes, so the list stays readable.
  const each = props.length > 3 ? 2 : props.length > 2 ? 3 : 4;
  const points = (p: CompareProperty) =>
    (p.data.insights?.highlights ?? []).slice(0, each).map((h) => ({
      side: p.side,
      ...h,
    }));
  const list = interleave(props.map(points));
  return (
    <DashCard title="Selling points side by side" icon={MegaphoneIcon}>
      {list.length === 0 ? (
        <p className="text-sm text-foreground/55">
          The selling points appear once each property&apos;s copy is written.
        </p>
      ) : (
        <ul className="grid gap-x-6 divide-y md:grid-cols-2 md:divide-y-0">
          {list.map((h, i) => (
            <li key={`${h.side}-${i}`} className="flex gap-3 py-2.5">
              <SideChip side={h.side} className="mt-0.5" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{h.title}</span>
                <span className="block text-xs text-pretty text-foreground/55">
                  {h.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
}

/**
 * For buyers deciding between the homes: where each has the edge (from the
 * same scores as the Overview), and what buyers may raise about each.
 */
function Positioning({ props }: { props: readonly CompareProperty[] }) {
  const travel = useTravelMode();
  const bySide = Object.fromEntries(props.map((p) => [p.side, p])) as Record<
    Side,
    CompareProperty
  >;
  const tiles = props.map((p) => sectionTiles(p.data, travel.mode));
  const market = props.map((p) => propertyMarketScore(p, travel.mode));

  const edges = tiles[0].flatMap((_, i) => {
    const w = bestOf(
      props.map((p, j) => [p.side, tiles[j][i].score?.score] as const),
      { tolerance: TIE },
    );
    if (!w) return [];
    const at = props.findIndex((p) => p.side === w);
    const win = tiles[at][i];
    const others = tiles
      .filter((_, j) => j !== at)
      .map((t) => t[i].score?.score.toFixed(1))
      .filter((v): v is string => v != null);
    return [
      {
        side: w,
        text: `${bySide[w].street} has the edge on ${win.label.toLowerCase()} (${win.score!.score.toFixed(1)} vs ${others.join(", ")}): ${win.caption}.`,
      },
    ];
  });
  const level = tiles[0]
    .filter(
      (_, i) =>
        tiles.filter((t) => t[i].score).length > 1 &&
        !bestOf(
          props.map((p, j) => [p.side, tiles[j][i].score?.score] as const),
          { tolerance: TIE },
        ),
    )
    .map((t) => t.label.toLowerCase());
  // By the one-decimal rating: 3.4 beats 3.2. Equal ratings tie.
  const marketWinner = bestOf(
    props.map((p, i) => [p.side, market[i]?.rating] as const),
  );
  const marketAt = props.findIndex((p) => p.side === marketWinner);
  const marketOthers = market
    .filter((m, i) => m && i !== marketAt)
    .map((m) => `${formatRating(m!.rating)}/5`);

  const concerns = (p: CompareProperty) =>
    (p.data.insights?.watchOuts ?? [])
      .slice(0, 2)
      .map((w) => ({ side: p.side, ...w }));
  const watchOuts = interleave(props.map(concerns));

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <DashCard
        title={props.length > 2 ? "Positioning the homes" : "Positioning the two"}
        icon={PresentationIcon}
      >
        <ul className="space-y-3">
          {marketWinner && marketOthers.length > 0 && (
            <li className="flex gap-3">
              <CrownedChip side={marketWinner} crowned className="mt-0.5" />
              <span className="text-sm text-pretty">
                <span className="font-medium">
                  {bySide[marketWinner].street}
                </span>{" "}
                should be the {props.length > 2 ? "easiest" : "easier"} sell: market ease{" "}
                {formatRating(market[marketAt]!.rating)}/5 against{" "}
                {marketOthers.join(", ")}.
              </span>
            </li>
          )}
          {edges.map((e) => (
            <li key={e.text} className="flex gap-3">
              <CrownedChip side={e.side} crowned className="mt-0.5" />
              <span className="text-sm text-pretty">{e.text}</span>
            </li>
          ))}
          {level.length > 0 && (
            <li className="flex gap-3 text-sm text-foreground/60">
              <MessageSquareQuoteIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0"
              />
              Much the same on {level.join(", ")}: let the homes themselves
              decide it.
            </li>
          )}
          {edges.length === 0 && level.length === 0 && (
            <li className="text-sm text-foreground/55">
              The comparison fills in as each property&apos;s data arrives.
            </li>
          )}
        </ul>
      </DashCard>

      <DashCard title="What buyers may raise" icon={TriangleAlertIcon}>
        {watchOuts.length === 0 ? (
          <p className="text-sm text-foreground/55">
            Watch-outs appear once each property&apos;s copy is written.
          </p>
        ) : (
          <ul className="divide-y">
            {watchOuts.map((w, i) => (
              <li key={`${w.side}-${i}`} className="flex gap-3 py-2.5">
                <SideChip side={w.side} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{w.title}</span>
                  <span className="block text-xs text-pretty text-foreground/55">
                    {w.reframe}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashCard>
    </div>
  );
}
