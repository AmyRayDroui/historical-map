"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { BASE } from "@/lib/base";
import { activeEras, controllingEra, ERA_BY_ID, type EraId } from "@/lib/eras";
import type { DataMeta, SiteProps } from "@/lib/types";
import { Cartouche, CompassRose, Footer } from "@/components/Chrome";
import EraSlider from "@/components/EraSlider";
import Legend from "@/components/Legend";
import SiteCard from "@/components/SiteCard";
import SiteSearch, { type SearchPick } from "@/components/SiteSearch";

// MapLibre needs the browser, so the map is client-only.
const AntiquitiesMap = dynamic(() => import("@/components/AntiquitiesMap"), {
  ssr: false,
  loading: () => <p className="map-loading">Loading the map</p>,
});

const START_YEAR = ERA_BY_ID.roman.anchor;

/** The year nearest `year` in which a site shows on the map: `year` itself if it already does. */
function nearestShownYear(erasKey: string, year: number): number {
  if (controllingEra(erasKey, year)) return year;
  let best = year;
  let gap = Infinity;
  for (const id of erasKey.split("|").filter(Boolean)) {
    const era = ERA_BY_ID[id as EraId];
    if (!era) continue;
    const y = Math.min(era.end, Math.max(era.start, year));
    if (Math.abs(y - year) < gap) [best, gap] = [y, Math.abs(y - year)];
  }
  return best;
}

export default function Page() {
  const [year, setYear] = useState(START_YEAR);
  const [site, setSite] = useState<SiteProps | null>(null);
  const [meta, setMeta] = useState<DataMeta | null>(null);
  const active = activeEras(year);
  const lead = active.reduce((a, b) => (b.start > a.start ? b : a), active[0] ?? ERA_BY_ID.roman);

  useEffect(() => {
    fetch(`${BASE}/data/meta.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setMeta)
      .catch(() => {});
  }, []);

  const changeYear = useCallback((y: number) => {
    setYear(y);
    // Keep the open card only while its site still shows.
    setSite((s) => (s && controllingEra(s.eras_key, y) ? s : null));
  }, []);

  const [flyTarget, setFlyTarget] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const pick = useCallback((p: SearchPick) => {
    if (p.kind === "site") {
      // Move the timeline to when the ruin stands, if it is not on the map in the year shown.
      setYear((y) => nearestShownYear(p.site.eras_key, y));
      setSite(p.site);
      setFlyTarget({ center: p.center, zoom: 12 });
    } else {
      setFlyTarget({ center: p.center, zoom: 11 });
    }
  }, []);

  return (
    <main className="stage" style={{ "--era": lead.color } as React.CSSProperties}>
      <AntiquitiesMap year={year} selectedId={site?.id ?? null} onSelect={setSite} flyTarget={flyTarget} />

      <div className="paper" aria-hidden="true" />
      <Cartouche color={lead.color} />
      <CompassRose />
      <SiteSearch onPick={pick} />
      <Legend year={year} counts={meta?.perEra} onChange={changeYear} />
      {site && <SiteCard key={site.id} site={site} year={year} onClose={() => setSite(null)} />}

      <div className="bottom">
        <EraSlider year={year} onChange={changeYear} />
        <Footer />
      </div>
    </main>
  );
}
