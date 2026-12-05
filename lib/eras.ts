/**
 * Era taxonomy: shared by the data script (tag → era mapping) and the app (slider, legend, icons).
 * Years use astronomical-style signs: negative = BCE, positive = CE.
 */

export type EraId =
  | "canaanite"
  | "philistine"
  | "israelite"
  | "persian"
  | "hellenistic"
  | "nabataean"
  | "hasmonean"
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
  color: string; // ink colour for polygons, icon rings, slider seal
  /** Values of OSM `historic:civilization` / `historic:period` / `start_date` text that map here. */
  osmTags: string[];
}

export const ERAS: Era[] = [
  { id: "canaanite", label: "Canaanite / Bronze Age", short: "Canaanite", start: -3300, end: -1200, color: "#8f6b44", osmTags: ["canaanite", "bronze_age", "early_bronze_age", "middle_bronze_age", "late_bronze_age", "chalcolithic"] },
  { id: "philistine", label: "Philistine", short: "Philistine", start: -1175, end: -604, color: "#3f7d8f", osmTags: ["philistine"] },
  { id: "israelite", label: "Israelite / Iron Age", short: "Iron Age", start: -1200, end: -586, color: "#b5602b", osmTags: ["israelite", "iron_age", "biblical", "judahite", "kingdom_of_israel", "kingdom_of_judah"] },
  { id: "persian", label: "Persian", short: "Persian", start: -539, end: -332, color: "#2e7d6b", osmTags: ["persian", "achaemenid", "phoenician"] },
  { id: "hellenistic", label: "Hellenistic", short: "Hellenistic", start: -332, end: -167, color: "#b38b2d", osmTags: ["hellenistic", "greek", "seleucid", "ptolemaic"] },
  { id: "nabataean", label: "Nabataean", short: "Nabataean", start: -312, end: 106, color: "#c4687a", osmTags: ["nabataean", "nabatean"] },
  { id: "hasmonean", label: "Hasmonean", short: "Hasmonean", start: -167, end: -37, color: "#7d8b35", osmTags: ["hasmonean", "maccabean"] },
  { id: "roman", label: "Herodian / Roman", short: "Roman", start: -37, end: 324, color: "#9e2f35", osmTags: ["roman", "herodian", "second_temple"] },
  { id: "byzantine", label: "Byzantine", short: "Byzantine", start: 324, end: 638, color: "#5e3e8e", osmTags: ["byzantine", "late_antique"] },
  { id: "early-islamic", label: "Early Islamic (Caliphates)", short: "Early Islamic", start: 638, end: 1099, color: "#1f7a52", osmTags: ["early_muslim", "early_islamic", "umayyad", "abbasid", "fatimid", "islamic", "muslim", "arab"] },
  { id: "crusader", label: "Crusader", short: "Crusader", start: 1099, end: 1291, color: "#4a5a78", osmTags: ["crusader", "frankish", "ayyubid", "medieval"] },
  { id: "mamluk", label: "Mamluk", short: "Mamluk", start: 1250, end: 1517, color: "#94406c", osmTags: ["mamluk"] },
  { id: "ottoman", label: "Ottoman", short: "Ottoman", start: 1517, end: 1917, color: "#2d4a8a", osmTags: ["ottoman", "turkish"] },
];

export const ERA_BY_ID: Record<EraId, Era> = Object.fromEntries(ERAS.map((e) => [e.id, e])) as Record<EraId, Era>;

/** OSM tag value → era id lookup (lower-cased, spaces and hyphens → underscores). */
export const OSM_TAG_TO_ERA: Record<string, EraId> = Object.fromEntries(
  ERAS.flatMap((e) => e.osmTags.map((t) => [t, e.id] as const)),
);

/** Eras whose range overlaps [start, end]. Eras that overlap by only a few decades are ignored. */
export function erasForRange(start: number, end: number, minOverlap = 30): EraId[] {
  if (start > end) [start, end] = [end, start];
  return ERAS.filter((e) => Math.min(end, e.end) - Math.max(start, e.start) >= Math.min(minOverlap, end - start)).map((e) => e.id);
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
