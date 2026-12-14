import { type Province, TYPICAL_PROPERTY_TAX } from "./provinces";

// 2025 total residential property tax rates (municipal upper + lower tier
// and education), as a share of the MPAC assessed value.
// Source: BMA Management Consulting, 2025 Municipal Study ("2025 Total
// Property Tax Rates", pp. 292–294). Toronto checked against toronto.ca
// (0.754087%). Regenerate when the next study is published.

export const PROPERTY_TAX_RATES_YEAR = 2025;

export const PROPERTY_TAX_RATES: Record<string, number> = {
  Ajax: 0.013357,
  Amherstburg: 0.018503,
  Aurora: 0.008509,
  Aylmer: 0.018246,
  Barrie: 0.014118,
  Belleville: 0.019318,
  Bracebridge: 0.014599,
  Brampton: 0.012006,
  Brant: 0.011988,
  Brantford: 0.015364,
  Brock: 0.014221,
  Brockville: 0.017237,
  Burlington: 0.009716,
  Caledon: 0.009354,
  Cambridge: 0.014604,
  "Central Elgin": 0.016835,
  "Centre Wellington": 0.012619,
  "Chatham-Kent": 0.02248,
  Chatsworth: 0.01435,
  Clarington: 0.01365,
  Collingwood: 0.012435,
  Cornwall: 0.019102,
  Dryden: 0.019668,
  "East Gwillimbury": 0.008885,
  "Elliot Lake": 0.026722,
  Erin: 0.011964,
  Espanola: 0.019032,
  Essex: 0.018417,
  "Fort Erie": 0.018185,
  "Georgian Bluffs": 0.012782,
  Georgina: 0.011558,
  Gravenhurst: 0.013715,
  "Greater Sudbury": 0.018263,
  Greenstone: 0.027505,
  "Grey Highlands": 0.014127,
  Grimsby: 0.014013,
  Guelph: 0.013977,
  "Guelph-Eramosa": 0.011636,
  Haldimand: 0.013597,
  "Halton Hills": 0.009555,
  Hamilton: 0.014971,
  "Hamilton Tp": 0.013589,
  Hanover: 0.016966,
  Huntsville: 0.013487,
  Ingersoll: 0.016466,
  Innisfil: 0.011897,
  Kenora: 0.016154,
  Kincardine: 0.016184,
  King: 0.008876,
  Kingston: 0.015518,
  Kitchener: 0.013567,
  Lakeshore: 0.014147,
  "Lambton Shores": 0.012381,
  "Laurentian Valley": 0.01118,
  Lincoln: 0.015524,
  London: 0.016764,
  Mapleton: 0.013963,
  Markham: 0.007003,
  Meaford: 0.015644,
  "Middlesex Centre": 0.013105,
  Milton: 0.00826,
  Minto: 0.01468,
  Mississauga: 0.010339,
  "New Tecumseth": 0.0108,
  Newmarket: 0.008916,
  "Niagara Falls": 0.016684,
  "Niagara-on-the-Lake": 0.012266,
  Norfolk: 0.015738,
  "North Bay": 0.017522,
  "North Dumfries": 0.011326,
  "North Grenville": 0.012786,
  "North Middlesex": 0.014876,
  "North Perth": 0.014322,
  Oakville: 0.008346,
  Orangeville: 0.015128,
  Orillia: 0.015117,
  Oshawa: 0.015245,
  Ottawa: 0.01232,
  "Owen Sound": 0.019723,
  "Parry Sound": 0.017819,
  Pelham: 0.016012,
  Penetanguishene: 0.016333,
  Petawawa: 0.011021,
  Peterborough: 0.017691,
  Pickering: 0.012882,
  "Port Colborne": 0.021651,
  "Port Hope": 0.019732,
  "Prince Edward County": 0.012555,
  Puslinch: 0.010686,
  "Quinte West": 0.016907,
  Ramara: 0.0109,
  Renfrew: 0.019201,
  "Richmond Hill": 0.00737,
  Sarnia: 0.017337,
  "Saugeen Shores": 0.014733,
  "Sault Ste. Marie": 0.018494,
  Scugog: 0.013334,
  "South Bruce Peninsula": 0.013082,
  Southgate: 0.016186,
  Springwater: 0.009225,
  "St. Catharines": 0.017749,
  "St. Thomas": 0.01722,
  Stratford: 0.01707,
  "Strathroy-Caradoc": 0.014195,
  Tay: 0.012232,
  "Thames Centre": 0.010993,
  "The Blue Mountains": 0.00995,
  Thorold: 0.01697,
  "Thunder Bay": 0.018563,
  Tillsonburg: 0.015851,
  Timmins: 0.020718,
  Tiny: 0.008836,
  Toronto: 0.007541,
  Vaughan: 0.007327,
  Wainfleet: 0.018401,
  Waterloo: 0.013655,
  Welland: 0.019016,
  Wellesley: 0.012149,
  "Wellington North": 0.0144,
  "West Grey": 0.014878,
  "West Lincoln": 0.014263,
  "West Perth": 0.012603,
  Whitby: 0.013322,
  "Whitchurch-Stouffville": 0.008296,
  "Whitewater Region": 0.013666,
  Wilmot: 0.012207,
  Windsor: 0.020953,
  Woolwich: 0.011561,
};

