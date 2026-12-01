/**
 * Bakes the city maps for /coffee.
 *
 *   node scripts/build-city-maps.mjs            # every city
 *   node scripts/build-city-maps.mjs montreal   # just one
 *
 * Each map is one transparent WebP: the streets drawn as a pen line, a
 * few contour rings echoing the shoreline out into the water, and the
 * whole sheet fading at its edges so it sits on the page rather than in a
 * box. The pins are not in the image —
 * they are HTML laid over it, placed by the same projection, so they can be
 * hovered, focused and read by a screen reader.
 *
 * Sources, both OpenStreetMap-derived and fetched once into a local cache:
 *   - streets and water: OpenFreeMap vector tiles (OpenMapTiles schema)
 *   - terrain: Mapzen/AWS "terrarium" elevation tiles
 *
 * Writes public/maps/<city>.webp and src/data/coffee-maps.json, which
 * holds the bounds the page needs to put a pin in the right place.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  cached,
  distanceFromLand,
  mercX,
  mercY,
  pool,
  rasterize,
  STREET,
  tileRange,
  vectors,
} from "./map-source.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_IMG = path.join(ROOT, "public", "maps");
const OUT_JSON = path.join(ROOT, "src", "data", "coffee-maps.json");

/* ------------------------------------------------------------- cities */
/*
  bbox is [west, south, east, north]. Wide enough to hold the
  neighbourhoods worth walking for coffee, tight enough that the street
  grid still reads at the size the page shows it. `relief` exaggerates
  the terrain: Montreal has a mountain in the middle, Toronto and New
  York need help to show their ravines and ridges at all.
*/
const CITIES = {
  montreal: { bbox: [-73.68, 45.43, -73.5, 45.56], relief: 3 },
  toronto: { bbox: [-79.5, 43.6, -79.3, 43.72], relief: 3 },
  newyork: { bbox: [-74.04, 40.65, -73.9, 40.8], relief: 4 },
};

/* ------------------------------------------------------------- styles */
/*
  How the same data is drawn. `ink` is the one the page uses; the
  others are alternatives, rendered with MAP_STYLE=<name> (and MAP_OUT=<dir>
  to keep them out of public/). Colours are RGB; shadow and light are how
  far the terrain darkens and lifts the land.
*/
const STYLES = {
  /* Grey streets on shaded paper, rings in the water. */
  relief: {
    land: [246, 246, 250], shadow: 260, light: 40,
    street: [118, 118, 122], streetA: 0.55,
    water: [0, 0, 0], waterA: 0,
    ring: [160, 160, 164], ringA: 0.5, glowA: 0.3,
  },
  /* A pen drawing: no terrain, near-black streets, a few rings. */
  ink: {
    land: [252, 252, 252], shadow: 0, light: 0,
    street: [24, 24, 28], streetA: 0.8,
    water: [0, 0, 0], waterA: 0,
    ring: [24, 24, 28], ringA: 0.35, glowA: 0,
  },
  /* An old atlas: warm paper, soft brown streets, blue water. */
  atlas: {
    land: [245, 240, 230], shadow: 170, light: 25,
    street: [150, 132, 112], streetA: 0.6,
    water: [212, 224, 232], waterA: 1,
    ring: [168, 190, 206], ringA: 0.55, glowA: 0.35,
  },
  /* Night: dark land, pale streets, the water darker still. */
  night: {
    land: [34, 36, 42], shadow: 50, light: 60,
    street: [170, 174, 186], streetA: 0.5,
    water: [20, 22, 27], waterA: 1,
    ring: [70, 76, 90], ringA: 0.6, glowA: 0.3,
  },
};
const DEFAULT_STYLE = "ink";
const STYLE = process.env.MAP_STYLE || DEFAULT_STYLE;
if (!STYLES[STYLE]) throw new Error(`No style "${STYLE}" — one of ${Object.keys(STYLES).join(", ")}`);

/* Longest side of the image, in pixels. Shown at about half this, so it
   stays sharp on a 2x screen. */
const LONG_SIDE = 1800;

const DEM_Z = 13;

