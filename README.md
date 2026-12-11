<div align="center">

# Antiquities Map

**Five thousand years of the southern Levant on one old-world map.**
Move through time from the Bronze Age to the end of the Ottoman era and watch the ruins, the kingdoms and even the names of the land change around you.

<img src="docs/screenshots/hero.jpg" alt="The Antiquities Map in 150 CE: Roman sites across the land, the Roman Province of Arabia to the east, and the era timeline at the bottom" width="100%">

</div>

## What it is

The Antiquities Map is an interactive map of the archaeological sites of Israel, the West Bank, Gaza, western Jordan, southern Lebanon and east Sinai, drawn as a parchment chart in ink and sepia.

Pick a year on the timeline and the map shows that moment: the sites standing then, the realms that held the land, and the names its towns went by. In 150 CE Jerusalem is the Roman colony *Aelia Capitolina* and Ashkelon is *Ascalon*. Slide back to 800 BCE and they are *Yerushalayim* and *Ashqelon*, Gaza is *Azza*, and the borders are those of Israel, Judah, the Philistine cities, Moab and Edom.

## Features

### A timeline instead of a legend

Fourteen eras, from Canaanite (3300 BCE) through Philistine, Phoenician, Israelite, Persian, Hellenistic, Hasmonean, Nabataean, Roman, Byzantine, Early Islamic, Crusader and Mamluk to Ottoman (1917 CE). Eras that overlapped show side by side, and every site wears the hand-drawn icon of the era that held it.

<img src="docs/screenshots/iron-age.jpg" alt="The map in 800 BCE: Iron Age, Philistine and Phoenician eras lit on the timeline, with the realms of the time outlined" width="100%">

### Places called by the names they bore

The site card's title is the name the place had in the year you are looking at, with today's name underneath. Caesarea is *Straton's Tower*, then *Caesarea Maritima*, then *Qaysariyya*. Each card adds the eras the site spans, its dates, a summary from Wikipedia, and links to Wikipedia, Pleiades, Wikidata and OpenStreetMap.

<img src="docs/screenshots/site-card.jpg" alt="The card for Caesarea Maritima, with its eras, dates and a summary, next to the site's outline on the map" width="100%">

### Search in any language of the past

Find a ruin or a town by its modern, Arabic or ancient name. Type "hieros" and Jerusalem comes up through *Hierosolyma*. Choosing a ruin flies the map to it, opens its card, and moves the timeline to an era in which it stood.

<img src="docs/screenshots/search.jpg" alt="Searching for 'hieros' finds Jerusalem and the Old City of Jerusalem through their Greek name Hierosolyma" width="100%">

### Realm borders through time

The kingdoms, provinces and peoples of each era are drawn in coloured ink. Dashed lines mark borders known roughly, and dotted ones realms whose area is known but not their edges.

### At home on a phone

<img src="docs/screenshots/mobile.jpg" alt="The map on a phone, with the card for Petra as a bottom sheet under the site" width="260" align="right">

On a phone the legend folds away, and a site's card slides up from the bottom without hiding the site itself. Turn the phone sideways and the timeline tightens to leave room for the map.

The whole map is a static site with no server and no accounts. It keeps a strict Content-Security-Policy and needs no API keys.

<br clear="right">

## How it is made

The map draws on open scholarship and open data, joined at build time into a few GeoJSON files:

- **[OpenStreetMap](https://www.openstreetmap.org)**: the sites and their outlines (`historic=archaeological_site`).
- **[Pleiades](https://pleiades.stoa.org)**: the periods in which each ancient place is attested.
- **[Wikidata](https://www.wikidata.org)** and **Wikipedia**: names, descriptions, pictures and links.
- **[Southern Levant Through Time](https://levantthroughtime.com)**: dated place names and the territories of each era.
- **[OpenFreeMap](https://openfreemap.org)**: the terrain and water under it all, restyled as parchment with no roads, modern borders or modern names.

The current build ships a hand-checked set of **171 sites**, each with the names it bore through time. The full pipeline (`npm run data`) pulls in every archaeological site OpenStreetMap knows in the region.

### Built with

[Next.js](https://nextjs.org) (static export) · [React](https://react.dev) · [MapLibre GL](https://maplibre.org) through [react-map-gl](https://visgl.github.io/react-map-gl/) · [Turf](https://turfjs.org) · TypeScript · Cinzel, EB Garamond and Frank Ruhl Libre type, with map label glyphs built from the same fonts.

## Run it yourself

You need [Node.js](https://nodejs.org) 20.9 or later.

```bash
git clone https://github.com/AmyRayDroui/historical-map.git
cd historical-map
npm install
npm run dev
```

Then open <http://localhost:3000>. The sample data is already in the repository, so nothing else needs downloading.

To build the static site into `out/`:

```bash
npm run build
```

For GitHub Pages under a sub-path, build with `NEXT_PUBLIC_BASE_PATH=/repo-name`.

Commands for the data pipeline, the code layout and how each part works are in **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**.

## What's next

- A Hebrew interface, with right-to-left layout.
- A two-handle range on the timeline, to show everything standing across a span of years.
- The full OpenStreetMap dataset, with simplified outlines to keep the map fast.

## Credits

Realm borders and place names: [Southern Levant Through Time](https://levantthroughtime.com) (CC BY 4.0). Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), tiles by [OpenFreeMap](https://openfreemap.org). Periods: [Pleiades](https://pleiades.stoa.org) (CC BY). Names, images and text: [Wikidata](https://www.wikidata.org) (CC0) and Wikipedia (CC BY-SA). Fonts: Cinzel, EB Garamond, Frank Ruhl Libre and Noto Sans (SIL Open Font License).

Borders and dates are approximate, as the sources themselves say: this is a map for exploring, not a survey record.
