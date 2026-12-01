/**
 * Where the city maps come from: the projection, the OpenFreeMap vector
 * tiles (fetched once into scripts/.map-cache), the streets and water
 * pulled out of them, and a rasteriser for drawing them as masks.
 *
 * Shared by build-city-maps.mjs (the picture) and build-ascii-maps.mjs
 * (the layers the ASCII map is drawn from), so both are drawn from the
 * same data in the same projection and the pins land on both alike.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import sharp from "sharp";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, "scripts", ".map-cache");
export const TILE_Z = 14; // the deepest OpenFreeMap serves

/* ---------------------------------------------------------- projection */
export const mercX = (lng) => (lng + 180) / 360;
export const mercY = (lat) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};

/* ------------------------------------------------------------- fetching */
export async function cached(name, url) {
  const file = path.join(CACHE, name);
  if (existsSync(file)) return readFile(file);
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 204 || res.status === 404) return null;
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, buf);
      return buf;
    } catch (err) {
      if (attempt >= 3) throw err;
      await new Promise((r) => setTimeout(r, 800 * 2 ** attempt));
    }
  }
}

export async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

let tileTemplate;
export async function vectorTileUrl(z, x, y) {
  if (!tileTemplate) {
    const meta = await fetch("https://tiles.openfreemap.org/planet").then((r) => r.json());
    tileTemplate = meta.tiles[0];
  }
  return tileTemplate.replace("{z}", z).replace("{x}", x).replace("{y}", y);
}

export function tileRange(bbox, z) {
  const n = 2 ** z;
  const [w, s, e, nth] = bbox;
  return {
    x0: Math.floor(mercX(w) * n),
    x1: Math.floor(mercX(e) * n),
    y0: Math.floor(mercY(nth) * n),
    y1: Math.floor(mercY(s) * n),
  };
}

/* ------------------------------------------------------------ geometry */
export const STREET = {
  motorway: 2.6,
  trunk: 2.2,
  primary: 1.9,
  secondary: 1.5,
  tertiary: 1.2,
  minor: 0.8,
  service: 0.45,
  rail: 0.7,
};

export async function vectors(city, size) {
  const { bbox } = city;
  const r = tileRange(bbox, TILE_Z);
  const X0 = mercX(bbox[0]);
  const Y0 = mercY(bbox[3]);
  const sx = size.w / (mercX(bbox[2]) - X0);
  const sy = size.h / (mercY(bbox[1]) - Y0);
  const n = 2 ** TILE_Z;

  const jobs = [];
  for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) jobs.push([x, y]);

  const water = [];
  const streets = Object.fromEntries(Object.keys(STREET).map((k) => [k, []]));

  await pool(jobs, 6, async ([x, y]) => {
    const buf = await cached(`v/${TILE_Z}/${x}/${y}.pbf`, await vectorTileUrl(TILE_Z, x, y));
    if (!buf) return;
    const tile = new VectorTile(new Pbf(buf));
    const toPx = (p, extent) => [
      (((x + p.x / extent) / n - X0) * sx).toFixed(1),
      (((y + p.y / extent) / n - Y0) * sy).toFixed(1),
    ];
    const ring = (pts, extent, close) =>
      "M" + pts.map((p) => toPx(p, extent).join(" ")).join("L") + (close ? "Z" : "");

    const wl = tile.layers.water;
    if (wl) {
      for (let i = 0; i < wl.length; i++) {
        const f = wl.feature(i);
        water.push(f.loadGeometry().map((pts) => ring(pts, wl.extent, true)).join(""));
      }
    }
    const tl = tile.layers.transportation;
    if (tl) {
      for (let i = 0; i < tl.length; i++) {
        const f = tl.feature(i);
        const p = f.properties;
        if (p.brunnel === "tunnel") continue;
        let cls = p.class;
        if (cls === "transit" || cls === "rail") {
          if (p.subclass && p.subclass !== "rail") continue;
          cls = "rail";
        }
        cls = cls?.replace(/_construction$/, "");
        if (!(cls in STREET) || f.type !== 2) continue;
        streets[cls].push(f.loadGeometry().map((pts) => ring(pts, tl.extent, false)).join(""));
      }
    }
  });

  return { water, streets };
}

export async function rasterize(svgBody, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.w}" height="${size.h}" viewBox="0 0 ${size.w} ${size.h}">${svgBody}</svg>`;
  const { data } = await sharp(Buffer.from(svg), { limitInputPixels: false })
    .flatten({ background: "#000" })
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data; // 0..255, white = drawn
}

/* Two-pass chamfer distance, in pixels, from the nearest land. */
export function distanceFromLand(isWater, w, h) {
  const INF = 1e9;
  const d = new Float32Array(w * h);
  for (let k = 0; k < d.length; k++) d[k] = isWater[k] ? INF : 0;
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
