// Runs inside the Trigger.dev "demographics" task.
// Statistics Canada 2021 Census: finds the census tract (or, outside cities,
// the dissemination area) and the city around the property, then reads both
// census profiles for comparison.
import { logger } from "@trigger.dev/sdk";
import {
  CENSUS_FIELDS,
  type CensusFieldId,
  type DemographicsData,
  SECTION_KEYS,
} from "../../lib/report-sections";
import { ArcgisError, atPoint, queryLayer } from "../arcgis";
import { parseCsv } from "../csv";
import type { LatLng } from "../geo";
import { reportStore } from "../report-store";
import { cached, DAY } from "../lookup-cache";

const CENSUS_YEAR = 2021;
const BOUNDARIES =
  "https://geo.statcan.gc.ca/geo_wa/rest/services/2021/Digital_boundary_files/MapServer";
const LAYERS = { cma: 6, csd: 9, ct: 11, da: 12 } as const;
const PROFILE_API =
  "https://api.statcan.gc.ca/census-recensement/profile/sdmx/rest/data/STC_CP";

/** A 5xx from the census API: worth another try. */
class CensusServerError extends Error {}

/**
 * Timeouts, dropped connections and 5xx responses: Statistics Canada's
 * services have slow spells, so these get another try.
 */
function isTransient(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.name === "TimeoutError" || // AbortSignal.timeout
    error instanceof TypeError || // fetch: network failure
    error instanceof CensusServerError ||
    (error instanceof ArcgisError && /HTTP 5\d\d/.test(error.message))
  );
}

/** Runs `work` up to `attempts` times, backing off between transient failures. */
async function withRetries<T>(work: () => Promise<T>, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      if (attempt >= attempts || !isTransient(error)) throw error;
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
}

type Boundary = {
  DGUID: string;
  CTNAME?: string;
  DAUID?: string;
  CSDNAME?: string;
  CMAUID?: string;
  CMAPUID?: string;
  CMANAME?: string;
};

async function boundaryAt(layer: number, point: LatLng) {
  const [feature] = await withRetries(() =>
    queryLayer<Boundary>(
      `${BOUNDARIES}/${layer}`,
      { ...atPoint(point), outFields: "*", returnGeometry: false },
      { timeoutMs: 15_000 },
    ),
  );
  return feature?.attributes ?? null;
}

/**
 * Reads the census profile values we report for one geography.
 * `ref` is the SDMX area code: the DGUID, with "." replaced by "_" for tracts.
 */
function censusProfile(dataflow: "DF_CT" | "DF_DA" | "DF_CSD", ref: string) {
  // The 2021 census doesn't change: every home in the same area shares one
  // answer, so later analyses skip Statistics Canada's slow API. Missing
  // areas (null) aren't stored, so they're asked again next time.
  return cached(
    "census-profile",
    { dataflow, ref, fields: CENSUS_FIELDS },
    365 * DAY,
    () => fetchCensusProfile(dataflow, ref),
    { shouldStore: (values) => values != null },
  );
}

