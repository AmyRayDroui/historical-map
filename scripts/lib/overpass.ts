import osmtogeojson from "osmtogeojson";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { config } from "../config";
import { cached, fetchRetry } from "./http";
import { REGION_BBOX } from "./region";

// PLAN §1. A bounding box rather than a country area, because the study region spans Israel, the West Bank,
// Gaza, Jordan, Lebanon and Sinai. The exact clip to data/region.geojson happens afterwards.
export const QUERY = `[out:json][timeout:180];
nwr["historic"="archaeological_site"](${REGION_BBOX.join(",")});
out geom tags;`;

export async function fetchSites(): Promise<Feature<Geometry, Record<string, string>>[]> {
  const buf = await cached(".cache/overpass.json", config.refresh, async () => {
    let lastErr: unknown;
    for (const endpoint of config.overpassEndpoints) {
      try {
        console.log(`Overpass: ${endpoint}`);
        const res = await fetchRetry(endpoint, { method: "POST", body: new URLSearchParams({ data: QUERY }) });
        return await res.text();
      } catch (e) {
        lastErr = e;
        console.warn(`  failed: ${(e as Error).message}`);
      }
    }
    throw lastErr;
  });
  const fc = osmtogeojson(JSON.parse(buf.toString("utf8"))) as FeatureCollection<Geometry, Record<string, string>>;
  return fc.features;
}