/** Ontario median of the municipalities above (2025). */
export const ONTARIO_MEDIAN_TAX_RATE = 0.014171;

/** The rate for a city name from the report (case and "City of" tolerant). */
export function propertyTaxRateFor(city: string | null | undefined) {
  if (!city) return null;
  const clean = city
    .replace(/^(city|town|township|municipality) of /i, "")
    .trim()
    .toLowerCase();
  const hit = Object.keys(PROPERTY_TAX_RATES).find(
    (k) => k.toLowerCase() === clean,
  );
  return hit ? { name: hit, rate: PROPERTY_TAX_RATES[hit] } : null;
}

// ---------------------------------------------------------------------------
// Outside Ontario: 2026 total residential rates for the larger cities, as a
// share of the assessed (market) value on the assessment notice: municipal
// levy plus school/provincial and the other levies every home pays. Where
// only part of the value is taxed (Saskatchewan 80%, Manitoba 45%), the rate
// is converted to a share of the full assessed value.
//
// From each municipality's 2026 tax rate bylaw, rate table or budget (and
// the province's education rate), checked against the city's document for
// all but Kelowna, Lethbridge, Regina, Laval and Québec City (2026 rate),
// whose official pages we couldn't read; those use bubblewatch.ca's
// compilation of the same city sources, which matched every figure we did
// check. Québec rates add the 2026–27 school tax ($0.07899 per $100, set
// province-wide). Update each spring as cities set new rates.
// ---------------------------------------------------------------------------


export const CANADA_TAX_RATES_YEAR = 2026;

type CityRate = { rate: number; note?: string };

const BC_NOTE = "Before the provincial home owner grant.";
const QC_NOTE = "Includes the 2026–27 school tax.";
const NB_NOTE = "Owner-occupied homes; landlords also pay the provincial rate.";

