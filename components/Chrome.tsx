import type { DataMeta } from "@/lib/types";

export function Cartouche({ color }: { color: string }) {
  return (
    <header className="plate cartouche" style={{ "--era": color } as React.CSSProperties}>
      <h1>Antiquities Map</h1>
      <p>Archaeological sites of the land, era by era</p>
    </header>
  );
}

export function CompassRose() {
  return (
    <svg className="compass" viewBox="-60 -60 120 120" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <circle r="40" />
      <circle r="35" strokeDasharray="1 3" />
      <path d="M0 -56 8 -8 0 0 -8 -8Z" fill="currentColor" fillOpacity=".85" />
      <path d="M0 56 8 8 0 0 -8 8Z" />
      <path d="M56 0 8 8 0 0 8 -8Z" />
      <path d="M-56 0 -8 8 0 0 -8 -8Z" />
      <path d="M0 0 28 -28 6 -6ZM0 0 28 28 6 6ZM0 0-28 28-6 6ZM0 0-28-28-6-6Z" strokeWidth=".8" />
      <text x="0" y="-60" textAnchor="middle" fontSize="11" fill="currentColor" stroke="none" fontFamily="var(--font-display)">
        N
      </text>
    </svg>
  );
}

export function Footer({ meta }: { meta: DataMeta | null }) {
  return (
    <footer className="credits">
      {meta?.sample && (
        <span className="credits-note">
          Showing {meta.sites} sample sites. Run <code>npm run data</code> for the full survey.{" "}
        </span>
      )}
      Realm borders (dashed or dotted) are approximate, and place names are those in use in the year shown. Borders and names from <a href="https://levantthroughtime.com">Southern Levant Through Time</a> (CC BY 4.0). Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL), tiles by <a href="https://openfreemap.org">OpenFreeMap</a>. Periods from{" "}
      <a href="https://pleiades.stoa.org">Pleiades</a> (CC BY). Names, images and text from <a href="https://www.wikidata.org">Wikidata</a> (CC0) and Wikipedia (CC BY-SA).
    </footer>
  );
}
