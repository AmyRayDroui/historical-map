"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { BASE } from "@/lib/base";
import { activeEras, controllingEra, ERA_BY_ID } from "@/lib/eras";
import type { DataMeta, SiteProps } from "@/lib/types";
import { Cartouche, CompassRose, Footer } from "@/components/Chrome";
import EraSlider from "@/components/EraSlider";
import Legend from "@/components/Legend";
import SiteCard from "@/components/SiteCard";

// MapLibre needs the browser, so the map is client-only.
const AntiquitiesMap = dynamic(() => import("@/components/AntiquitiesMap"), {
  ssr: false,
  loading: () => <p className="map-loading">Loading the map</p>,
});

const START_YEAR = ERA_BY_ID.roman.anchor;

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

  return (
    <main className="stage" style={{ "--era": lead.color } as React.CSSProperties}>
      <AntiquitiesMap year={year} selectedId={site?.id ?? null} onSelect={setSite} />

      <div className="paper" aria-hidden="true" />
      <Cartouche color={lead.color} />
      <CompassRose />
      <Legend year={year} counts={meta?.perEra} onChange={changeYear} />
      {site && <SiteCard key={site.id} site={site} year={year} onClose={() => setSite(null)} />}

      <div className="bottom">
        <EraSlider year={year} onChange={changeYear} />
        <Footer meta={meta} />
      </div>
    </main>
  );
}
