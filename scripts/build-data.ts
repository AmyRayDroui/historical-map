/**
 * npm run data
 * OSM (geometry) → clip to the study region → Wikidata (names, image, text) → Pleiades (periods) → public/data/*.geojson
 * Flags: --golan  --refresh (ignore .cache/)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import centroid from "@turf/centroid";
import type { Feature, Geometry, Polygon, MultiPolygon } from "geojson";
import { OSM_TAG_TO_ERA, erasForRange, sortEras, type EraId } from "../lib/eras";
import { config } from "./config";
import { makeClipper } from "./lib/region";
import { fetchSites } from "./lib/overpass";
import { fetchPleiades } from "./lib/pleiades";
import { fetchWikidata, thumb } from "./lib/wikidata";
import { writeOutputs } from "./lib/output";
import type { Site } from "./lib/types";

interface Override {
  name_en?: string;
  name_he?: string;
  description?: string;
  eras?: EraId[];
  add_eras?: EraId[];
  start?: number;
  end?: number;
  exclude?: boolean;
}

const norm = (v: string) => v.trim().toLowerCase().replace(/[\s-]+/g, "_");
const parseYear = (v?: string) => (v && /^-?\d{1,4}$/.test(v.trim()) ? Number(v.trim()) : undefined);

function erasFromOsmTags(tags: Record<string, string>): EraId[] {
  const out: EraId[] = [];
  for (const key of ["historic:civilization", "historic:period", "period", "site_type"]) {
    for (const raw of (tags[key] ?? "").split(";")) {
      const era = OSM_TAG_TO_ERA[norm(raw)];
      if (era) out.push(era);
    }
  }
  return out;
}

async function main() {
  const inside = makeClipper();
  const overrides: Record<string, Override> = existsSync("data/overrides.json") ? JSON.parse(readFileSync("data/overrides.json", "utf8")) : {};
  console.log(`Study region clip: Golan ${config.includeGolan ? "in" : "out"}`);

  // 1. Overpass
  const features = await fetchSites();
  console.log(`Overpass: ${features.length} features`);

  // 2. Clip at build time on one representative point per site
  type Raw = { id: string; tags: Record<string, string>; lon: number; lat: number; polygon?: Polygon | MultiPolygon };
  const raws: Raw[] = [];
  let outside = 0;
  for (const f of features as Feature<Geometry, Record<string, string>>[]) {
    const geom = f.geometry;
    if (!geom || geom.type === "GeometryCollection") continue;
    const [lon, lat] = centroid(f as Feature<Geometry>).geometry.coordinates;
    if (!inside(lon, lat)) {
      outside++;
      continue;
    }
    const id = String(f.id ?? f.properties?.id);
    raws.push({ id, tags: f.properties ?? {}, lon, lat, polygon: geom.type === "Polygon" || geom.type === "MultiPolygon" ? geom : undefined });
  }
  console.log(`Clip: kept ${raws.length}, dropped ${outside} outside`);

  // 3. Wikidata + Pleiades
  const wd = await fetchWikidata(raws.map((r) => r.tags.wikidata).filter((q) => /^Q\d+$/.test(q ?? "")));
  const pl = await fetchPleiades();

  // 4. Normalise
  const sites: Site[] = [];
  const undated: string[] = [];
  for (const r of raws) {
    const ov = overrides[r.id] ?? {};
    if (ov.exclude) continue;
    const info = r.tags.wikidata ? wd.get(r.tags.wikidata) : undefined;
    const place = info?.pleiades ? pl.get(info.pleiades) : undefined;

    const eras = new Set<EraId>(erasFromOsmTags(r.tags));
    let start = parseYear(r.tags.start_date);
    let end = parseYear(r.tags.end_date);
    if (start !== undefined && end === undefined) end = start;
    if (place?.minDate !== undefined && place.maxDate !== undefined) {
      erasForRange(place.minDate, place.maxDate).forEach((e) => eras.add(e));
      start ??= place.minDate;
      end ??= place.maxDate;
    }
    if (start !== undefined && end !== undefined) erasForRange(start, end).forEach((e) => eras.add(e));
    if (eras.size === 0 && info?.inception !== undefined) erasForRange(info.inception, info.inception).forEach((e) => eras.add(e));
    ov.add_eras?.forEach((e) => eras.add(e));
    const finalEras = ov.eras ?? sortEras(eras);

    const name_en = ov.name_en ?? r.tags["name:en"] ?? info?.en ?? r.tags.name ?? "";
    if (!name_en && !r.tags["name:he"] && !info?.he) continue; // unnamed: skip
    if (finalEras.length === 0) {
      undated.push(`${r.id} ${name_en}`);
      continue;
    }
    sites.push({
      id: r.id,
      name_en: name_en || (r.tags["name:he"] ?? info?.he ?? ""),
      name_he: ov.name_he ?? r.tags["name:he"] ?? info?.he ?? "",
      name_ar: r.tags["name:ar"] ?? info?.ar ?? "",
      eras: finalEras,
      start: ov.start ?? start,
      end: ov.end ?? end,
      description: ov.description ?? info?.description ?? r.tags.description ?? "",
      image: thumb(info?.image ?? ""),
      wikipedia: info?.wikipedia ?? (r.tags.wikipedia?.startsWith("en:") ? `https://en.wikipedia.org/wiki/${encodeURIComponent(r.tags.wikipedia.slice(3).replace(/ /g, "_"))}` : ""),
      pleiades: info?.pleiades ? `https://pleiades.stoa.org/places/${info.pleiades}` : "",
      wikidata: r.tags.wikidata ?? "",
      osm: `https://www.openstreetmap.org/${r.id}`,
      lon: r.lon,
      lat: r.lat,
      polygon: r.polygon,
    });
  }
  console.log(`Normalised: ${sites.length} dated sites, ${undated.length} without era (see .cache/undated.txt, add overrides)`);
  mkdirSync(".cache", { recursive: true });
  writeFileSync(".cache/undated.txt", undated.join("\n"));

  writeOutputs(sites, { sample: false, golan: config.includeGolan });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