async function fetchCensusProfile(
  dataflow: "DF_CT" | "DF_DA" | "DF_CSD",
  ref: string,
) {
  const characteristics = [
    ...new Set(CENSUS_FIELDS.map((f) => f.characteristic)),
  ];
  const url = `${PROFILE_API},${dataflow}/A5.${ref}.1.${characteristics.join("+")}.`;
  // A normal answer takes 1–4 s; 20 s per try leaves room for three tries
  // (and the city's) inside the task's time limit.
  const res = await withRetries(async () => {
    const r = await fetch(url, {
      // Node's default "Accept-Language: *" makes this API return HTTP 500.
      headers: {
        Accept: "application/vnd.sdmx.data+csv; labels=both",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (r.status >= 500) {
      throw new CensusServerError(
        `Census profile request failed (HTTP ${r.status})`,
      );
    }
    return r;
  });
  if (res.status === 404) return null;
  if (!res.ok)
    throw new Error(`Census profile request failed (HTTP ${res.status})`);

  const [header, ...rows] = parseCsv(await res.text());
  const col = (prefix: string) => header.findIndex((h) => h.startsWith(prefix));
  const iChar = col("CHARACTERISTIC");
  const iStat = col("STATISTIC");
  const iValue = col("OBS_VALUE");
  if (iChar < 0 || iStat < 0 || iValue < 0) {
    throw new Error("Unexpected census profile format");
  }

  // "229: Median total income…" → 229
  const code = (v: string) => Number.parseInt(v, 10);
  const lookup = new Map<string, number>();
  for (const r of rows) {
    if (!r[iValue]) continue;
    const value = Number(r[iValue]);
    if (Number.isFinite(value)) {
      lookup.set(`${code(r[iChar])}:${code(r[iStat])}`, value);
    }
  }
  return Object.fromEntries(
    CENSUS_FIELDS.map((f) => [
      f.id,
      lookup.get(`${f.characteristic}:${f.statistic}`) ?? null,
    ]),
  ) as Record<CensusFieldId, number | null>;
}

export async function extractDemographics(reportId: string) {
  try {
    return await extractDemographicsOnce(reportId);
  } catch (error) {
    // Shown on the report: say what happened instead of "aborted due to timeout".
    if (isTransient(error)) {
      throw new Error(
        "Statistics Canada's census service didn't respond in time. Try again in a few minutes.",
        { cause: error },
      );
    }
    throw error;
  }
}

async function extractDemographicsOnce(reportId: string) {
  const report = await reportStore.findWithDetails(reportId);
  const { latitude: lat, longitude: lng } = report?.property ?? {};
  if (lat == null || lng == null) {
    throw new Error("The property's location isn't available yet.");
  }
  const point = { lat, lng };

  const [ct, da, csd, cma] = await Promise.all([
    boundaryAt(LAYERS.ct, point),
    boundaryAt(LAYERS.da, point),
    boundaryAt(LAYERS.csd, point),
    // Only to find CMHC's rents for the area: never worth failing over.
    boundaryAt(LAYERS.cma, point).catch(() => null),
  ]);
  if (!ct && !da) {
    throw new Error("No census data covers this location.");
  }

  // Census tracts (~2,500–8,000 people) are the closest thing to a
  // "neighbourhood"; dissemination areas cover places without tracts.
  let area: DemographicsData["area"] | null = null;
  if (ct) {
    const values = await censusProfile("DF_CT", ct.DGUID.replace(".", "_"));
    if (values?.population) {
      area = { label: `Census tract ${ct.CTNAME}`, level: "tract", values };
    }
  }
  if (!area && da) {
    const values = await censusProfile("DF_DA", da.DGUID);
    if (values?.population) {
      area = { label: `Dissemination area ${da.DAUID}`, level: "area", values };
    }
  }
  if (!area) throw new Error("Census figures aren't published for this area.");

  // The city is only a comparison: without it the section still shows.
  let cityValues: Awaited<ReturnType<typeof censusProfile>> = null;
  if (csd) {
    try {
      cityValues = await censusProfile("DF_CSD", csd.DGUID);
    } catch (error) {
      if (!isTransient(error)) throw error;
      logger.warn("City census profile unavailable; saving without it", {
        city: csd.CSDNAME,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const data: DemographicsData = {
    area,
    city:
      csd && cityValues
        ? { label: csd.CSDNAME ?? "City", values: cityValues }
        : null,
    place: {
      csdUid: csd?.DGUID.slice(-7) ?? null,
      cmaUid: cma?.CMAUID ?? null,
      cmaPuid: cma?.CMAPUID ?? null,
      cmaName: cma?.CMANAME ?? null,
    },
    censusYear: CENSUS_YEAR,
    fetchedAt: new Date().toISOString(),
  };
  await reportStore.setSection(reportId, SECTION_KEYS.demographics, data);
  return { area: area.label, city: data.city?.label ?? null };
}
