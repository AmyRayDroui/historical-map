/**
 * Era taxonomy: shared by the data script (tag → era mapping) and the app (slider, legend, icons).
 * Years use astronomical-style signs: negative = BCE, positive = CE.
 */

export type EraId =
  | "canaanite"
  | "philistine"
  | "phoenician"
  | "israelite"
  | "persian"
  | "hellenistic"
  | "hasmonean"
  | "nabataean"
  | "roman"
  | "byzantine"
  | "early-islamic"
  | "crusader"
  | "mamluk"
  | "ottoman";

export interface Era {
  id: EraId;
  label: string; // full name, used in the card and legend
  short: string; // slider tick label
  start: number;
  end: number;
  /** Where this era sits on the year slider; anchors rise in list order. Not a date claim. */
  anchor: number;
  /** Row of the era chart this bar sits on: 0 is the top row. Eras that overlap in time need different rows. */
  lane: number;
  /** A people or local kingdom that holds a site while an empire is also in force over the land. */
  local?: boolean;
  color: string; // ink colour for polygons, icon rings, slider seal
  /** Values of OSM `historic:civilization` / `historic:period` / `start_date` text that map here. */
  osmTags: string[];
}

export const ERAS: Era[] = [
  {
    id: "canaanite",
    label: "Canaanite / Bronze Age",
    short: "Canaanite",
    start: -3300,
    end: -1200,
    anchor: -3000,
    lane: 0,
    color: "#8f6b44",
    osmTags: [
      "canaanite",
      "bronze_age",
      "early_bronze_age",
      "middle_bronze_age",
      "late_bronze_age",
      "chalcolithic",
    ],
  },
  {
    id: "israelite",
    label: "Israelite / Iron Age",
    short: "Iron Age",
    start: -1200,
    end: -586,
    anchor: -800,
    lane: 0,
    color: "#b5602b",
    osmTags: [
      "israelite",
      "iron_age",
      "biblical",
      "judahite",
      "kingdom_of_israel",
      "kingdom_of_judah",
    ],
  },
  {
    id: "philistine",
    label: "Philistine",
    short: "Philistine",
    start: -1175,
    end: -604,
    anchor: -1100,
    lane: 1,
    local: true,
    color: "#3f7d8f",
    osmTags: ["philistine"],
  },
  {
    id: "phoenician",
    label: "Phoenician",
    short: "Phoenician",
    start: -1200,
    end: -332,
    anchor: -950,
    lane: 2,
    local: true,
    color: "#7a2a6e",
    osmTags: ["phoenician", "tyrian", "sidonian"],
  },
  {
    id: "persian",
    label: "Persian",
    short: "Persian",
    start: -539,
    end: -332,
    anchor: -450,
    lane: 0,
    color: "#2e7d6b",
    osmTags: ["persian", "achaemenid"],
  },
  {
    id: "hellenistic",
    label: "Hellenistic",
    short: "Hellenistic",
    start: -332,
    end: -167,
    anchor: -250,
    lane: 0,
    color: "#b38b2d",
    osmTags: ["hellenistic", "greek", "seleucid", "ptolemaic"],
  },
  {
    id: "hasmonean",
    label: "Hasmonean",
    short: "Hasmonean",
    start: -167,
    end: -37,
    anchor: -90,
    lane: 0,
    color: "#7d8b35",
    osmTags: ["hasmonean", "maccabean"],
  },
  {
    id: "nabataean",
    label: "Nabataean",
    short: "Nabataean",
    start: -312,
    end: 106,
    anchor: 20,
    lane: 1,
    local: true,
    color: "#c4687a",
    osmTags: ["nabataean", "nabatean"],
  },
  {
    id: "roman",
    label: "Herodian / Roman",
    short: "Roman",
    start: -37,
    end: 324,
    anchor: 150,
    lane: 0,
    color: "#9e2f35",
    osmTags: ["roman", "herodian", "second_temple"],
  },
  {
    id: "byzantine",
    label: "Byzantine",
    short: "Byzantine",
    start: 324,
    end: 638,
    anchor: 500,
    lane: 0,
    color: "#5e3e8e",
    osmTags: ["byzantine", "late_antique"],
  },
  {
    id: "early-islamic",
    label: "Early Islamic (Caliphates)",
    short: "Early Islamic",
    start: 638,
    end: 1099,
    anchor: 850,
    lane: 1,
    color: "#1f7a52",
    osmTags: [
      "early_muslim",
      "early_islamic",
      "umayyad",
      "abbasid",
      "fatimid",
      "islamic",
      "muslim",
      "arab",
    ],
  },
  {
    id: "crusader",
    label: "Crusader",
    short: "Crusader",
    start: 1099,
    end: 1291,
    anchor: 1150,
    lane: 0,
    color: "#4a5a78",
    osmTags: ["crusader", "frankish", "ayyubid", "medieval"],
  },
  {
    id: "mamluk",
    label: "Mamluk",
    short: "Mamluk",
    start: 1250,
    end: 1517,
    anchor: 1380,
    lane: 1,
    color: "#94406c",
    osmTags: ["mamluk"],
  },
  {
    id: "ottoman",
    label: "Ottoman",
    short: "Ottoman",
    start: 1517,
    end: 1917,
    anchor: 1850,
    lane: 1,
    color: "#2d4a8a",
    osmTags: ["ottoman", "turkish"],
  },
];

