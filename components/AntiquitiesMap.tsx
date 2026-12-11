"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MapGL, {
  Layer,
  Source,
  NavigationControl,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import type { ExpressionSpecification, FilterSpecification, SymbolLayerSpecification } from "maplibre-gl";
import { BASE } from "@/lib/base";
import type { Feature, FeatureCollection } from "geojson";
import { controllingEra } from "@/lib/eras";
import { buildStyle } from "@/lib/mapStyle";
import type { SiteProps } from "@/lib/types";
import { eraIconImages } from "./era-icons";

interface Props {
  year: number;
  selectedId: string | null;
  onSelect: (site: SiteProps | null) => void;
  /** Where to fly next; a new object each time, so the same place can be sought twice. */
  flyTarget?: { center: [number, number]; zoom: number } | null;
}

// The study region (data/region.geojson): Israel, the West Bank, Gaza, western Jordan, southern Lebanon and
// east Sinai, with a margin. Panning is bounded to it.
const FIT_BOUNDS: [[number, number], [number, number]] = [
  [33.9, 28.2],
  [36.5, 33.6],
];
const MAX_BOUNDS: [number, number, number, number] = [32.6, 27.0, 37.8, 34.6]; // west, south, east, north

const INK = "#2b2118";
const PAPER = "#ecdfbd";
const NAME_STACKS = {
  major: ["EB Garamond SemiBold", "Frank Ruhl Libre Regular", "Noto Sans Medium"],
  minor: ["EB Garamond Regular", "Frank Ruhl Libre Regular", "Noto Sans Regular"],
};

// Realm ink by `tone`, so neighbouring realms are told apart whatever the era colour is.
const REALM_TONE: ExpressionSpecification = ["match", ["get", "tone"], 0, "#7a2e22", 1, "#2f5d7a", "#5f6a2e"];

/** Dated names of a place: [from, to, text, primary]. The one in use wins; primary names first, then the newest. */
type NameSpan = [number, number, string, number];
function nameAt(names: NameSpan[], year: number): string | null {
  const live = names.filter(([s, e]) => s <= year && year <= e).sort((a, b) => b[3] - a[3] || b[0] - a[0]);
  return live[0]?.[2] ?? null;
}

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

/**
 * How far from the screen's centre to put a site so it lands in the middle of the map left visible between the
 * panels (title, search, legend, timeline and the site card), not under one of them. [0, 0] when too little shows.
 */
function visibleCentreOffset(): [number, number] {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const box = (selector: string) => {
    const el = document.querySelector(selector);
    const b = el?.getBoundingClientRect();
    return b && b.width && b.height ? b : null;
  };
  let [top, bottom, left, right] = [0, H, 0, W];
  for (const s of [".cartouche", ".search"]) top = Math.max(top, box(s)?.bottom ?? 0);
  const legend = box(".legend");
  // An open legend is a column on the left; a folded one is a bar under the title.
  if (legend) {
    if (legend.height > 120) left = Math.max(left, legend.right);
    else top = Math.max(top, legend.bottom);
  }
  bottom = Math.min(bottom, box(".slider")?.top ?? H);
  const card = box(".card");
  // A wide card is a bottom sheet; a narrow one is a panel on the right.
  if (card) {
    if (card.width > W * 0.6) bottom = Math.min(bottom, card.top);
    else right = Math.min(right, card.left);
  }
  if (right - left < 60 || bottom - top < 60) return [0, 0];
  return [(left + right) / 2 - W / 2, (top + bottom) / 2 - H / 2];
}

