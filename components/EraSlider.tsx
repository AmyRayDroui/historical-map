"use client";

import type { CSSProperties } from "react";
import { BASE } from "@/lib/base";
import { activeEras, ERAS, formatYear, posToYear, yearToPos } from "@/lib/eras";

interface Props {
  year: number;
  onChange: (year: number) => void;
}

const STEPS = 1300; // 100 per era gap
const maskStyle = (id: string): CSSProperties => ({ maskImage: `url(${BASE}/icons/${id}.svg)`, WebkitMaskImage: `url(${BASE}/icons/${id}.svg)` });

export default function EraSlider({ year, onChange }: Props) {
  const active = activeEras(year);
  // The seal takes the colour of the era begun most recently.
  const lead = active.reduce((a, b) => (b.start > a.start ? b : a), active[0]);
  const pos = Math.round(yearToPos(year) * STEPS);
  const names = active.map((e) => e.label).join(", ") || "No period in force";

  return (
    <section className="plate slider" aria-label="Year">
      <header className="slider-head">
        <h2 className="slider-era">{formatYear(year)}</h2>
        <ul className="slider-active" aria-label="Periods in force">
          {active.map((e) => (
            <li key={e.id}>
              <span className="chip-dot" style={{ background: e.color }} />
              {e.short}
            </li>
          ))}
        </ul>
      </header>

      <div className="slider-body">
        <div className="ticks">
          {ERAS.map((e) => {
            const on = active.includes(e);
            return (
              <button key={e.id} type="button" className="tick" aria-label={`${e.label}, ${formatYear(e.start)} to ${formatYear(e.end)}`} aria-pressed={on} tabIndex={-1} onClick={() => onChange(e.anchor)} style={{ color: on ? e.color : undefined }}>
                <span className="tick-icon" style={maskStyle(e.id)} />
              </button>
            );
          })}
        </div>

        <input
          className="bar"
          type="range"
          min={0}
          max={STEPS}
          step={1}
          value={pos}
          onChange={(ev) => onChange(posToYear(Number(ev.target.value) / STEPS))}
          aria-label="Year"
          aria-valuetext={`${formatYear(year)}: ${names}`}
          style={{ "--era": lead?.color ?? "#8f6b44" } as CSSProperties}
        />

        <div className="tick-names" aria-hidden="true">
          {ERAS.map((e) => (
            <span key={e.id} className="tick-name" data-active={active.includes(e)}>
              <span>{e.short}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
