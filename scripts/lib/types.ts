import type { Polygon, MultiPolygon } from "geojson";
import type { EraId } from "../../lib/eras";

export interface Site {
  id: string; // OSM id like "way/123", or a stable slug for sample data
  name_en: string;
  name_he: string;
  name_ar: string;
  eras: EraId[];
  start?: number;
  end?: number;
  description: string;
  image: string;
  wikipedia: string;
  pleiades: string;
  wikidata: string;
  osm: string;
  lon: number;
  lat: number;
  polygon?: Polygon | MultiPolygon;
}
