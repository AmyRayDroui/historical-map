"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FeatureCollection, Point } from "geojson";
import { BASE } from "@/lib/base";
import { ERA_BY_ID, type EraId } from "@/lib/eras";
import type { SiteProps } from "@/lib/types";

/** What a search hit leads to: a site opens its card, a place only moves the map. */
export type SearchPick =
  | { kind: "site"; site: SiteProps; center: [number, number] }
  | { kind: "place"; name: string; center: [number, number] };

interface Entry {
  key: string;
  title: string;
  /** Every name the entry is known by, folded for matching. */
  names: { raw: string; folded: string }[];
  /** Era ids for the dots shown beside a site. */
  eras: EraId[];
  kind: string;
  rank: number;
  pick: SearchPick;
}

interface Hit {
  entry: Entry;
  /** The name that matched, when it is not the title. */
  alias: string | null;
  score: number;
}

const MAX_HITS = 8;

/** Lower case without accents or macrons, so "ierousalem" finds "Ierousalēm". */
function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ʿʾ'’‘`-]/g, "")
    .toLowerCase();
}

function parseNames(v: unknown): string[] {
  const arr = typeof v === "string" ? (JSON.parse(v) as unknown[]) : Array.isArray(v) ? v : [];
  return arr.map((n) => (Array.isArray(n) ? String(n[2]) : "")).filter(Boolean);
}

function uniqueNames(list: (string | undefined)[]) {
  const seen = new Set<string>();
  return list.flatMap((raw) => {
    if (!raw) return [];
    const folded = fold(raw);
    if (seen.has(folded)) return [];
    seen.add(folded);
    return [{ raw, folded }];
  });
}

function buildIndex(sites: FeatureCollection, places: FeatureCollection): Entry[] {
  const entries: Entry[] = [];
  const siteIds = new Set<string>();
  for (const f of sites.features) {
    const p = f.properties as SiteProps;
    if (f.geometry.type !== "Point") continue;
    siteIds.add(p.id);
    entries.push({
      key: `site:${p.id}`,
      title: p.name_en,
      names: uniqueNames([p.name_en, p.name_ar, ...parseNames(p.names)]),
      eras: p.eras_key.split("|").filter(Boolean) as EraId[],
      kind: "Ruin",
      rank: p.rank,
      pick: { kind: "site", site: p, center: (f.geometry as Point).coordinates as [number, number] },
    });
  }
  // Towns and places that are not also a site.
  for (const f of places.features) {
    const p = f.properties ?? {};
    if (siteIds.has(p.id) || f.geometry.type !== "Point") continue;
    entries.push({
      key: `place:${p.id}`,
      title: p.name_en,
      names: uniqueNames([p.name_en, ...parseNames(p.names)]),
      eras: [],
      kind: String(p.kind ?? "").includes("city") ? "City" : "Place",
      rank: Number(p.rank ?? 9),
      pick: { kind: "place", name: p.name_en, center: (f.geometry as Point).coordinates as [number, number] },
    });
  }
  return entries;
}

function search(index: Entry[], query: string): Hit[] {
  const q = fold(query.trim());
  if (!q) return [];
  const hits: Hit[] = [];
  for (const entry of index) {
    let best: Hit | null = null;
    for (const [i, n] of entry.names.entries()) {
      const at = n.folded.indexOf(q);
      if (at < 0) continue;
      // Whole-name start beats word start beats anywhere; the modern name beats older ones.
      const wordStart = at === 0 || /[\s/(,]/.test(n.folded[at - 1]);
      const score = (at === 0 ? 0 : wordStart ? 10 : 20) + (i === 0 ? 0 : 3) + entry.rank * 0.1;
      // Show the matched old name only when the title does not already contain it.
      const alias = i === 0 || entry.names[0].folded.includes(n.folded) ? null : n.raw;
      if (!best || score < best.score) best = { entry, alias, score };
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title)).slice(0, MAX_HITS);
}

export default function SiteSearch({ onPick }: { onPick: (pick: SearchPick) => void }) {
  const [index, setIndex] = useState<Entry[] | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const loading = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // The index is built on first use, from the same files the map reads (the browser has them cached).
  const load = () => {
    if (loading.current) return;
    loading.current = true;
    const get = (name: string) =>
      fetch(`${BASE}/data/${name}.geojson`)
        .then((r) => (r.ok ? r.json() : { type: "FeatureCollection", features: [] }))
        .catch(() => ({ type: "FeatureCollection", features: [] }));
    Promise.all([get("sites-points"), get("places")]).then(([s, p]) => setIndex(buildIndex(s, p)));
  };

  const hits = useMemo(() => (index ? search(index, query) : []), [index, query]);
  const showList = open && query.trim().length > 0;

  // "/" focuses the search, as on many map sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.closest("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const choose = (hit: Hit) => {
    onPick(hit.entry.pick);
    setQuery(hit.entry.title);
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (hits.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
    } else if (e.key === "Enter" && showList && hits[active]) {
      e.preventDefault();
      choose(hits[active]);
    } else if (e.key === "Escape") {
      // Keep Escape from also closing the site card.
      e.stopPropagation();
      if (query) setQuery("");
      else inputRef.current?.blur();
      setOpen(false);
    }
  };

  return (
    <div className="plate search" role="search">
      <label className="search-field">
        <svg className="search-glass" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="10" cy="10" r="6.2" />
          <circle cx="10" cy="10" r="4" strokeDasharray="0.6 1.6" strokeWidth="1" />
          <path d="M14.6 14.6 20.5 20.5" strokeWidth="2.6" />
        </svg>
        <span className="sr-only">Search places and ruins</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && hits[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Seek a place or ruin…"
          value={query}
          onFocus={() => {
            load();
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </label>

      {showList && (
        <ul className="search-list" id={listId} role="listbox" aria-label="Places and ruins">
          {!index && <li className="search-empty">Unrolling the scrolls…</li>}
          {index && hits.length === 0 && <li className="search-empty">No place of that name is recorded</li>}
          {hits.map((h, i) => (
            <li
              key={h.entry.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="search-hit"
              // mousedown, so the choice lands before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                choose(h);
              }}
              onMouseMove={() => setActive(i)}
            >
              <span className="search-hit-name">{h.entry.title}</span>
              <span className="search-hit-meta">
                {h.alias && <em>{h.alias}</em>}
                <span className="search-hit-kind">{h.entry.kind}</span>
                {h.entry.eras.map((id) =>
                  ERA_BY_ID[id] ? <span key={id} className="chip-dot" title={ERA_BY_ID[id].label} style={{ background: ERA_BY_ID[id].color }} /> : null,
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
