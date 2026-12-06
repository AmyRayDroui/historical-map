# Antiquities Map: Project Plan

A Next.js app with a historic-styled map of the southern Levant (Israel, the West Bank, Gaza, western Jordan, southern Lebanon and east Sinai). An era slider sets which archaeological sites are shown. A site with a known outline is drawn as a polygon; any other site is drawn as its era's outline icon. Clicking a site opens an info card.

Concept art: `concept-art.html`

---

## 1. Data sources (all open)

| Source                                              | What it gives                                                                                         | Polygons?                               | Era info?                                                    | License                                      |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------ | -------------------------------------------- |
| **OpenStreetMap via Overpass API**                  | `historic=archaeological_site` features, often with `historic:civilization=*` and `historic:period=*` | **Yes**: many sites are mapped as areas | Partial (`historic:civilization`, `site_type`, `start_date`) | ODbL (attribution)                           |
| **Pleiades** (pleiades.stoa.org)                    | Gazetteer of ancient places with attested time periods (Hellenistic, Roman, Byzantine…)               | Some (as "extent")                      | **Yes**: good period data                                    | CC-BY                                        |
| **Wikidata SPARQL**                                 | Labels in He/En/Ar, descriptions, images, Wikipedia links                                             | No (points)                             | Some (`P2348` time period, `P571` inception)                 | CC0                                          |
| IAA Archaeological Survey of Israel (survey.gov.il) | The most complete list                                                                                | Map sheets                              | Yes                                                          | Not a clean open API. Use for reference only |

**Recommended approach:** use OSM as the main source for geometry. Join it to Pleiades for periods and to Wikidata for card text and images. Join on the `wikidata` tag, which OSM, Pleiades and Wikidata all carry.

Example Overpass query:

```
[out:json][timeout:60];
area["ISO3166-1"="IL"][admin_level=2]->.il;
nwr["historic"="archaeological_site"](area.il);
out geom tags;
```

## 2. Study-region clipping

- The region is a generous hand-drawn polygon (`data/region.geojson`), also used as the Overpass bounding box.
- Clip all sites with `@turf/boolean-point-in-polygon` at **build time**, not at runtime.
- The Golan Heights are included, with a `--no-golan` flag to leave them out.

## 3. Era taxonomy (slider stops)

| Era                        | Approx. dates | Icon idea (outline SVG)        |
| -------------------------- | ------------- | ------------------------------ |
| Canaanite / Bronze Age     | 3300–1200 BCE | Standing stones (massebot)     |
| Philistine                 | 1175–604 BCE  | Feathered-crown helmet         |
| Israelite / Iron Age       | 1200–586 BCE  | Horned altar |
| Persian                    | 539–332 BCE   | Faravahar winged disc                    |
| Hellenistic                | 332–167 BCE   | Ionic column                   |
| Nabataean                  | 312 BCE–106 CE | Petra Treasury (Khazneh) facade |
| Hasmonean                  | 167–37 BCE    | Menorah                      |
| Herodian / Roman           | 37 BCE–324 CE | Aqueduct arcade  |
| Byzantine                  | 324–638       | Greek cross        |
| Early Islamic (Caliphates) | 638–1099      | Dome of the Rock           |
| Crusader                   | 1099–1291     | Shield with Jerusalem cross                   |
| Mamluk                     | 1250–1517     | Muqarnas niche under a pointed arch              |
| Ottoman                    | 1517–1917     | Mosque with pencil minarets      |

Map the source tags into these eras with one lookup table (`historic:civilization` → era, Pleiades period → era). A site that belongs to several eras shows up at several slider positions.

## 4. Stack

- **Next.js (App Router)** with static export. The data is a prebuilt GeoJSON in `/public`, so no backend is needed.
- **MapLibre GL** with `react-map-gl`. It's free and has no Mapbox token.
- **Basemap:** a custom MapLibre style in parchment tones (sepia land, muted water, serif labels). You can start from the OpenFreeMap or Protomaps style JSON and recolor it. Add a paper-texture overlay in CSS.
- **Fonts:** `Cinzel` for headings and `EB Garamond` for body text (Google Fonts).
- **Icons:** hand-drawn outline SVGs in `/public/icons/*.svg`, loaded into MapLibre with `map.addImage` (SDF lets you tint them).
- **Slider:** a range input or `@radix-ui/react-slider` styled as an engraved bronze bar with era ticks.
- **Card:** a side panel or bottom sheet styled as parchment, with name, era, dates, description, image and links (Wikipedia, Pleiades, OSM).

## 5. Steps

1. **Scaffold.** Run `create-next-app` with TS and Tailwind, then add `maplibre-gl` and `react-map-gl`.
2. **Data script** (`scripts/build-data.ts`, run with `npm run data`):
   1. Fetch the Overpass sites for the IL area.
   2. Clip them to the study-region polygon.
   3. Enrich with Wikidata (labels, image, description) using a batched SPARQL query on the `wikidata` tag.
   4. Enrich with Pleiades periods (dump CSV joined by Wikidata/Pleiades ID).
   5. Normalize each site into `{id, name_en, name_he, eras[], start, end, geometry, image, links}`.
   6. Write `public/data/sites.geojson`, keeping polygons and points as separate layers.
3. **Map page.** Show a full-screen map centered on Israel (about `[35.0, 31.5]`, zoom 7) and bound it to the region.
4. **Layers.** Polygon sites use a `fill` and `line` layer with an era color and a dashed ink outline. Point sites use a `symbol` layer whose `icon-image` is the era icon. Polygons also get an icon at their centroid when zoomed out.
5. **Era slider.** The slider value sets an era, and `map.setFilter(['in', era, ['get','eras']])` shows only that era's sites. Optionally add a "range" mode that shows all eras between two handles.
6. **Legend.** List the era icons with their colors and highlight the active era.
7. **Site card.** Clicking a feature opens a panel with the site's data. Use Wikipedia's REST summary API for longer text if needed.
8. **Historic styling pass.** Add the parchment basemap, compass rose, cartouche title, vignette and serif type.
9. **i18n (optional).** Add Hebrew and RTL with `next-intl`.
10. **Deploy.** Static export to Vercel or GitHub Pages. Re-run the data script from time to time.

## 6. Risks and open questions

- **OSM era tags are patchy.** Many sites have no `historic:civilization`, so they need Pleiades, Wikidata or a manual override file (`data/overrides.json`).
- **Polygon coverage is uneven.** Large tels such as Megiddo, Hazor, Caesarea and Beit She'an are usually mapped as areas They should be visible as icons and show the polygons additionally on zoom. Small sites are point icons always.
- **Attribution:** show OSM, Pleiades and Wikidata credits in the footer, since the licenses require it.
- **Study region** (see §2) is a product decision, not only a technical one.
