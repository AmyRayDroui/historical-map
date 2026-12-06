/**
 * npm run glyphs
 * Builds MapLibre SDF glyph PBFs for the serif label stacks used in lib/mapStyle.ts, from the fonts
 * @fontsource already ships. No native font tooling (fontnik) needed.
 *
 * MapLibre requests a whole `text-font` array as ONE path (`/fonts/A,B,C/0-255.pbf`) and does no
 * per-font fallback itself, so each stack is written as a merged set: for every code point the first
 * font in the stack that has it wins. Latin comes from the serif, Hebrew from Frank Ruhl Libre, and
 * everything else (Arabic, punctuation) from the vendored Noto Sans PBFs, which are read, not rebuilt.
 *
 * Encoding matches fontnik: 24 px SDF, 3 px buffer, `top` = glyph height above the baseline minus the font ascender.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GlobalFonts, createCanvas } from "@napi-rs/canvas";
import TinySDF from "@mapbox/tiny-sdf";
import opentype from "opentype.js";

const FONT_SIZE = 24;
const BUFFER = 3;
const OUT = "public/fonts";
// Same ranges as the vendored Noto Sans: Latin, Latin Ext-A/B, Hebrew, Arabic, general punctuation.
const RANGES: [number, number][] = [[0, 255], [256, 511], [1280, 1535], [1536, 1791], [7680, 7935], [8192, 8447]];

const fontsource = (pkg: string, file: string) => join("node_modules/@fontsource", pkg, "files", file);

/** Fonts we rasterise: output name → source files, tried in order for each code point. */
const FONTS: Record<string, string[]> = {
  "EB Garamond Regular": [fontsource("eb-garamond", "eb-garamond-latin-400-normal.woff"), fontsource("eb-garamond", "eb-garamond-latin-ext-400-normal.woff")],
  "EB Garamond Italic": [fontsource("eb-garamond", "eb-garamond-latin-400-italic.woff"), fontsource("eb-garamond", "eb-garamond-latin-ext-400-italic.woff")],
  "EB Garamond SemiBold": [fontsource("eb-garamond", "eb-garamond-latin-600-normal.woff"), fontsource("eb-garamond", "eb-garamond-latin-ext-600-normal.woff")],
  "Cinzel Medium": [fontsource("cinzel", "cinzel-latin-500-normal.woff"), fontsource("cinzel", "cinzel-latin-ext-500-normal.woff")],
  "Frank Ruhl Libre Regular": [fontsource("frank-ruhl-libre", "frank-ruhl-libre-hebrew-400-normal.woff")],
};

/** Stacks lib/mapStyle.ts asks for. Names not in FONTS are read from the vendored PBFs in public/fonts. */
const STACKS: string[][] = [
  ["EB Garamond Regular", "Frank Ruhl Libre Regular", "Noto Sans Regular"],
  ["EB Garamond Italic", "Frank Ruhl Libre Regular", "Noto Sans Italic"],
  ["EB Garamond SemiBold", "Frank Ruhl Libre Regular", "Noto Sans Medium"],
  ["Cinzel Medium", "Frank Ruhl Libre Regular", "Noto Sans Medium"],
];

// --- protobuf (glyphs.proto) ---------------------------------------------------------------------

const varint = (n: number): number[] => {
  const out: number[] = [];
  let v = n >>> 0;
  while (v > 127) {
    out.push((v & 127) | 128);
    v >>>= 7;
  }
  out.push(v);
  return out;
};
const zigzag = (n: number) => (n << 1) ^ (n >> 31);
const tag = (field: number, wire: number) => varint((field << 3) | wire);
const lenField = (field: number, bytes: ArrayLike<number>) => [...tag(field, 2), ...varint(bytes.length), ...Array.from(bytes)];
const uintField = (field: number, n: number) => [...tag(field, 0), ...varint(n)];

/** Minimal reader: calls `onField(field, value)` for each top-level varint (number) or length-delimited (bytes) field. */
function readFields(buf: Uint8Array, onField: (field: number, value: number | Uint8Array) => void) {
  let i = 0;
  const read = () => {
    let r = 0;
    let shift = 0;
    for (;;) {
      const b = buf[i++];
      r += (b & 127) * 2 ** shift;
      if (!(b & 128)) return r;
      shift += 7;
    }
  };
  while (i < buf.length) {
    const key = read();
    const wire = key & 7;
    if (wire === 0) onField(key >> 3, read());
    else if (wire === 2) {
      const len = read();
      onField(key >> 3, buf.subarray(i, i + len));
      i += len;
    } else throw new Error(`unsupported wire type ${wire}`);
  }
}

/** Encoded `glyph` messages (field 3 of the stack) keyed by code point. */
type GlyphSet = Map<number, number[]>;