export default function AntiquitiesMap({ year, selectedId, onSelect, flyTarget }: Props) {
  const mapRef = useRef<MapRef>(null);
  const [iconsReady, setIconsReady] = useState(false);
  const [cursor, setCursor] = useState("");

  const origin =
    typeof window === "undefined" ? "" : `${window.location.origin}${BASE}`;
  const style = useMemo(() => buildStyle(origin), [origin]);

  // The data files are read once. Everything that depends on the year is worked out here, so eras can
  // overlap: a site shows if any of its eras is in force, wearing the icon of the era that holds it.
  const [sites, setSites] = useState<FeatureCollection>(EMPTY);
  const [areas, setAreas] = useState<FeatureCollection>(EMPTY);
  const [places, setPlaces] = useState<FeatureCollection>(EMPTY);
  useEffect(() => {
    const get = (name: string, set: (fc: FeatureCollection) => void) =>
      fetch(`${origin}/data/${name}.geojson`)
        .then((r) => (r.ok ? r.json() : EMPTY))
        .then(set)
        .catch(() => {});
    get("sites-points", setSites);
    get("site-areas", setAreas);
    get("places", setPlaces);
  }, [origin]);

  const withEra = useCallback(
    (fc: FeatureCollection): FeatureCollection => ({
      type: "FeatureCollection",
      features: fc.features.flatMap((f): Feature[] => {
        const era = controllingEra(String(f.properties?.eras_key ?? ""), year);
        return era ? [{ ...f, properties: { ...f.properties, icon: `icon-${era.id}`, ecolor: era.color } }] : [];
      }),
    }),
    [year],
  );
  const shownSites = useMemo(() => withEra(sites), [withEra, sites]);
  const shownAreas = useMemo(() => withEra(areas), [withEra, areas]);
  const shownPlaces = useMemo<FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: places.features.flatMap((f): Feature[] => {
        const label = nameAt((f.properties?.names ?? []) as NameSpan[], year);
        return label ? [{ ...f, properties: { ...f.properties, label } }] : [];
      }),
    }),
    [places, year],
  );

  const inYear = useMemo<FilterSpecification>(() => ["all", ["<=", ["get", "t0"], year], [">=", ["get", "t1"], year]] as FilterSpecification, [year]);
  // Towns and ports outrank holy sites and ruins (`rank`) when labels collide.
  const majorNameFilter = useMemo<FilterSpecification>(() => ["<=", ["get", "rank"], 2] as FilterSpecification, []);
  const minorNameFilter = useMemo<FilterSpecification>(() => [">", ["get", "rank"], 2] as FilterSpecification, []);
  const schematicRealm = useMemo<FilterSpecification>(() => ["all", inYear, ["==", ["get", "certainty"], "schematic"]] as FilterSpecification, [inYear]);
  const firmerRealm = useMemo<FilterSpecification>(() => ["all", inYear, ["!=", ["get", "certainty"], "schematic"]] as FilterSpecification, [inYear]);
  const ringFilter = useMemo<FilterSpecification>(() => ["==", ["get", "id"], selectedId ?? ""] as FilterSpecification, [selectedId]);

  const symbolLayout = useMemo<SymbolLayerSpecification["layout"]>(
    () => ({
      "icon-image": ["get", "icon"],
      "icon-allow-overlap": false,
      "icon-padding": 1,
      "symbol-sort-key": ["get", "rank"],
    }),
    [],
  );

  useEffect(() => {
    if (!flyTarget) return;
    const map = mapRef.current;
    if (!map) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo({
      center: flyTarget.center,
      zoom: Math.max(map.getZoom(), flyTarget.zoom),
      offset: visibleCentreOffset(),
      duration: reduce ? 0 : 1600,
      essential: true,
    });
  }, [flyTarget]);

  const onLoad = useCallback(async () => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    try {
      for (const { name, image } of await eraIconImages()) {
        if (!map.hasImage(name)) map.addImage(name, image, { pixelRatio: 2 });
      }
      setIconsReady(true);
    } catch (e) {
      console.error("Era icons failed to load", e);
    }
  }, []);

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return onSelect(null);
      onSelect(f.properties as unknown as SiteProps);
      // After the card has rendered, so the site is centred in the map it leaves visible. Zoomed out, the pan
      // limits can stop a site near their edge from moving clear of the card, so step in a little.
      const center = e.lngLat;
      requestAnimationFrame(() => {
        const map = mapRef.current;
        if (map) map.easeTo({ center, zoom: Math.max(map.getZoom(), 7), offset: visibleCentreOffset(), duration: 450 });
      });
    },
    [onSelect],
  );

  return (
    <MapGL
      ref={mapRef}
      mapStyle={style}
      initialViewState={{
        bounds: FIT_BOUNDS,
        fitBoundsOptions: {
          padding: { top: 110, bottom: 190, left: 24, right: 24 },
        },
      }}
      maxBounds={MAX_BOUNDS}
      minZoom={5.5}
      maxZoom={16}
      attributionControl={false}
      dragRotate={false}
      touchPitch={false}
      cursor={cursor}
      interactiveLayerIds={iconsReady ? ["sites-symbol", "sites-symbol-area", "areas-fill"] : []}
      onLoad={onLoad}
      onClick={onClick}
      onMouseEnter={() => setCursor("pointer")}
      onMouseLeave={() => setCursor("")}
      style={{ position: "absolute", inset: 0 }}
    >
      <NavigationControl position="top-right" showCompass={false} />

      {/* Approximate realm borders of the era (public/data/realms.geojson). Added first so they sit
          under site outlines and, as a label layer, lose placement conflicts to site icons. */}
      <Source id="realms" type="geojson" data={`${origin}/data/realms.geojson`}>
        <Layer id="realms-fill" type="fill" filter={inYear} paint={{ "fill-color": REALM_TONE, "fill-opacity": 0.14 }} />
        {/* Same convention as the source: dashed = approximate, dotted = schematic (area known, edges not). */}
        <Layer
          id="realms-line"
          type="line"
          filter={firmerRealm}
          layout={{ "line-join": "round" }}
          paint={{ "line-color": REALM_TONE, "line-width": 2.2, "line-opacity": 0.8, "line-dasharray": [7, 3, 1.5, 3] }}
        />
        <Layer
          id="realms-line-schematic"
          type="line"
          filter={schematicRealm}
          layout={{ "line-join": "round", "line-cap": "round" }}
          paint={{ "line-color": REALM_TONE, "line-width": 2.2, "line-opacity": 0.7, "line-dasharray": [0.1, 2.6] }}
        />
        <Layer
          id="realms-label"
          type="symbol"
          filter={inYear}
          layout={{
            "text-field": ["upcase", ["get", "name"]],
            "text-font": ["Cinzel Medium", "Frank Ruhl Libre Regular", "Noto Sans Medium"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 5.5, 10, 9, 15],
            "text-letter-spacing": 0.18,
            "text-max-width": 9,
          }}
          paint={{ "text-color": REALM_TONE, "text-halo-color": "#ecdfbd", "text-halo-width": 1.5, "text-opacity": 0.9 }}
        />
      </Source>

      {/* The name each place bore in this era (public/data/places.geojson). Unattested periods get no label. */}
      <Source id="places" type="geojson" data={shownPlaces}>
        <Layer
          id="place-names-major"
          type="symbol"
          filter={majorNameFilter}
          layout={{
            "text-field": ["get", "label"],
            "text-font": NAME_STACKS.major,
            "text-size": ["interpolate", ["linear"], ["zoom"], 5.5, 12, 9, 17],
            "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
            "text-radial-offset": 2.2,
            "text-max-width": 7,
            "symbol-sort-key": ["get", "rank"],
          }}
          paint={{ "text-color": INK, "text-halo-color": PAPER, "text-halo-width": 1.6 }}
        />
        <Layer
          id="place-names-minor"
          type="symbol"
          filter={minorNameFilter}
          minzoom={6.5}
          layout={{
            "text-field": ["get", "label"],
            "text-font": NAME_STACKS.minor,
            "text-size": ["interpolate", ["linear"], ["zoom"], 6.5, 11, 9, 14],
            "text-variable-anchor": ["center", "top", "bottom", "left", "right"],
            "text-radial-offset": 2.2,
            "text-max-width": 7,
            "symbol-sort-key": ["get", "rank"],
          }}
          paint={{ "text-color": "#5a4733", "text-halo-color": PAPER, "text-halo-width": 1.4 }}
        />
      </Source>

      <Source id="areas" type="geojson" data={shownAreas}>
        <Layer
          id="areas-fill"
          type="fill"
          minzoom={9.5}
          paint={{ "fill-color": ["get", "ecolor"], "fill-opacity": 0.3 }}
        />
        <Layer
          id="areas-line"
          type="line"
          minzoom={9.5}
          paint={{
            "line-color": "#3a2c1d",
            "line-width": 1.5,
            "line-dasharray": [3, 2],
          }}
        />
      </Source>

      {iconsReady && (
        <Source id="sites" type="geojson" data={shownSites}>
          <Layer
            id="sites-ring"
            type="circle"
            filter={ringFilter}
            paint={{
              "circle-radius": 27,
              "circle-color": ["get", "ecolor"],
              "circle-opacity": 0.18,
              "circle-stroke-color": "#3a2c1d",
              "circle-stroke-width": 2,
            }}
          />
          {/* MapLibre only allows `zoom` as the input of a top-level interpolate/step, so
              point-only sites and polygon sites are separate layers instead of one `case`. */}
          <Layer
            id="sites-symbol"
            type="symbol"
            filter={["!=", ["get", "has_polygon"], true] as FilterSpecification}
            layout={symbolLayout}
          />
          {/* Large sites fade their icon as their outline appears on zoom. */}
          <Layer
            id="sites-symbol-area"
            type="symbol"
            filter={["==", ["get", "has_polygon"], true] as FilterSpecification}
            layout={symbolLayout}
            paint={{ "icon-opacity": ["interpolate", ["linear"], ["zoom"], 11.5, 1, 13, 0.3] }}
          />
        </Source>
      )}
    </MapGL>
  );
}
