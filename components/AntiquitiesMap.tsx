"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useMemo, useRef, useState } from "react";
import MapGL, {
  Layer,
  Source,
  NavigationControl,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import type { ExpressionSpecification, FilterSpecification, SymbolLayerSpecification } from "maplibre-gl";
import { BASE } from "@/lib/base";
import type { Era } from "@/lib/eras";
import { buildStyle } from "@/lib/mapStyle";
import type { SiteProps } from "@/lib/types";
import { eraIconImages } from "./era-icons";

interface Props {
  era: Era;
  selectedId: string | null;
  onSelect: (site: SiteProps | null) => void;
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

export default function AntiquitiesMap({ era, selectedId, onSelect }: Props) {
  const mapRef = useRef<MapRef>(null);
  const [iconsReady, setIconsReady] = useState(false);
  const [cursor, setCursor] = useState("");

  const origin =
    typeof window === "undefined" ? "" : `${window.location.origin}${BASE}`;
  const style = useMemo(() => buildStyle(origin), [origin]);

  // `eras_key` is a string like "|roman|byzantine|", so `in` does a substring match.
  const eraFilter = useMemo<FilterSpecification>(
    () =>
      [
        "in",
        `|${era.id}|`,
        ["get", "eras_key"],
      ] as ExpressionSpecification as FilterSpecification,
    [era.id],
  );
  const realmFilter = useMemo<FilterSpecification>(() => ["==", ["get", "era"], era.id] as FilterSpecification, [era.id]);
  // Place names exist per era (`n_<era>`); towns and ports outrank holy sites and ruins (`rank`).
  const nameField = `n_${era.id}`;
  const majorNameFilter = useMemo<FilterSpecification>(() => ["all", ["has", nameField], ["<=", ["get", "rank"], 2]] as FilterSpecification, [nameField]);
  const minorNameFilter = useMemo<FilterSpecification>(() => ["all", ["has", nameField], [">", ["get", "rank"], 2]] as FilterSpecification, [nameField]);
  const schematicRealm = useMemo<FilterSpecification>(() => ["all", ["==", ["get", "era"], era.id], ["==", ["get", "certainty"], "schematic"]] as FilterSpecification, [era.id]);
  const firmerRealm = useMemo<FilterSpecification>(() => ["all", ["==", ["get", "era"], era.id], ["!=", ["get", "certainty"], "schematic"]] as FilterSpecification, [era.id]);
  const ringFilter = useMemo<FilterSpecification>(
    () =>
      [
        "all",
        eraFilter,
        ["==", ["get", "id"], selectedId ?? ""],
      ] as FilterSpecification,
    [eraFilter, selectedId],
  );

  const symbolLayout = useMemo<SymbolLayerSpecification["layout"]>(
    () => ({
      "icon-image": `icon-${era.id}`,
      "icon-allow-overlap": false,
      "icon-padding": 1,
      "symbol-sort-key": ["get", "rank"],
    }),
    [era.id],
  );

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
      mapRef.current?.easeTo({ center: e.lngLat, duration: 450 });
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
        <Layer id="realms-fill" type="fill" filter={realmFilter} paint={{ "fill-color": REALM_TONE, "fill-opacity": 0.14 }} />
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
          filter={realmFilter}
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
      <Source id="places" type="geojson" data={`${origin}/data/places.geojson`}>
        <Layer
          id="place-names-major"
          type="symbol"
          filter={majorNameFilter}
          layout={{
            "text-field": ["get", nameField],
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
            "text-field": ["get", nameField],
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

      <Source
        id="areas"
        type="geojson"
        data={`${origin}/data/site-areas.geojson`}
      >
        <Layer
          id="areas-fill"
          type="fill"
          minzoom={9.5}
          filter={eraFilter}
          paint={{ "fill-color": era.color, "fill-opacity": 0.3 }}
        />
        <Layer
          id="areas-line"
          type="line"
          minzoom={9.5}
          filter={eraFilter}
          paint={{
            "line-color": "#3a2c1d",
            "line-width": 1.5,
            "line-dasharray": [3, 2],
          }}
        />
      </Source>

      {iconsReady && (
        <Source
          id="sites"
          type="geojson"
          data={`${origin}/data/sites-points.geojson`}
        >
          <Layer
            id="sites-ring"
            type="circle"
            filter={ringFilter}
            paint={{
              "circle-radius": 27,
              "circle-color": era.color,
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
            filter={["all", eraFilter, ["!=", ["get", "has_polygon"], true]] as FilterSpecification}
            layout={symbolLayout}
          />
          {/* Large sites fade their icon as their outline appears on zoom. */}
          <Layer
            id="sites-symbol-area"
            type="symbol"
            filter={["all", eraFilter, ["==", ["get", "has_polygon"], true]] as FilterSpecification}
            layout={symbolLayout}
            paint={{ "icon-opacity": ["interpolate", ["linear"], ["zoom"], 11.5, 1, 13, 0.3] }}
          />
        </Source>
      )}
    </MapGL>
  );
}
