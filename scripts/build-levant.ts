/**
 * npm run levant
 * Southern Levant Through Time (CC BY 4.0) → two files the map draws:
 *   public/data/places.geojson  places with the name in use in each era (`n_<era>` properties)
 *   public/data/realms.geojson  the sourced territories in force in each era
 * Each era is read at one reference year (ERA_YEAR), so an era shows one coherent moment, not a blend.
 * Flags: --golan  --refresh (re-download into .cache/levant/)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Feature, FeatureCollection, Geometry, Point, Position } from "geojson";
import { ERAS, type EraId } from "../lib/eras";
import { loadLevant, type LevantName, type LevantPlace, type LevantTerritory } from "./lib/levant";
import { makeClipper } from "./lib/region";

/** The year each era is read at. It must fall inside the era (checked below). */
export const ERA_YEAR: Record<EraId, number> = {
  canaanite: -1300, // Egyptian rule of Canaan, the Amarna-period city-states
  philistine: -1050,
  israelite: -850, // the divided monarchy
  persian: -450,
  hellenistic: -250,
  nabataean: 50, // the kingdom at its widest, beside the Roman province of Judaea
  hasmonean: -90,
  roman: 150, // Syria Palaestina; Jerusalem is Aelia Capitolina
  byzantine: 500,
  "early-islamic": 800,
  crusader: 1150,
  mamluk: 1350,
  ottoman: 1895,
};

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

/** The name in use at `year`: primary names first, then the one adopted most recently (Caesarea over Straton's Tower). */
function nameAt(place: LevantPlace, year: number): string | null {
  const names = place.names ?? [];
  // A dated modern name (Tel Aviv 1909, Eilat 1949) means the undated ones cannot be older than that.
  const floor = Math.min(...names.map((n) => n.start?.year ?? Infinity).filter((y) => y >= UNDATED_FROM));
  const modernFloor = Number.isFinite(floor) ? floor : UNDATED_FROM;
  const live = names
    .map((n, i) => ({ n, i, s: span(n, modernFloor) }))
    .filter(({ s }) => s[0] <= year && year <= s[1])
    .sort((a, b) => Number(!!b.n.primary) - Number(!!a.n.primary) || b.s[0] - a.s[0] || a.i - b.i);
  const best = live[0]?.n;
  return best ? (best.display?.en ?? best.text) : null;
}

/** Lower sorts first when labels collide. */
const KIND_RANK: Record<string, number> = { city: 0, port: 1, town: 2, fortress: 3, "holy-site": 3, "archaeological-site": 4, village: 5, region: 0 };
const rankOf = (kind: string[] = []) => Math.min(...kind.map((k) => KIND_RANK[k] ?? 5), 5);

function buildPlaces(places: LevantPlace[], inside: (lon: number, lat: number) => boolean) {
  const features: Feature<Point>[] = [];
  const perEra = Object.fromEntries(ERAS.map((e) => [e.id, 0])) as Record<EraId, number>;
  for (const p of places) {
    if (!p.coords || SKIP_PLACES.has(p.id) || !inside(p.coords[0], p.coords[1])) continue;
    const props: Record<string, string | number> = { id: p.id, name_en: p.name.en, kind: (p.kind ?? []).join(","), rank: rankOf(p.kind) };
    if (p.wikidata) props.wikidata = p.wikidata;
    let any = false;
    for (const e of ERAS) {
      const n = nameAt(p, ERA_YEAR[e.id]);
      if (n) {
        props[`n_${e.id}`] = n;
        perEra[e.id]++;
        any = true;
      }
    }
    if (any) features.push({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: p.coords.map((c) => Math.round(c * 1e5) / 1e5) } });
  }
  return { fc: { type: "FeatureCollection", features } as FeatureCollection<Point>, perEra };
}

// ---- realms --------------------------------------------------------------------------------------

function buildRealms(territories: FeatureCollection<Geometry, LevantTerritory>, polities: { id: string; name: { en: string } }[]) {
  const names = Object.fromEntries(polities.map((p) => [p.id, p.name.en]));
  const features: Feature<Geometry>[] = [];
  const perEra: Record<string, string[]> = {};
  for (const e of ERAS) {
    const y = ERA_YEAR[e.id];
    if (y < e.start || y > e.end) throw new Error(`ERA_YEAR for ${e.id} (${y}) is outside the era ${e.start}..${e.end}`);
    const active = territories.features.filter((f) => f.properties.t0 <= y && y <= (f.properties.t1 ?? Infinity) && !UMBRELLA.has(f.properties.owner));
    const owners = [...new Set(active.map((f) => f.properties.owner))].sort();
    perEra[e.id] = owners;
    for (const f of active) {
      features.push({
        type: "Feature",
        properties: {
          era: e.id,
          owner: f.properties.owner,
          name: realmLabel(names[f.properties.owner] ?? f.properties.owner),
          tone: owners.indexOf(f.properties.owner) % 3, // only tells neighbours apart
          certainty: f.properties.certainty,
          confidence: f.properties.confidence,
        },
        geometry: { ...f.geometry, coordinates: roundCoords((f.geometry as { coordinates: unknown }).coordinates) } as Geometry,
      });
    }
  }
  return { fc: { type: "FeatureCollection", features } as FeatureCollection<Geometry>, perEra };
}

async function main() {
  const levant = await loadLevant();
  const inside = makeClipper();
  const places = buildPlaces(levant.places, inside);
  const realms = buildRealms(levant.territories, levant.polities);
  mkdirSync("public/data", { recursive: true });
  writeFileSync("public/data/places.geojson", JSON.stringify(places.fc));
  writeFileSync("public/data/realms.geojson", JSON.stringify(realms.fc));
  console.log(`places: ${places.fc.features.length} in the region; named per era: ${ERAS.map((e) => `${e.id} ${places.perEra[e.id]}`).join(", ")}`);
  console.log(`realms: ${realms.fc.features.length} features`);
  for (const e of ERAS) console.log(`  ${e.id} @${ERA_YEAR[e.id]}: ${realms.perEra[e.id].join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