/* -------------------------------------------------------------- terrain */
async function elevation(city, size) {
  const { bbox } = city;
  const r = tileRange(bbox, DEM_Z);
  const n = 2 ** DEM_Z;
  const cols = r.x1 - r.x0 + 1;
  const rows = r.y1 - r.y0 + 1;
  const W = cols * 256;
  const mosaic = new Float32Array(W * rows * 256);

  const jobs = [];
  for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) jobs.push([x, y]);
  await pool(jobs, 6, async ([x, y]) => {
    const buf = await cached(
      `dem/${DEM_Z}/${x}/${y}.png`,
      `https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${DEM_Z}/${x}/${y}.png`,
    );
    const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const ox = (x - r.x0) * 256;
    const oy = (y - r.y0) * 256;
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const k = (j * 256 + i) * info.channels;
        mosaic[(oy + j) * W + ox + i] = data[k] * 256 + data[k + 1] + data[k + 2] / 256 - 32768;
      }
  });

  /* Resample onto the output grid, bilinear. */
  const X0 = mercX(bbox[0]);
  const Y0 = mercY(bbox[3]);
  const dx = (mercX(bbox[2]) - X0) / size.w;
  const dy = (mercY(bbox[1]) - Y0) / size.h;
  const H = rows * 256;
  const out = new Float32Array(size.w * size.h);
  for (let j = 0; j < size.h; j++) {
    const fy = Math.min(H - 1.001, Math.max(0, ((Y0 + (j + 0.5) * dy) * n - r.y0) * 256 - 0.5));
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let i = 0; i < size.w; i++) {
      const fx = Math.min(W - 1.001, Math.max(0, ((X0 + (i + 0.5) * dx) * n - r.x0) * 256 - 0.5));
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const a = mosaic[y0 * W + x0];
      const b = mosaic[y0 * W + x0 + 1];
      const c = mosaic[(y0 + 1) * W + x0];
      const d = mosaic[(y0 + 1) * W + x0 + 1];
      out[j * size.w + i] = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    }
  }
  return out;
}

function blur(src, w, h, radius) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const span = radius * 2 + 1;
  for (let j = 0; j < h; j++) {
    let acc = 0;
    for (let i = -radius; i <= radius; i++) acc += src[j * w + Math.min(w - 1, Math.max(0, i))];
    for (let i = 0; i < w; i++) {
      tmp[j * w + i] = acc / span;
      acc += src[j * w + Math.min(w - 1, i + radius + 1)] - src[j * w + Math.max(0, i - radius)];
    }
  }
  for (let i = 0; i < w; i++) {
    let acc = 0;
    for (let j = -radius; j <= radius; j++) acc += tmp[Math.min(h - 1, Math.max(0, j)) * w + i];
    for (let j = 0; j < h; j++) {
      out[j * w + i] = acc / span;
      acc += tmp[Math.min(h - 1, j + radius + 1) * w + i] - tmp[Math.max(0, j - radius) * w + i];
    }
  }
  return out;
}

/* Lit from the north-west, the way every map has been since paper. */
function hillshade(dem, size, metresPerPx, relief) {
  const { w, h } = size;
  const az = (315 * Math.PI) / 180;
  const alt = (45 * Math.PI) / 180;
  const out = new Float32Array(w * h);
  const at = (i, j) => dem[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const gx = ((at(i + 1, j) - at(i - 1, j)) / (2 * metresPerPx)) * relief;
      const gy = ((at(i, j + 1) - at(i, j - 1)) / (2 * metresPerPx)) * relief;
      const slope = Math.atan(Math.hypot(gx, gy));
      const aspect = Math.atan2(gy, -gx);
      const v =
        Math.sin(alt) * Math.cos(slope) +
        Math.cos(alt) * Math.sin(slope) * Math.cos(az - Math.PI / 2 - aspect);
      out[j * w + i] = Math.max(0, v);
    }
  return out;
}

