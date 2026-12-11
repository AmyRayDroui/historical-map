import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import { ERAS, erasKey } from "../../lib/eras";
import type { Site } from "./types";

const round = (n: number) => Math.round(n * 1e5) / 1e5;
function roundCoords(c: unknown): unknown {
  if (typeof (c as number[])[0] === "number") return (c as Position).map(round);
  return (c as unknown[]).map(roundCoords);
}

/** Lower rank wins label/icon collisions: polygon + Wikidata first, bare points last. */
function rank(s: Site) {
  return (s.polygon ? 0 : 1) + (s.wikidata ? 0 : 1);
}

function props(s: Site) {
  const p: Record<string, string | number | boolean> = {
    id: s.id,
    name_en: s.name_en,
    eras_key: erasKey(s.eras), // string, not array: GeoJSON sources flatten arrays, and `in` does substring matching on strings
    primary: s.eras[0] ?? "",
    has_polygon: !!s.polygon,
    rank: rank(s),
  };
  const opt = { name_ar: s.name_ar, description: s.description, image: s.image, wikipedia: s.wikipedia, pleiades: s.pleiades, wikidata: s.wikidata, osm: s.osm };
  for (const [k, v] of Object.entries(opt)) if (v) p[k] = v;
  if (s.names) p.names = JSON.stringify(s.names); // a string: MapLibre hands nested arrays back as JSON anyway
  if (s.start !== undefined) p.start = s.start;
  if (s.end !== undefined) p.end = s.end;
  return p;
}

export function writeOutputs(sites: Site[], meta: Record<string, unknown>, outDir = "public/data") {
  mkdirSync(outDir, { recursive: true });
  const points: FeatureCollection = {
    type: "FeatureCollection",
    features: sites.map((s): Feature => ({ type: "Feature", properties: props(s), geometry: { type: "Point", coordinates: [round(s.lon), round(s.lat)] } })),
  };
  const areas: FeatureCollection = {
    type: "FeatureCollection",
    features: sites
      .filter((s) => s.polygon)
      .map((s): Feature => ({ type: "Feature", properties: props(s), geometry: { ...s.polygon!, coordinates: roundCoords(s.polygon!.coordinates) } as Geometry })),
  };
  const perEra = Object.fromEntries(ERAS.map((e) => [e.id, sites.filter((s) => s.eras.includes(e.id)).length]));
  writeFileSync(join(outDir, "sites-points.geojson"), JSON.stringify(points));
  writeFileSync(join(outDir, "site-areas.geojson"), JSON.stringify(areas));
  writeFileSync(join(outDir, "meta.json"), JSON.stringify({ generated: new Date().toISOString(), sites: sites.length, polygons: areas.features.length, perEra, ...meta }, null, 1));
  console.log(`wrote ${sites.length} sites (${areas.features.length} polygons) to ${outDir}`);
}
