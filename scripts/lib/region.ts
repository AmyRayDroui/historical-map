import { readFileSync } from "node:fs";
import { join } from "node:path";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import type { Feature, FeatureCollection, Polygon } from "geojson";
import { config } from "../config";

/** Bounding box of the study region, [south, west, north, east]: the Overpass query uses it, the clip trims it. */
export const REGION_BBOX = [27.5, 33.3, 33.8, 36.7] as const;

/** Returns a point-in-region test built from data/region.geojson and the config flags. */
export function makeClipper() {
  const fc = JSON.parse(readFileSync(join(process.cwd(), "data/region.geojson"), "utf8")) as FeatureCollection<Polygon>;
  const roles: string[] = ["main"];
  if (config.includeGolan) roles.push("golan");
  const polys = fc.features.filter((f) => roles.includes(String(f.properties?.role)));
  if (!polys.some((f) => f.properties?.role === "main")) throw new Error("region.geojson has no feature with role 'main'");
  return (lon: number, lat: number) => polys.some((f: Feature<Polygon>) => booleanPointInPolygon([lon, lat], f));
}
