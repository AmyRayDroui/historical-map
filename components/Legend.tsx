"use client";

import { useState, type CSSProperties } from "react";
import { BASE } from "@/lib/base";
import { ERAS, formatYear } from "@/lib/eras";

interface Props {
  index: number;
  counts?: Record<string, number>;
  onChange: (index: number) => void;
}

export default function Legend({ index, counts, onChange }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <aside className={`plate legend${open ? " open" : ""}`} aria-label="Legend">
      <button type="button" className="legend-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Eras
      </button>
      <ul className="legend-list">
        {ERAS.map((e, i) => (
          <li key={e.id}>
            <button type="button" className="legend-item" aria-current={i === index} onClick={() => onChange(i)}>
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
