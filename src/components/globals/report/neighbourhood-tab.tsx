"use client";

import {
  BuildingIcon,
  GraduationCapIcon,
  HomeIcon,
  KeyRoundIcon,
  LayersIcon,
  type LucideIcon,
  MapPinnedIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import {
  type CensusFieldId,
  type DemographicsData,
} from "@/lib/report-sections";
import { CompareMeter, DashCard, StatTile, TileGrid } from "./dash-card";
import { field, formatValue } from "./demographics-section";
import { ShareDonut } from "./charts";
import { AgeColumns, TenureWaffle } from "./neighbourhood-visuals";
import { dominantHomeType, versus } from "./report-insights";
import { SECTION_ACCENT, tint } from "./section-theme";

const ACCENT = SECTION_ACCENT.neighbourhood;

const GROUPS: { title: string; icon: LucideIcon; ids: CensusFieldId[] }[] = [
  {
    title: "Households",
    icon: UsersIcon,
    ids: ["coupleWithChildren", "coupleNoChildren", "oneParent", "onePerson"],
  },
  {
    title: "Homes",
    icon: BuildingIcon,
    ids: [
      "singleDetached",
      "semiDetached",
      "rowHouse",
      "duplex",
      "lowRise",
      "highRise",
    ],
  },
];

/** Plain-language facts about the area: housing and economics only. */
function glanceNotes(data: DemographicsData) {
  const a = data.area.values;
  const c = data.city?.values;
  const city = data.city?.label ?? "the city";
  const notes: { icon: LucideIcon; text: string; color: string }[] = [];

  if (a.owners != null && a.renters != null) {
    notes.push({
      icon: KeyRoundIcon,
      color: "#2563eb",
      text:
        a.owners >= 60
          ? `Mostly owner-occupied (${Math.round(a.owners)}% own)`
          : a.renters >= 60
            ? `Mostly rented (${Math.round(a.renters)}% rent)`
            : `A mix of owners (${Math.round(a.owners)}%) and renters`,
    });
  }
  const home = dominantHomeType(data);
  if (home) {
    notes.push({
      icon: HomeIcon,
      color: ACCENT,
      text: `Most common home: ${home.label.toLowerCase()} (${Math.round(home.share)}%)`,
    });
  }
  const income = versus(a.medianIncome, c?.medianIncome);
  if (income != null && Math.abs(income) >= 0.1) {
    notes.push({
      icon: WalletIcon,
      color: "#0f766e",
      text: `Median household income ${Math.round(Math.abs(income) * 100)}% ${income > 0 ? "above" : "below"} ${city}`,
    });
  }
  const density = versus(a.density, c?.density);
  if (density != null && Math.abs(density) >= 0.25) {
    notes.push({
      icon: LayersIcon,
      color: "#ea580c",
      text:
        density > 0
          ? `Denser than ${city} on average`
          : `Less dense than ${city} on average`,
    });
  }
  return notes;
}

export function NeighbourhoodTab({
  data,
  rentCard,
}: {
  data: DemographicsData;
  /** CMHC rents for the area (a full-width card after the census panels). */
  rentCard?: React.ReactNode;
}) {
  const area = data.area.values;
  const city = data.city?.values;
  const cityLabel = data.city?.label ?? null;
  const tile = (id: CensusFieldId, color: string) => ({
    value: formatValue(id, area[id]),
    caption: cityLabel
      ? `${cityLabel}: ${formatValue(id, city?.[id])}`
      : undefined,
    delta: versus(area[id], city?.[id]),
    accent: color,
    visual: city ? (
      <CompareMeter
        area={area[id]}
        city={city[id]}
        color={color}
        labels={["Here", cityLabel ?? "City"]}
      />
    ) : undefined,
  });
  const notes = glanceNotes(data);

  return (
    <div className="space-y-4">
      <TileGrid className="md:grid-cols-3">
        <StatTile
          icon={WalletIcon}
          label="Household income"
          {...tile("medianIncome", "#0f766e")}
        />
        <StatTile
          icon={UserIcon}
          label="Median age"
          {...tile("medianAge", "#7c3aed")}
        />
        <StatTile
          icon={KeyRoundIcon}
          label="Owners"
          {...tile("owners", "#2563eb")}
        />
        <StatTile
          icon={UsersIcon}
          label="Household size"
          {...tile("householdSize", "#db2777")}
        />
        <StatTile
          icon={GraduationCapIcon}
          label="University degree"
          {...tile("bachelorPlus", "#4f46e5")}
        />
        <StatTile
          icon={LayersIcon}
          label="People per km²"
          {...tile("density", "#ea580c")}
        />
      </TileGrid>

      <div className="grid gap-4 lg:grid-cols-12">
        <DashCard
          title="At a glance"
          icon={MapPinnedIcon}
          className="lg:col-span-4"
        >
          <ul className="space-y-3">
            {notes.map((n) => (
              <li key={n.text} className="flex items-start gap-3 text-sm">
                <span
                  className="grid size-8 shrink-0 place-items-center"
                  style={{ backgroundColor: tint(n.color, 13), color: n.color }}
                >
                  <n.icon aria-hidden className="size-4" />
                </span>
                <span className="pt-1.5">{n.text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-foreground/50">
            {data.area.label} · {formatValue("population", area.population)}{" "}
            people
          </p>
        </DashCard>

        <TenureWaffle
          area={area}
          city={city}
          areaLabel="This area"
          cityLabel={cityLabel}
          className="lg:col-span-8"
        />

        <AgeColumns
          area={area}
          city={city}
          cityLabel={cityLabel}
          className="lg:col-span-4"
        />

        {/* Shares of a whole: a ring reads faster than a list of bars. */}
        {GROUPS.map((group) => (
          <ShareDonut
            key={group.title}
            title={group.title}
            icon={group.icon}
            cityLabel={cityLabel}
            className="lg:col-span-4"
            slices={group.ids.map((id) => ({
              id,
              label: field(id).label,
              value: area[id] ?? 0,
              city: city?.[id] ?? null,
            }))}
          />
        ))}

        {rentCard}
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/50">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5" style={{ backgroundColor: ACCENT }} /> This area
        </span>
        {cityLabel && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 bg-foreground/30" /> {cityLabel}
          </span>
        )}
        <span>
          Statistics Canada, {data.censusYear} Census. These figures describe
          current residents; use them to understand the area, not to decide who
          a home suits.
        </span>
      </p>
    </div>
  );
}