function encodeGlyph(id: number, bitmap: Uint8ClampedArray, width: number, height: number, left: number, top: number, advance: number): number[] {
  return [
    ...uintField(1, id),
    ...(width && height ? lenField(2, bitmap) : []),
    ...uintField(3, width),
    ...uintField(4, height),
    ...uintField(5, zigzag(left)),
    ...uintField(6, zigzag(top)),
    ...uintField(7, advance),
  ];
}

function encodeStack(name: string, range: string, glyphs: GlyphSet): Buffer {
  const ids = [...glyphs.keys()].sort((a, b) => a - b);
  const stack = [...lenField(1, Buffer.from(name)), ...lenField(2, Buffer.from(range)), ...ids.flatMap((id) => lenField(3, glyphs.get(id)!))];
  return Buffer.from(lenField(1, stack));
}

// --- glyph sources -------------------------------------------------------------------------------

// tiny-sdf draws on an OffscreenCanvas when one exists; give it Skia's canvas.
(globalThis as unknown as { OffscreenCanvas: unknown }).OffscreenCanvas = class {
  constructor(w: number, h: number) {
    return createCanvas(w, h);
  }
};

interface Rasteriser {
  font: opentype.Font;
  sdf: TinySDF;
  ascender: number;
}

function loadRasterisers(name: string, files: string[]): Rasteriser[] {
  return files.map((file, i) => {
    const alias = `${name} #${i}`;
    if (!GlobalFonts.registerFromPath(file, alias)) throw new Error(`could not register ${file}`);
    const buf = readFileSync(file);
    const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const sdf = new TinySDF({ fontSize: FONT_SIZE, buffer: BUFFER, radius: 8, cutoff: 0.25, fontFamily: `"${alias}"` });
    // Same convention as fontnik: the scaled hhea ascender, truncated to whole pixels.
    return { font, sdf, ascender: Math.floor((font.ascender / font.unitsPerEm) * FONT_SIZE) };
  });
}

// Control characters and C1 controls never get a glyph.
const printable = (cp: number) => cp >= 32 && !(cp >= 127 && cp < 160);

const rasterisers = new Map<string, Rasteriser[]>();

function fontGlyphs(name: string, [start, end]: [number, number]): GlyphSet {
  if (!rasterisers.has(name)) rasterisers.set(name, loadRasterisers(name, FONTS[name]));
  const out: GlyphSet = new Map();
  for (let cp = start; cp <= end; cp++) {
    if (!printable(cp)) continue;
    const ch = String.fromCodePoint(cp);
    for (const { font, sdf, ascender } of rasterisers.get(name)!) {
      if (font.charToGlyphIndex(ch) === 0) continue;
      const d = sdf.draw(ch);
      out.set(cp, encodeGlyph(cp, d.data, d.glyphWidth, d.glyphHeight, d.glyphLeft, d.glyphTop - ascender, Math.round(d.glyphAdvance)));
      break;
    }
  }
  return out;
}

/** Glyphs of an existing PBF (the vendored Noto Sans), reused byte for byte. */
function pbfGlyphs(name: string, [start, end]: [number, number]): GlyphSet {
  const out: GlyphSet = new Map();
  const file = join(OUT, name, `${start}-${end}.pbf`);
  if (!existsSync(file)) return out; // the vendored Noto stops short of this range; the serif fonts cover it
  readFields(readFileSync(file), (f, stack) => {
    if (f !== 1) return;
    readFields(stack as Uint8Array, (sf, glyph) => {
      if (sf !== 3) return;
      let id = -1;
      readFields(glyph as Uint8Array, (gf, v) => gf === 1 && (id = v as number));
      out.set(id, Array.from(glyph as Uint8Array));
    });
  });
  return out;
}

// --- build ---------------------------------------------------------------------------------------

for (const stack of STACKS) {
  const name = stack.join(",");
  const dir = join(OUT, name);
  mkdirSync(dir, { recursive: true });
  const counts: string[] = [];
  for (const range of RANGES) {
    const merged: GlyphSet = new Map();
    for (const font of stack) {
      for (const [cp, g] of font in FONTS ? fontGlyphs(font, range) : pbfGlyphs(font, range)) if (!merged.has(cp)) merged.set(cp, g);
    }
    writeFileSync(join(dir, `${range[0]}-${range[1]}.pbf`), encodeStack(name, `${range[0]}-${range[1]}`, merged));
    counts.push(String(merged.size));
  }
  console.log(`${name}: ${counts.join(" / ")} glyphs per range`);
}

// The OFL requires the licence to travel with the fonts.
for (const pkg of ["eb-garamond", "cinzel", "frank-ruhl-libre"]) {
  copyFileSync(join("node_modules/@fontsource", pkg, "LICENSE"), join(OUT, `OFL-${pkg}.txt`));
}