export const ERA_BY_ID: Record<EraId, Era> = Object.fromEntries(
  ERAS.map((e) => [e.id, e]),
) as Record<EraId, Era>;

/** OSM tag value → era id lookup (lower-cased, spaces and hyphens → underscores). */
export const OSM_TAG_TO_ERA: Record<string, EraId> = Object.fromEntries(
  ERAS.flatMap((e) => e.osmTags.map((t) => [t, e.id] as const)),
);

/** Eras whose range overlaps [start, end]. Eras that overlap by only a few decades are ignored. */
export function erasForRange(
  start: number,
  end: number,
  minOverlap = 30,
): EraId[] {
  if (start > end) [start, end] = [end, start];
  return ERAS.filter(
    (e) =>
      Math.min(end, e.end) - Math.max(start, e.start) >=
      Math.min(minOverlap, end - start),
  ).map((e) => e.id);
}

/** Sort era ids in slider order and drop duplicates. */
export function sortEras(ids: Iterable<EraId>): EraId[] {
  const set = new Set(ids);
  return ERAS.filter((e) => set.has(e.id)).map((e) => e.id);
}

/** "1200 BCE", "638 CE" */
export function formatYear(y: number): string {
  return y < 0 ? `${-y} BCE` : `${y} CE`;
}

/** Substring key used by map filters: `|roman|byzantine|`. */
export function erasKey(ids: EraId[]): string {
  return ids.length ? `|${ids.join("|")}|` : "";
}

/**
 * Time axis of the timeline: piecewise linear through these [year, position 0 to 1] knots.
 * The long Bronze Age is squeezed so the short later periods stay wide enough to read.
 */
export const AXIS_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [-3300, 0],
  [-1200, 0.14],
  [-332, 0.4],
  [324, 0.62],
  [1099, 0.77],
  [1917, 1],
];

export const AXIS_START = AXIS_KNOTS[0][0];
export const AXIS_END = AXIS_KNOTS[AXIS_KNOTS.length - 1][0];

/** Timeline position (0 to 1) of a year. */
export function yearToPos(y: number): number {
  if (y <= AXIS_START) return 0;
  for (let i = 1; i < AXIS_KNOTS.length; i++) {
    const [y1, p1] = AXIS_KNOTS[i];
    if (y <= y1) {
      const [y0, p0] = AXIS_KNOTS[i - 1];
      return p0 + ((y - y0) / (y1 - y0)) * (p1 - p0);
    }
  }
  return 1;
}

export function posToYear(p: number): number {
  const x = Math.min(Math.max(p, 0), 1);
  for (let i = 1; i < AXIS_KNOTS.length; i++) {
    const [y1, p1] = AXIS_KNOTS[i];
    if (x <= p1) {
      const [y0, p0] = AXIS_KNOTS[i - 1];
      return Math.round(y0 + ((x - p0) / (p1 - p0)) * (y1 - y0));
    }
  }
  return AXIS_END;
}

/** Eras with the timeline row each one sits on, as set by its `lane`. */
export function laneEras(): { era: Era; lane: number }[] {
  return ERAS.map((era) => ({ era, lane: era.lane }));
}

/** Eras in force in a year. They overlap: Hasmonean and Nabataean, Philistine and Israelite. */
export function activeEras(year: number): Era[] {
  return ERAS.filter((e) => e.start <= year && year <= e.end);
}

/**
 * The era whose icon a site wears in a year, among the site's own eras that are in force.
 * A local people or kingdom holds its own sites; otherwise the era begun most recently controls.
 */
export function controllingEra(erasKeyValue: string, year: number): Era | null {
  const mine = activeEras(year).filter((e) =>
    erasKeyValue.includes(`|${e.id}|`),
  );
  if (!mine.length) return null;
  return (
    mine.find((e) => e.local) ??
    mine.reduce((a, b) => (b.start > a.start ? b : a))
  );
}
