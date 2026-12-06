"use client";

import { useState, type CSSProperties } from "react";
import { BASE } from "@/lib/base";
import { activeEras, ERAS, formatYear } from "@/lib/eras";

interface Props {
  year: number;
  counts?: Record<string, number>;
  onChange: (year: number) => void;
}

export default function Legend({ year, counts, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const active = activeEras(year);
  return (
    <aside className={`plate legend${open ? " open" : ""}`} aria-label="Legend">
      <button type="button" className="legend-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Eras
      </button>
      <ul className="legend-list">
        {ERAS.map((e) => (
          <li key={e.id}>
            <button type="button" className="legend-item" aria-current={active.includes(e)} onClick={() => onChange(e.anchor)}>
              <span className="legend-icon" style={{ background: e.color, maskImage: `url(${BASE}/icons/${e.id}.svg)`, WebkitMaskImage: `url(${BASE}/icons/${e.id}.svg)` } as CSSProperties} />
              <span className="legend-text">
                <span className="legend-name">{e.label}</span>
                <span className="legend-range">
                  {formatYear(e.start)} to {formatYear(e.end)}
                </span>
              </span>
              {counts?.[e.id] !== undefined && <span className="legend-count">{counts[e.id]}</span>}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
