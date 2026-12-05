import { ERAS } from "@/lib/eras";
import { BASE } from "@/lib/base";

const SIZE = 96; // px, registered with pixelRatio 2 → 48 CSS px

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${src}`));
    img.src = src;
  });
}

/** Draws each era's outline SVG onto a parchment roundel ringed in the era colour. */
export async function eraIconImages(): Promise<{ name: string; image: ImageData }[]> {
  const out: { name: string; image: ImageData }[] = [];
  await Promise.all(
    ERAS.map(async (era) => {
      const svg = (await (await fetch(`${BASE}/icons/${era.id}.svg`)).text()).replace("<svg ", `<svg width="${SIZE}" height="${SIZE}" `).replaceAll("currentColor", "#2b2118");
      const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d")!;
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 4, 0, Math.PI * 2);
      ctx.fillStyle = "#f4ead0";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = era.color;
      ctx.stroke();
      const inset = 22;
      ctx.drawImage(img, inset, inset, SIZE - inset * 2, SIZE - inset * 2);
      out.push({ name: `icon-${era.id}`, image: ctx.getImageData(0, 0, SIZE, SIZE) });
    }),
  );
  return out;
}
