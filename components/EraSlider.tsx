"use client";

import type { CSSProperties } from "react";
import { BASE } from "@/lib/base";
import { ERAS, formatYear } from "@/lib/eras";

interface Props {
  index: number;
  onChange: (index: number) => void;
}

const maskStyle = (id: string): CSSProperties => ({ maskImage: `url(${BASE}/icons/${id}.svg)`, WebkitMaskImage: `url(${BASE}/icons/${id}.svg)` });

export default function EraSlider({ index, onChange }: Props) {
  const era = ERAS[index];
  return (
    <section className="plate slider" aria-label="Era">
      <header className="slider-head">
        <h2 className="slider-era">{era.label}</h2>
        <p className="slider-dates">
          {formatYear(era.start)} to {formatYear(era.end)}
        </p>
      </header>

      <div className="slider-body" style={{ "--n": ERAS.length - 1, "--i": index } as CSSProperties}>
        <div className="ticks" aria-hidden="false">
          {ERAS.map((e, i) => (
            <button key={e.id} type="button" className="tick" aria-label={e.label} aria-pressed={i === index} tabIndex={-1} onClick={() => onChange(i)} style={{ color: i === index ? e.color : undefined }}>
              <span className="tick-icon" style={maskStyle(e.id)} />
            </button>
          ))}
        </div>

        <input
          className="bar"
          type="range"
          min={0}
          max={ERAS.length - 1}
          step={1}
          value={index}
          onChange={(ev) => onChange(Number(ev.target.value))}
          aria-label="Era"
          aria-valuetext={`${era.label}, ${formatYear(era.start)} to ${formatYear(era.end)}`}
          style={{ "--era": era.color } as CSSProperties}
        />

        <div className="tick-names" aria-hidden="true">
          {ERAS.map((e, i) => (
            <span key={e.id} className="tick-name" data-active={i === index}>
              <span>{e.short}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
