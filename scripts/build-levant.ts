/**
 * npm run levant
 * Southern Levant Through Time (CC BY 4.0) → two files the map draws:
 *   public/data/places.geojson  places, each with its dated names (`names`: [from, to, text, primary])
 *   public/data/realms.geojson  the sourced territories, each with the years it held (`t0`, `t1`)
 * The map picks names and realms for the year on the slider, so eras can overlap.
 * Flags: --no-golan  --refresh (re-download into .cache/levant/)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Feature, FeatureCollection, Geometry, Point, Position } from "geojson";
import { loadLevant, type LevantName, type LevantPlace, type LevantTerritory } from "./lib/levant";
import { makeClipper } from "./lib/region";

/** Empires whose polygon would cover the whole map; their provinces say more, so only those are drawn. */
const UMBRELLA = new Set(["achaemenid-empire", "roman-empire", "byzantine-empire", "abbasid-caliphate", "mamluk-sultanate", "ottoman-empire"]);

/** Places the dataset maps because of their history, but that lie in Syria. */
const SKIP_PLACES = new Set(["damascus", "bosra"]);

/** The dataset treats undated names as current usage from 1800. */
const UNDATED_FROM = 1800;

const round3 = (n: number) => Math.round(n * 1e3) / 1e3;
const roundCoords = (c: unknown): unknown => (typeof (c as number[])[0] === "number" ? (c as Position).map(round3) : (c as unknown[]).map(roundCoords));

/** "Mamluk province (niyaba/mamlaka) of Gaza" → "Mamluk province of Gaza"; "Egypt (New Kingdom): rule of Canaan" → "Egypt". */
function realmLabel(name: string) {
  return name
    .replace(/\s*\([^)]*\)/g, "")
    .split(/[:,]/)[0]
    .trim();
}

// ---- place names -------------------------------------------------------------------------------

/** Years a name was in use, as [from, to]. Undated names run from the first dated modern name (or 1800). */
function span(n: LevantName, modernFloor: number): [number, number] {
  const s = n.start?.year;
  const e = n.end?.year;
  if (s === undefined && e === undefined) return [modernFloor, Infinity];
  return [s ?? -Infinity, e ?? Infinity];
}

/** Every name with the years it was in use, for the map to pick from. 9999 means still in use. */
function namesOf(place: LevantPlace): [number, number, string, number][] {
  const names = place.names ?? [];
  // A dated modern name (Tel Aviv 1909, Eilat 1949) means the undated ones cannot be older than that.
  const floor = Math.min(...names.map((n) => n.start?.year ?? Infinity).filter((y) => y >= UNDATED_FROM));
  const modernFloor = Number.isFinite(floor) ? floor : UNDATED_FROM;
  return names.map((n) => {
    const [s, e] = span(n, modernFloor);
    return [s === -Infinity ? -9999 : s, e === Infinity ? 9999 : e, n.display?.en ?? n.text, n.primary ? 1 : 0];
  });
}

/** Lower sorts first when labels collide. */
const KIND_RANK: Record<string, number> = { city: 0, port: 1, town: 2, fortress: 3, "holy-site": 3, "archaeological-site": 4, village: 5, region: 0 };
const rankOf = (kind: string[] = []) => Math.min(...kind.map((k) => KIND_RANK[k] ?? 5), 5);

function buildPlaces(places: LevantPlace[], inside: (lon: number, lat: number) => boolean) {
  const features: Feature<Point>[] = [];
  for (const p of places) {
    if (!p.coords || SKIP_PLACES.has(p.id) || !inside(p.coords[0], p.coords[1])) continue;
    const names = namesOf(p);
    if (!names.length) continue;
    const props: Record<string, unknown> = { id: p.id, name_en: p.name.en, kind: (p.kind ?? []).join(","), rank: rankOf(p.kind), names };
    if (p.wikidata) props.wikidata = p.wikidata;
    features.push({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: p.coords.map((c) => Math.round(c * 1e5) / 1e5) } });
  }
  return { type: "FeatureCollection", features } as FeatureCollection<Point>;
}

// ---- realms --------------------------------------------------------------------------------------

function buildRealms(territories: FeatureCollection<Geometry, LevantTerritory>, polities: { id: string; name: { en: string } }[]) {
  const names = Object.fromEntries(polities.map((p) => [p.id, p.name.en]));
  const tone = (owner: string) => [...owner].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 3; // only tells neighbours apart
  const features: Feature<Geometry>[] = territories.features
    .filter((f) => !UMBRELLA.has(f.properties.owner))
    .map((f) => ({
      type: "Feature",
      properties: {
        owner: f.properties.owner,
        name: realmLabel(names[f.properties.owner] ?? f.properties.owner),
        tone: tone(f.properties.owner),
        certainty: f.properties.certainty,
        confidence: f.properties.confidence,
        t0: f.properties.t0,
        t1: f.properties.t1 ?? 9999,
      },
      geometry: { ...f.geometry, coordinates: roundCoords((f.geometry as { coordinates: unknown }).coordinates) } as Geometry,
    }));
  return { type: "FeatureCollection", features } as FeatureCollection<Geometry>;
}

async function main() {
  const levant = await loadLevant();
  const places = buildPlaces(levant.places, makeClipper());
  const realms = buildRealms(levant.territories, levant.polities);
  mkdirSync("public/data", { recursive: true });
  writeFileSync("public/data/places.geojson", JSON.stringify(places));
  writeFileSync("public/data/realms.geojson", JSON.stringify(realms));
  console.log(`places: ${places.features.length} in the region; realms: ${realms.features.length} territories`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
