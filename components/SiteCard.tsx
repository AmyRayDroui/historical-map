"use client";

import { useEffect, useState } from "react";
import { ERA_BY_ID, formatYear, type EraId } from "@/lib/eras";
import type { SiteProps } from "@/lib/types";

interface Props {
  site: SiteProps;
  year: number;
  onClose: () => void;
}

type NameSpan = [from: number, to: number, name: string];

/**
 * The name a site bore in a year: the most recently adopted of those in use. Span dates are approximate, so a
 * span ending or starting within 50 years still counts. `null` when no name is known for the year, `undefined`
 * when the site carries no name history at all.
 */
function nameAt(json: string | undefined, year: number): string | null | undefined {
  if (json === undefined) return undefined;
  const spans = JSON.parse(json) as NameSpan[];
  const live = spans.filter(([s, e]) => s <= year && year <= e);
  if (live.length) return live.reduce((a, b) => (b[0] > a[0] ? b : a))[2];
  const gap = ([s, e]: NameSpan) => Math.max(s - year, year - e);
  const near = spans.filter((n) => gap(n) <= 50).sort((a, b) => gap(a) - gap(b))[0];
  return near ? near[2] : null;
}

function wikiTitle(url?: string) {
  const m = url && /\/wiki\/([^?#]+)/.exec(url);
  return m ? m[1] : null;
}

export default function SiteCard({ site, year, onClose }: Props) {
  const [extract, setExtract] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Longer text from Wikipedia's REST summary API, when the site has an English article.
  useEffect(() => {
    const title = wikiTitle(site.wikipedia);
    if (!title) return;
    const ctl = new AbortController();
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j?.extract && setExtract(j.extract as string))
      .catch(() => {});
    return () => ctl.abort();
  }, [site.wikipedia]);

  const then = nameAt(site.names, year);
  const heading = then ?? site.name_en;
  const unknown = then === null ? (site.names === "[]" ? "Ancient name unknown" : `Name in ${formatYear(year)} unknown`) : null;
  const eras = site.eras_key.split("|").filter(Boolean).map((id) => ERA_BY_ID[id as EraId]).filter(Boolean);
  const dates = site.start !== undefined && site.end !== undefined ? `c. ${formatYear(site.start)} to ${formatYear(site.end)}` : null;
  const links = [
    site.wikipedia && { href: site.wikipedia, label: "Wikipedia" },
    site.pleiades && { href: site.pleiades, label: "Pleiades" },
    site.wikidata && { href: `https://www.wikidata.org/wiki/${site.wikidata}`, label: "Wikidata" },
    site.osm && { href: site.osm, label: "OpenStreetMap" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <article className="plate card" aria-label={heading}>
      <button type="button" className="card-close" onClick={onClose} aria-label="Close">
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      {site.image && !imageFailed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card-image" src={site.image} alt="" loading="lazy" onError={() => setImageFailed(true)} />
      )}

      <h2 className="card-title">{heading}</h2>
      {then && then !== site.name_en && (
        <p className="card-today">
          <span className="card-today-label">Today</span> {site.name_en}
        </p>
      )}
      {unknown && <p className="card-today">{unknown}</p>}

      <ul className="chips">
        {eras.map((e) => (
          <li key={e.id} className="chip">
            <span className="chip-dot" style={{ background: e.color }} />
            {e.short}
          </li>
        ))}
      </ul>
      {dates && <p className="card-dates">{dates}</p>}

      {(extract || site.description) && <p className="card-text">{extract ?? site.description}</p>}
      {extract && <p className="card-credit">Text from Wikipedia, CC BY-SA</p>}

      {links.length > 0 && (
        <ul className="card-links">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
