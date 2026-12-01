/**
 * Bakes the layers the ASCII city maps on /coffee are drawn from.
 *
 *   node scripts/build-ascii-maps.mjs            # every city
 *   node scripts/build-ascii-maps.mjs montreal   # just one
 *
 * The page doesn't show a picture of the map: it draws the map in glyphs,
 * on the fly, at whatever size the box is. What it needs is the map's
 * shapes as data, and that's this — one RGB PNG per city, each channel a
 * layer:
 *
 *   R  the main roads and the railways, drawn as lines, by rank: the
 *      bigger the road the brighter, so a small map can keep only the
 *      biggest (motorway 255, trunk 235, primary 205, rail 175, secondary 140)
 *   G  the local streets: drawn as a stipple, so a dense grid reads as a
 *      neighbourhood rather than a solid block
 *   B  the water: how far each point is from land, 0 on land and one level
 *      per STEP pixels out to 255. The shore, the rings echoing it and the
 *      moving swell are all drawn from this.
 *
 * Drawn from the same OpenFreeMap tiles and bounds as the map picture
 * (scripts/map-source.mjs, src/data/coffee-maps.json), so the pins land
 * in the same place.
 *
 * Writes public/maps/<city>-ascii.png.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { distanceFromLand, mercX, mercY, rasterize, ROOT, vectors } from "./map-source.mjs";

const BOUNDS = path.join(ROOT, "src", "data", "coffee-maps.json");
const OUT = path.join(ROOT, "public", "maps");

/* Longest side, in pixels. The page samples it down to a few hundred
   glyph dots across, so this only has to keep thin roads apart. */
const LONG_SIDE = 1200;
/* Pixels of water per level of the B channel. Must match MapAscii.tsx. */
const STEP = 2;

/* Which street classes go in which layer, and how wide they're drawn. */
const MAJOR = { motorway: 2.4, trunk: 2.2, primary: 1.8, rail: 1.2, secondary: 1.4 };
const RANK = { motorway: 255, trunk: 235, primary: 205, rail: 175, secondary: 140 };
const MINOR = { tertiary: 1, minor: 0.7 };

async function build(key, bbox) {
  const [w, s, e, n] = bbox;
  const aspect = (mercX(e) - mercX(w)) / (mercY(s) - mercY(n));
  const size =
    aspect >= 1
      ? { w: LONG_SIDE, h: Math.round(LONG_SIDE / aspect) }
      : { w: Math.round(LONG_SIDE * aspect), h: LONG_SIDE };

  const { water, streets } = await vectors({ bbox }, size);

  const strokes = (classes) =>
    Object.entries(classes)
      .filter(([cls]) => streets[cls].length)
      .map(
        ([cls, width]) =>
          `<path fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="${width}" d="${streets[cls].join("")}"/>`,
      )
      .join("");
  /* Each rank drawn on its own, and the brightest wins where they cross. */
  const major = new Uint8Array(size.w * size.h);
  for (const [cls, width] of Object.entries(MAJOR)) {
    if (!streets[cls].length) continue;
    const mask = await rasterize(strokes({ [cls]: width }), size);
    for (let k = 0; k < mask.length; k++)
      if (mask[k] > 100 && RANK[cls] > major[k]) major[k] = RANK[cls];
  }
  const minor = await rasterize(strokes(MINOR), size);
  const wet = await rasterize(`<path fill="#fff" d="${water.join("")}"/>`, size);

  const isWater = new Uint8Array(size.w * size.h);
  for (let k = 0; k < isWater.length; k++) isWater[k] = wet[k] > 127 ? 1 : 0;
  const dist = distanceFromLand(isWater, size.w, size.h);

  const px = Buffer.alloc(size.w * size.h * 3);
  for (let k = 0; k < isWater.length; k++) {
    const o = k * 3;
    /* Roads on a bridge are over water; they stay roads. */
    px[o] = major[k];
    px[o + 1] = isWater[k] ? 0 : minor[k];
    px[o + 2] = isWater[k] ? Math.max(1, Math.min(255, Math.round(dist[k] / STEP))) : 0;
  }

  const file = path.join(OUT, `${key}-ascii.png`);
  await sharp(px, { raw: { width: size.w, height: size.h, channels: 3 } })
    .png({ compressionLevel: 9 })
    .toFile(file);
  console.log(`${key}: ${size.w}×${size.h} → ${path.relative(ROOT, file)}`);
}

const bounds = JSON.parse(await readFile(BOUNDS, "utf8"));
const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(bounds);
for (const k of keys) {
  if (!bounds[k]) throw new Error(`No city "${k}" in coffee-maps.json — one of ${Object.keys(bounds).join(", ")}`);
  await build(k, bounds[k].bbox);
}
