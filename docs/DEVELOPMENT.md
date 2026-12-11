# Development notes

How the Antiquities Map is built, for anyone working on the code. For what the project is, see the [README](../README.md). The original design brief is [`PLAN.md`](../PLAN.md).

## Commands

```bash
npm install
npm run dev           # http://localhost:3000
npm run data:sample   # offline seed of 171 sites (already committed in public/data)
npm run data          # real pipeline: Overpass + Wikidata + Pleiades → public/data
npm run levant        # realm borders and era place names from Southern Levant Through Time
npm run glyphs        # map label font stacks in public/fonts
npm run icons         # favicon.ico and apple-icon.png from app/icon.svg
npm run build         # static export to out/
npm run typecheck
npm run lint
```

## What is where

| Path | Purpose |
| --- | --- |
| `app/page.tsx` | The map page: year state, search picks, site card |
| `app/about/page.tsx` | About & sources page |
| `app/layout.tsx` | Fonts, metadata and the Content-Security-Policy |
| `components/AntiquitiesMap.tsx` | MapLibre map: realms, era place names, site icons and outlines, fly-to |
| `components/EraSlider.tsx` | The era timeline |
| `components/SiteSearch.tsx` | Search over modern, Arabic and ancient names of sites and places |
| `components/SiteCard.tsx` | Site card, with the name in use in the chosen year |
| `components/Legend.tsx`, `components/Chrome.tsx` | Era legend, title cartouche, compass, About link |
| `lib/eras.ts` | The 14-era taxonomy, colours, tag lookup table, date-range → era mapping, timeline axis |
| `lib/mapStyle.ts` | Parchment MapLibre style over OpenFreeMap tiles, serif labels |
| `scripts/build-data.ts` | Data pipeline (PLAN §5 step 2) |
| `scripts/lib/*` | Overpass, Wikidata, Pleiades, study-region clip, Levant Through Time loader, output writer |
| `scripts/make-sample-data.ts` | Offline seed of 171 sites, each with the names it bore through time |
| `scripts/build-levant.ts` | Writes `public/data/places.geojson` (era-specific place names) and `public/data/realms.geojson` (territories per era) |
| `scripts/make-glyphs.ts` | Builds the serif label glyph stacks in `public/fonts` (see below) |
| `scripts/make-icons.ts` | Renders `app/icon.svg` into `favicon.ico` and `apple-icon.png` |
| `data/region.geojson` | Study-region clip polygon (Israel, West Bank, Gaza, western Jordan, southern Lebanon, east Sinai). Hand-drawn and generous |
| `data/overrides.json` | Manual per-site fixes (see [`data/README.md`](../data/README.md)) |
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

## Search

`components/SiteSearch.tsx` builds its index on first focus from `sites-points.geojson` and `places.geojson`. It matches every name a place bore, ignoring case, accents and macrons, so "hieros" finds Jerusalem through *Hierosolyma*. Choosing a ruin flies to it, opens its card and, if it does not stand in the year shown, moves the timeline to the nearest year it does. Choosing a town only moves the map. `/` focuses the box.

## Data model

`public/data/sites-points.geojson` has one point per site (a centroid for polygon sites). `site-areas.geojson` holds polygons for the sites that have one. Both carry the same properties. A seed site's `names` is JSON of `[from, to, name]` spans: the site card's title is the name in use in the slider year, with today's Tel or place name (`name_en`) under it. An empty list means the ancient name is unknown. Eras are stored as a string like `|roman|byzantine|` (`eras_key`) because GeoJSON sources flatten array properties, and the map filter is `["in", "|roman|", ["get", "eras_key"]]`.

Era sources, merged per site: OSM `historic:civilization` / `historic:period` / `start_date`, the Pleiades attested date range (joined through Wikidata P1584), the Wikidata inception year as a last resort, then `data/overrides.json`. Sites with no era are listed in `.cache/undated.txt`.

## Realm borders

`public/data/realms.geojson` comes from the territories of [Southern Levant Through Time](https://levantthroughtime.com) (CC BY 4.0). Each territory carries the years it held (`t0`, `t1`), and the map shows those in force at the slider year. Umbrella empires are skipped in favour of their provinces. Dotted outlines mark schematic territories, dashed ones approximate territories. Realms may overlap.

## Place names

`public/data/places.geojson` carries each place's dated names (`names`), and the map picks the one in use at the slider year: primary names first, then the most recently adopted. Only attested names are drawn, so a place with no name in an era stays unlabelled. Undated names count as current from the earliest dated modern name, else 1800. Re-run `npm run levant` to rebuild both files. The basemap itself shows terrain and water only, with no roads, modern borders or modern place names.

## Map label fonts

The basemap labels only seas and lakes (EB Garamond Italic), and realm names use Cinzel. MapLibre fetches a whole `text-font` array as one path, so `npm run glyphs` writes each stack to `public/fonts/<A,B,C>/<range>.pbf`, merged per character: serif Latin, then Frank Ruhl Libre for Hebrew, then the vendored Noto Sans for everything else (Arabic labels stay sans). The output is committed. Re-run the script only after changing `FONTS` or `STACKS` in `scripts/make-glyphs.ts`, and keep the stacks in `lib/mapStyle.ts` in sync with `STACKS`. The fonts are OFL, and their licences are copied next to them.

## Layout

There are three layouts, all in `app/globals.css`:

- **Desktop and tablet** (768px wide and up): title, legend and search across the top, the site card on the right, the timeline at the bottom.
- **Upright phones** (below 768px): the legend folds into an "Eras" button, and the site card is a bottom sheet over the timeline.
- **Phones held sideways** (500px tall or less): one row of panels at the top, a compact timeline, and the site card as a side panel.

When a site is chosen, `visibleCentreOffset()` in `components/AntiquitiesMap.tsx` centres it in the part of the map the panels and card leave visible.

## Security

The site is a static export with no server, database or accounts. `app/layout.tsx` sets a Content-Security-Policy `<meta>` tag that allows only the site itself, `tiles.openfreemap.org`, `en.wikipedia.org` (site card summaries) and Wikimedia images. Add any new tile or image host there, or the browser will block it. Next's inline bootstrap scripts need `'unsafe-inline'`; `'unsafe-eval'` and the hot-reload socket are allowed in development only.

## Deploying

`npm run build` writes `out/`. For GitHub Pages under a sub-path, build with `NEXT_PUBLIC_BASE_PATH=/repo-name`.

## Not done yet

- Hebrew/RTL i18n (PLAN step 9) and the optional two-handle range mode.
- Polygon simplification for the full dataset (check the size of `site-areas.geojson` after `npm run data`).
