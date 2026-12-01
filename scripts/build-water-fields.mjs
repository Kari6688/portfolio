/**
 * Bakes the water fields for the ripples on /coffee.
 *
 *   node scripts/build-water-fields.mjs            # every city
 *   node scripts/build-water-fields.mjs montreal   # just one
 *
 * Reads the maps build-city-maps.mjs already made (public/maps/<city>.webp)
 * rather than the tiles, so the water always matches the picture it sits
 * under. In the `ink` style, land is drawn fully opaque and water only as
 * faint rings (at most 35% alpha), all under a vignette of known shape, so
 * dividing the vignette back out tells land from water.
 *
 * Writes public/maps/<city>-water.png: a small greyscale image, one pixel
 * per SCALE map pixels, holding how far that point is from the nearest
 * land — 0 on land, then one grey level per STEP map pixels out to 255.
 * The page reads it once and draws the swell from it.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAPS = path.join(ROOT, "public", "maps");
const CITIES = ["montreal", "toronto", "newyork"];

const SCALE = 4; // map pixels per field pixel
const STEP = 4; // map pixels per grey level

/* Must match build-city-maps.mjs. */
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function distanceFromLand(isWater, w, h) {
  const d = new Float32Array(w * h);
  for (let k = 0; k < d.length; k++) d[k] = isWater[k] ? 1e9 : 0;
  const A = 1;
  const B = Math.SQRT2;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (!d[k]) continue;
      let v = d[k];
      if (i > 0) v = Math.min(v, d[k - 1] + A);
      if (j > 0) {
        v = Math.min(v, d[k - w] + A);
        if (i > 0) v = Math.min(v, d[k - w - 1] + B);
        if (i < w - 1) v = Math.min(v, d[k - w + 1] + B);
      }
      d[k] = v;
    }
  for (let j = h - 1; j >= 0; j--)
    for (let i = w - 1; i >= 0; i--) {
      const k = j * w + i;
      if (!d[k]) continue;
      let v = d[k];
      if (i < w - 1) v = Math.min(v, d[k + 1] + A);
      if (j < h - 1) {
        v = Math.min(v, d[k + w] + A);
        if (i < w - 1) v = Math.min(v, d[k + w + 1] + B);
        if (i > 0) v = Math.min(v, d[k + w - 1] + B);
      }
      d[k] = v;
    }
  return d;
}

async function build(key) {
  const src = path.join(MAPS, `${key}.webp`);
  if (!existsSync(src)) throw new Error(`No map at ${path.relative(ROOT, src)} — run build-city-maps first`);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  const fade = Math.min(W, H) * 0.14;
  /* Where the vignette is this faint, the alpha says too little to go on:
     read the pixel a little further in instead. */
  const margin = Math.ceil(fade * 0.25);
  const clampIn = (v, max) => Math.min(max - 1 - margin, Math.max(margin, v));

  const w = Math.ceil(W / SCALE);
  const h = Math.ceil(H / SCALE);
  const isWater = new Uint8Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      /* Most of the block decides it, so a street or a ring doesn't. */
      let wet = 0;
      let n = 0;
      for (let y = j * SCALE; y < Math.min(H, (j + 1) * SCALE); y++)
        for (let x = i * SCALE; x < Math.min(W, (i + 1) * SCALE); x++) {
          const px = clampIn(x, W);
          const py = clampIn(y, H);
          const edge = Math.min(px, py, W - 1 - px, H - 1 - py);
          const a = data[(py * W + px) * 4 + 3] / 255 / Math.max(0.05, smooth(0, fade, edge));
          if (a < 0.6) wet++;
          n++;
        }
      isWater[j * w + i] = wet * 2 > n ? 1 : 0;
    }

  const dist = distanceFromLand(isWater, w, h);
  const out = Buffer.alloc(w * h);
  for (let k = 0; k < out.length; k++) out[k] = Math.min(255, Math.round((dist[k] * SCALE) / STEP));

  const file = path.join(MAPS, `${key}-water.png`);
  await sharp(out, { raw: { width: w, height: h, channels: 1 } })
    .png({ compressionLevel: 9 })
    .toFile(file);
  const wetShare = isWater.reduce((s, v) => s + v, 0) / isWater.length;
  console.log(`${key}: ${w}×${h}, ${(wetShare * 100).toFixed(0)}% water → ${path.relative(ROOT, file)}`);
}

const keys = process.argv.slice(2).length ? process.argv.slice(2) : CITIES;
for (const k of keys) await build(k);
