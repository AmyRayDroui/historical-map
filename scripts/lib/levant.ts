import type { FeatureCollection, Geometry } from "geojson";
import { config } from "../config";
import { cached, fetchRetry } from "./http";

/**
 * Southern Levant Through Time (https://levantthroughtime.com): sourced place names and territories.
 * Data licence CC BY 4.0, so credit it wherever it is shown (see components/Chrome.tsx).
 * Only two small public files are read, and they are cached in .cache/levant/.
 */
const BASE = "https://levantthroughtime.com/data";

/** A year as the dataset writes it: negative = BCE. */
interface Year {
  year: number;
}

export interface LevantName {
  text: string;
  display?: { en?: string };
  lang?: string;
  start?: Year;
  end?: Year;
  primary?: boolean;
  confidence?: string;
}

export interface LevantPlace {
  id: string;
  name: { en: string };
  wikidata?: string;
  pleiades?: string;
  kind?: string[];
  coords?: [number, number]; // lon, lat
  names?: LevantName[];
}

export interface LevantPolity {
  id: string;
  name: { en: string };
}

export interface LevantTerritory {
  id: string;
  owner: string;
  t0: number;
  t1: number | null; // null = still in force
  certainty: string; // schematic | approximate | surveyed ...
  confidence: string; // documented | estimated | contested
  partial: boolean;
}

export interface Levant {
  places: LevantPlace[];
  polities: LevantPolity[];
  territories: FeatureCollection<Geometry, LevantTerritory>;
}

export async function loadLevant(): Promise<Levant> {
  const get = async (file: string) => (await cached(`.cache/levant/${file}`, config.refresh, async () => Buffer.from(await (await fetchRetry(`${BASE}/${file}`)).arrayBuffer()))).toString("utf8");
  const app = JSON.parse(await get("app-data.en.json")) as { places: LevantPlace[]; polities: LevantPolity[] };
  const territories = JSON.parse(await get("territories.geojson")) as Levant["territories"];
  return { places: app.places, polities: app.polities, territories };
}
