"use client";

import { useMemo, type CSSProperties } from "react";
import { BASE } from "@/lib/base";
import { activeEras, AXIS_KNOTS, formatYear, laneEras, posToYear, yearToPos } from "@/lib/eras";

interface Props {
  year: number;
  onChange: (year: number) => void;
}

const STEPS = 2000;
const pct = (p: number) => `${(p * 100).toFixed(3)}%`;
const maskStyle = (id: string): CSSProperties => ({ maskImage: `url(${BASE}/icons/${id}.svg)`, WebkitMaskImage: `url(${BASE}/icons/${id}.svg)` });

export default function EraSlider({ year, onChange }: Props) {
  const active = activeEras(year);
  // The playhead takes the colour of the era begun most recently.
  const lead = active.reduce((a, b) => (b.start > a.start ? b : a), active[0]);
  const pos = yearToPos(year);
  const names = active.map((e) => e.label).join(", ") || "No period in force";
  const placed = useMemo(() => laneEras(), []);
  const laneCount = placed.reduce((n, p) => Math.max(n, p.lane + 1), 1);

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

      <div className="timeline" style={{ "--lanes": laneCount, "--era": lead?.color ?? "#8f6b44" } as CSSProperties}>
        <div className="tl-lanes">
          {AXIS_KNOTS.slice(1, -1).map(([y, p]) => (
            <span key={y} className="tl-grid" style={{ left: pct(p) }} aria-hidden="true" />
          ))}

          {placed.map(({ era, lane }) => {
            const left = yearToPos(era.start);
            const width = yearToPos(era.end) - left;
            return (
              <div
                key={era.id}
                className="tl-bar"
                data-active={active.includes(era)}
                style={{ left: pct(left), width: pct(width), top: `calc(${lane} * var(--lane-h))`, "--bar": era.color } as CSSProperties}
                aria-hidden="true"
              >
                <span className="tl-bar-icon" style={maskStyle(era.id)} />
                <span className="tl-bar-name">{era.short}</span>
              </div>
            );
          })}

          <span className="tl-head" style={{ left: pct(pos) }} aria-hidden="true" />

          {/* The real control: transparent, spans every lane so a click or drag anywhere sets the year. */}
          <input
            className="bar"
            type="range"
            min={0}
            max={STEPS}
            step={1}
            value={Math.round(pos * STEPS)}
            onChange={(ev) => onChange(posToYear(Number(ev.target.value) / STEPS))}
            aria-label="Year"
            aria-valuetext={`${formatYear(year)}: ${names}`}
          />
        </div>

        <div className="tl-axis" aria-hidden="true">
          {AXIS_KNOTS.map(([y, p], i) => (
            <span key={y} className="tl-axis-label" data-edge={i === 0 ? "start" : i === AXIS_KNOTS.length - 1 ? "end" : undefined} data-minor={i === 1 || i === 4 ? "true" : undefined} style={{ left: pct(p) }}>
              {formatYear(y)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
