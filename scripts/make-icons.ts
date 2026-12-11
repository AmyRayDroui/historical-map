/**
 * npm run icons
 * Renders app/icon.svg (the "AR" seal) into the raster icons browsers still ask for:
 *   app/favicon.ico   16, 32 and 48 px, for browsers without SVG favicons
 *   app/apple-icon.png 180 px on a parchment square, for iOS home screens (which ignore SVG and mask the corners)
 * Next.js links all three from the app/ folder by file name.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const SVG = "app/icon.svg";
const PARCHMENT = "#dccb9d";

async function main() {
  const seal = await loadImage(readFileSync(SVG));

  const png = (size: number, background?: string, inset = 0) => {
    const c = createCanvas(size, size);
    const ctx = c.getContext("2d");
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.drawImage(seal, inset, inset, size - inset * 2, size - inset * 2);
    return c.toBuffer("image/png");
  };

  // ICO with PNG entries: a 6-byte header, a 16-byte directory entry per image, then the images.
  const sizes = [16, 32, 48];
  const images = sizes.map((s) => png(s));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(s, e); // width
    header.writeUInt8(s, e + 1); // height
    header.writeUInt8(0, e + 2); // no palette
    header.writeUInt8(0, e + 3); // reserved
    header.writeUInt16LE(1, e + 4); // colour planes
    header.writeUInt16LE(32, e + 6); // bits per pixel
    header.writeUInt32LE(images[i].length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
  });
  writeFileSync("app/favicon.ico", Buffer.concat([header, ...images]));

  writeFileSync("app/apple-icon.png", png(180, PARCHMENT, 12));
  console.log("Wrote app/favicon.ico and app/apple-icon.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
