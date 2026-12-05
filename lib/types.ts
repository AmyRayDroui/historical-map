/** Properties of a feature in public/data/sites-points.geojson and site-areas.geojson. */
export interface SiteProps {
  id: string;
  name_en: string;
  name_he?: string;
  name_ar?: string;
  /** `|roman|byzantine|` */
  eras_key: string;
  primary: string;
  has_polygon: boolean;
  rank: number;
  description?: string;
  image?: string;
  wikipedia?: string;
  pleiades?: string;
  wikidata?: string;
  osm?: string;
  start?: number;
  end?: number;
}

export interface DataMeta {
  generated: string;
  sites: number;
  polygons: number;
  sample: boolean;
  perEra: Record<string, number>;
}
