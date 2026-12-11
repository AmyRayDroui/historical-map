import Link from "next/link";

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

export function Footer() {
  return (
    <footer className="credits">
      <Link href="/about" className="plate about-link">
        About &amp; sources
      </Link>
    </footer>
  );
}