export const CANADA_TAX_RATES: Partial<Record<Province, Record<string, CityRate>>> = {
  BC: {
    Abbotsford: { rate: 0.00452071, note: BC_NOTE },
    Burnaby: { rate: 0.00328373, note: BC_NOTE },
    Coquitlam: { rate: 0.003852, note: BC_NOTE },
    Kelowna: { rate: 0.0047408, note: BC_NOTE },
    Richmond: { rate: 0.00353838, note: BC_NOTE },
    Surrey: { rate: 0.00342731, note: `${BC_NOTE} Plus a $300 capital parcel tax.` },
    Vancouver: { rate: 0.00336394, note: BC_NOTE },
    Victoria: { rate: 0.0056559, note: BC_NOTE },
  },
  AB: {
    Calgary: { rate: 0.0066499 },
    Edmonton: { rate: 0.0103637 },
    Lethbridge: { rate: 0.0105022 },
    "Red Deer": { rate: 0.0097289 },
  },
  SK: {
    // Taxed on 80% of the assessed value.
    Regina: { rate: 0.01281 },
    Saskatoon: { rate: 0.0104668 },
  },
  MB: {
    // (13.372 municipal + 15.994 Winnipeg School Division mills) on 45%.
    Winnipeg: {
      rate: 0.0132147,
      note: "Winnipeg School Division; other divisions differ. Before Manitoba's $1,600 homeowner tax credit.",
    },
  },
  QC: {
    // Median neighbourhood rate (5.233) + transit 1.417 + debt 0.830 per $1,000.
    Gatineau: { rate: 0.0082699, note: `Varies by neighbourhood. ${QC_NOTE}` },
    Laval: { rate: 0.0066989, note: QC_NOTE },
    Longueuil: { rate: 0.0082019, note: QC_NOTE },
    // Central rates (0.4725) plus a typical borough's (about 0.07) per $100.
    "Montréal": { rate: 0.0062149, note: `Varies by borough. ${QC_NOTE}` },
    "Québec City": {
      rate: 0.0082539,
      note: `${QC_NOTE} Water and garbage are billed separately.`,
    },
  },
  NB: {
    Fredericton: { rate: 0.013086, note: NB_NOTE },
    Moncton: { rate: 0.013614, note: NB_NOTE },
    "Saint John": { rate: 0.01535, note: NB_NOTE },
  },
  NS: {
    // Urban general 0.687 + provincial 0.300 + supplementary education,
    // climate, right-of-way, hydrant and local transit area rates.
    Halifax: {
      rate: 0.01135,
      note: "Urban core with local transit; suburban and rural areas pay less.",
    },
  },
  PE: {
    // City 0.67 + provincial 1.70 less the 0.70 resident credit, per $100.
    Charlottetown: { rate: 0.0167, note: "After the provincial tax credit for PEI residents." },
  },
  NL: {
    "St. John's": { rate: 0.0091, note: "Plus a flat water tax." },
  },
};

/** Other names the report's city may come as. */
const ALIASES: Partial<Record<Province, Record<string, string>>> = {
  NS: { dartmouth: "Halifax", "halifax regional municipality": "Halifax" },
};

export type MunicipalTaxRate = {
  name: string;
  rate: number;
  year: number;
  note?: string;
};

/** When the municipality isn't on file: Ontario's median, else a typical provincial rate. */
export const fallbackTaxRate = (province: Province) =>
  province === "ON" ? ONTARIO_MEDIAN_TAX_RATE : TYPICAL_PROPERTY_TAX[province];

/** "Ville de Montréal" / "St John's" → "montreal" / "st john s". */
const normPlace = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^(city|town|township|municipality|ville|cite) (of|de|du) /, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/ city$/, "")
    .trim();

/** Every municipality with a rate in a province, by name. */
export function municipalitiesFor(province: Province): MunicipalTaxRate[] {
  if (province === "ON") {
    return Object.entries(PROPERTY_TAX_RATES)
      .map(([name, rate]) => ({ name, rate, year: PROPERTY_TAX_RATES_YEAR }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return Object.entries(CANADA_TAX_RATES[province] ?? {})
    .map(([name, r]) => ({ name, ...r, year: CANADA_TAX_RATES_YEAR }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** A municipality's rate by its exact name in the table. */
export function municipalTaxRate(
  province: Province,
  name: string,
): MunicipalTaxRate | null {
  if (province === "ON") {
    const rate = PROPERTY_TAX_RATES[name];
    return rate == null ? null : { name, rate, year: PROPERTY_TAX_RATES_YEAR };
  }
  const r = CANADA_TAX_RATES[province]?.[name];
  return r ? { name, ...r, year: CANADA_TAX_RATES_YEAR } : null;
}

/**
 * The rate for a report's city in its province (case, accent and "City of"
 * tolerant), or null when that municipality isn't on file. A same-named
 * place in another province never matches.
 */
export function taxRateFor(
  province: Province,
  city: string | null | undefined,
): MunicipalTaxRate | null {
  if (!city) return null;
  if (province === "ON") {
    const hit = propertyTaxRateFor(city);
    return hit ? { ...hit, year: PROPERTY_TAX_RATES_YEAR } : null;
  }
  const key = normPlace(city);
  const alias = ALIASES[province]?.[key];
  if (alias) return municipalTaxRate(province, alias);
  const name = Object.keys(CANADA_TAX_RATES[province] ?? {}).find(
    (n) => normPlace(n) === key,
  );
  return name ? municipalTaxRate(province, name) : null;
}
