"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { BASE } from "@/lib/base";
import { ERAS } from "@/lib/eras";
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

const START_ERA = ERAS.findIndex((e) => e.id === "roman");

export default function Page() {
  const [eraIndex, setEraIndex] = useState(START_ERA);
  const [site, setSite] = useState<SiteProps | null>(null);
  const [meta, setMeta] = useState<DataMeta | null>(null);
  const era = ERAS[eraIndex];

  useEffect(() => {
    fetch(`${BASE}/data/meta.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setMeta)
      .catch(() => {});
  }, []);

  const changeEra = useCallback(
    (i: number) => {
      setEraIndex(i);
      // Keep the open card only if that site also belongs to the new era.
      setSite((s) => (s && s.eras_key.includes(`|${ERAS[i].id}|`) ? s : null));
    },
    [],
  );

  return (
    <main className="stage" style={{ "--era": era.color } as React.CSSProperties}>
      <AntiquitiesMap era={era} selectedId={site?.id ?? null} onSelect={setSite} />

      <div className="paper" aria-hidden="true" />
      <Cartouche color={era.color} />
      <CompassRose />
      <Legend index={eraIndex} counts={meta?.perEra} onChange={changeEra} />
      {site && <SiteCard key={site.id} site={site} onClose={() => setSite(null)} />}

      <div className="bottom">
        <EraSlider index={eraIndex} onChange={changeEra} />
        <Footer meta={meta} />
      </div>
    </main>
  );
}