const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ---------------------------------------------------------------- build */
async function build(key) {
  const city = CITIES[key];
  const [w, s, e, n] = city.bbox;
  const aspect = (mercX(e) - mercX(w)) / (mercY(s) - mercY(n));
  const size =
    aspect >= 1
      ? { w: LONG_SIDE, h: Math.round(LONG_SIDE / aspect) }
      : { w: Math.round(LONG_SIDE * aspect), h: LONG_SIDE };
  const latMid = (s + n) / 2;
  const metresPerPx = ((e - w) * 111320 * Math.cos((latMid * Math.PI) / 180)) / size.w;
  console.log(`${key}: ${size.w}×${size.h}, ${metresPerPx.toFixed(1)} m/px`);

  const { water, streets } = await vectors(city, size);
  console.log(`  ${water.length} water, ${Object.values(streets).flat().length} streets`);

  const waterMask = await rasterize(
    `<path fill="#fff" d="${water.join("")}"/>`,
    size,
  );
  const streetBody = Object.entries(streets)
    .map(
      ([cls, ds]) =>
        `<path fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="${STREET[cls]}"${cls === "rail" ? ' stroke-dasharray="3 2"' : ""} d="${ds.join("")}"/>`,
    )
    .join("");
  const streetMask = await rasterize(streetBody, size);

  const dem = blur(await elevation(city, size), size.w, size.h, 2);
  const shade = hillshade(dem, size, metresPerPx, city.relief);
  const flat = Math.sin((45 * Math.PI) / 180); // the value of level ground

  const isWater = new Uint8Array(size.w * size.h);
  for (let k = 0; k < isWater.length; k++) isWater[k] = waterMask[k] > 127 ? 1 : 0;
  const dist = distanceFromLand(isWater, size.w, size.h);

  const S = STYLES[STYLE];
  const RING = 9; // px between rings
  const RINGS = 6;
  const px = Buffer.alloc(size.w * size.h * 4);
  const fade = Math.min(size.w, size.h) * 0.14;
  const col = [0, 0, 0];

  for (let j = 0; j < size.h; j++)
    for (let i = 0; i < size.w; i++) {
      const k = j * size.w + i;
      const edge = Math.min(i, j, size.w - 1 - i, size.h - 1 - j);
      const vignette = smooth(0, fade, edge);
      const wet = waterMask[k] / 255;
      const st = (streetMask[k] / 255) * S.streetA;

      /* Land: the paper, darkened where the ground faces away from the
         light and lifted a touch where it faces into it. */
      const lit = shade[k] - flat;
      const relief = lit > 0 ? lit * S.light : lit * S.shadow;

      /* Water: a fill (often none), with rings echoing the shore. */
      let ringA = 0;
      const d = dist[k];
      if (d > 0 && d < RING * RINGS) {
        const phase = d % RING;
        const line = Math.max(0, 1 - Math.abs(phase - RING / 2) / 0.7);
        ringA = line * S.ringA * (1 - d / (RING * RINGS));
        /* A soft glow right against the shore. */
        ringA = Math.max(ringA, S.glowA * (1 - smooth(0, 8, d)));
      }
      const waterA = ringA + S.waterA * (1 - ringA);
      const a = 1 - wet + waterA * wet;

      for (let ch = 0; ch < 3; ch++) {
        /* Streets, in one colour, laid over the shaded land. */
        let land = S.land[ch] + relief;
        land = land * (1 - st) + S.street[ch] * st;
        const water =
          waterA > 0 ? (S.ring[ch] * ringA + S.water[ch] * S.waterA * (1 - ringA)) / waterA : 0;
        const c = a > 0 ? (land * (1 - wet) + water * waterA * wet) / a : 0;
        col[ch] = Math.min(255, Math.max(0, c));
      }
      const o = k * 4;
      px[o] = col[0];
      px[o + 1] = col[1];
      px[o + 2] = col[2];
      px[o + 3] = Math.round(255 * a * vignette);
    }

  const outDir = process.env.MAP_OUT ? path.resolve(process.env.MAP_OUT) : OUT_IMG;
  await mkdir(outDir, { recursive: true });
  const file = path.join(outDir, `${key}${STYLE === DEFAULT_STYLE ? "" : `-${STYLE}`}.webp`);
  await sharp(px, { raw: { width: size.w, height: size.h, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 80, effort: 6 })
    .toFile(file);
  console.log(`  → ${path.relative(ROOT, file)}`);

  return { bbox: city.bbox, width: size.w, height: size.h };
}

const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CITIES);
const existing = existsSync(OUT_JSON) ? JSON.parse(await readFile(OUT_JSON, "utf8")) : {};
for (const k of keys) {
  if (!CITIES[k]) throw new Error(`No city "${k}" — one of ${Object.keys(CITIES).join(", ")}`);
  existing[k] = await build(k);
}
await writeFile(OUT_JSON, JSON.stringify(existing, null, 2) + "\n");
