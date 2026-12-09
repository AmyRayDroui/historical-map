# Antiquities Map

A historic-styled map of Israel's archaeological sites. An era slider picks the period; each site is drawn as its era's outline icon, and sites with a known outline also show the polygon when you zoom in. Click a site for its card. Implements `PLAN.md`.

```bash
npm install
npm run data:sample   # offline seed (already committed in public/data)
npm run dev           # http://localhost:3000
npm run data          # real pipeline: Overpass + Wikidata + Pleiades → public/data
npm run build         # static export to out/
```

## What is where

| Path | Purpose |
| --- | --- |
| `lib/eras.ts` | The 14-era taxonomy, colours, tag lookup table, date-range → era mapping |
| `scripts/build-data.ts` | Data pipeline (PLAN §5 step 2) |
| `scripts/lib/*` | Overpass, Wikidata, Pleiades, study-region clip, Levant Through Time loader, output writer |
| `scripts/make-sample-data.ts` | Offline seed of 171 sites, each with the names it bore through time |
| `data/region.geojson` | Study-region clip polygon (Israel, West Bank, Gaza, western Jordan, southern Lebanon, east Sinai). Hand-drawn and generous |
| `data/overrides.json` | Manual per-site fixes (see `data/README.md`) |
| `lib/mapStyle.ts` | Parchment MapLibre style over OpenFreeMap tiles, serif labels |
| `scripts/build-levant.ts` | `npm run levant`: reads Southern Levant Through Time and writes `public/data/places.geojson` (era-specific place names) and `public/data/realms.geojson` (territories per era) |
| `scripts/make-glyphs.ts` | `npm run glyphs`: builds the serif label glyph stacks in `public/fonts` (see below) |
| `components/` | Map, era slider, legend, site card, cartouche/compass/credits |
| `public/icons/*.svg` | The 14 era icons. Drawn on a roundel in `components/era-icons.ts` |

## Config flags (PLAN §2)

The study region is the Levant south of Sidon and west of 36.6°E, plus the Sinai east of 33.4°E. The Golan Heights are included. Leave them out with:

```bash
npm run data -- --no-golan        # or INCLUDE_GOLAN=0
npm run levant -- --refresh       # re-download the Levant Through Time data (cached in .cache/levant/)
```

## The year timeline

The timeline picks a year, not an era. Every era in force shows at once (Hasmonean beside Nabataean, Philistine beside Phoenician and Iron Age), and a site appears when any of its eras is in force. A site wears the icon of the era that holds it: a local people or kingdom (`local` in `lib/eras.ts`) while it lasts, otherwise the era begun most recently.

Each era is a bar in the era's colour, spanning its real `start` to `end`. Eras that overlap in time sit on separate levels (`laneEras` in `lib/eras.ts`), and the ones in force at the chosen year are filled in while the rest stay pale. Click or drag anywhere on the timeline to set the year. The time axis is piecewise linear (`AXIS_KNOTS` in `lib/eras.ts`), with the long Bronze Age squeezed so the shorter later periods stay readable. An era's `anchor` is where the legend jumps to when you click it.

## Data model

`public/data/sites-points.geojson` has one point per site (a centroid for polygon sites). `site-areas.geojson` holds polygons for the sites that have one. Both carry the same properties. A seed site's `names` is JSON of `[from, to, name]` spans: the site card's title is the name in use in the slider year, with today's Tel or place name (`name_en`) under it. An empty list means the ancient name is unknown. Eras are stored as a string like `|roman|byzantine|` (`eras_key`) because GeoJSON sources flatten array properties, and the map filter is `["in", "|roman|", ["get", "eras_key"]]`.

Era sources, merged per site: OSM `historic:civilization` / `historic:period` / `start_date`, the Pleiades attested date range (joined through Wikidata P1584), the Wikidata inception year as a last resort, then `data/overrides.json`. Sites with no era are listed in `.cache/undated.txt`.

## Realm borders

`public/data/realms.geojson` comes from the territories of [Southern Levant Through Time](https://levantthroughtime.com) (CC BY 4.0). Each territory carries the years it held (`t0`, `t1`), and the map shows those in force at the slider year. Umbrella empires are skipped in favour of their provinces. Dotted outlines mark schematic territories, dashed ones approximate territories. Realms may overlap.

## Place names

`public/data/places.geojson` carries each place's dated names (`names`), and the map picks the one in use at the slider year: primary names first, then the most recently adopted. Only attested names are drawn, so a place with no name in an era stays unlabelled. Undated names count as current from the earliest dated modern name, else 1800. Re-run `npm run levant` to rebuild both files. The basemap itself shows terrain and water only, with no roads, modern borders or modern place names.

## Map label fonts

The basemap labels only seas and lakes (EB Garamond Italic), and realm names use Cinzel. MapLibre fetches a whole `text-font` array as one path, so `npm run glyphs` writes each stack to `public/fonts/<A,B,C>/<range>.pbf`, merged per character: serif Latin, then Frank Ruhl Libre for Hebrew, then the vendored Noto Sans for everything else (Arabic labels stay sans). The output is committed. Re-run the script only after changing `FONTS` or `STACKS` in `scripts/make-glyphs.ts`, and keep the stacks in `lib/mapStyle.ts` in sync with `STACKS`. The fonts are OFL, and their licences are copied next to them.

## Deploying

`npm run build` writes `out/`. For GitHub Pages under a sub-path, build with `NEXT_PUBLIC_BASE_PATH=/repo-name`.

## Not done yet

- Hebrew/RTL i18n (PLAN step 9) and the optional two-handle range mode.
- Polygon simplification for the full dataset (check the size of `site-areas.geojson` after `npm run data`).
