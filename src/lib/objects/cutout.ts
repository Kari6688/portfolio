import { createHash } from "node:crypto";
import sharp from "sharp";
import { command, storeReady } from "@/lib/redis";
import { safe } from "./readProduct";

/**
 * Turns a shop's product photo into a cut-out like the built-in things:
 * the background taken away, cropped to the object, a small WebP on
 * transparent.
 *
 * Shop photos are nearly always the object on one flat colour (white,
 * or a pale grey), so the background is the colour all round the edge:
 * it is flooded in from the border and made transparent, with a soft
 * ramp at the outline and the background colour taken back out of the
 * edge pixels so no white halo is left. A photo whose edge is not one
 * colour (a person wearing it, a room) is not a cut-out job; it is left
 * as it is and the caller keeps the photo.
 *
 * Cut-outs are kept in the same Redis as the things, one key each by a
 * hash of the source, and served from /api/objects/img/<id>.
 */

const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT = 10000;
const MAX_HOPS = 4;
/** working size; big enough for a sharp edge, small enough to be quick */
const WORK = 1400;
/** the stored cut-out's longest side */
const OUT = 900;
/** colour distance (0–441) under which a pixel is background, and over which it is the object */
const NEAR = 22;
const FAR = 48;

const key = (id: string) => `objects:img:v1:${id}`;

export const imagePath = (id: string) => `/api/objects/img/${id}`;
export const isImagePath = (s: string) =>
  /^\/api\/objects\/img\/[a-f0-9]{24}$/.test(s);

export async function fetchImage(raw: string): Promise<Buffer | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!(await safe(url))) return null;
      res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
          accept: "image/avif,image/webp,image/png,image/jpeg,image/*",
        },
      });
      const next =
        res.status >= 300 && res.status < 400
          ? res.headers.get("location")
          : null;
      if (!next) break;
      url = new URL(next, url);
      res = null;
    }
    if (!res || !res.ok) return null;
    if (!(res.headers.get("content-type") ?? "image/").startsWith("image/"))
      return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      total += value.length;
      if (total > MAX_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The cut-out itself, on raw RGBA. Returns null when the edge of the
 * photo is not one colour, so there is no background to take away.
 */
export async function cutOut(input: Buffer): Promise<Buffer | null> {
  const { data, info } = await sharp(input, { limitInputPixels: 40e6 })
    .rotate()
    .resize(WORK, WORK, { fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = new Uint8ClampedArray(data.buffer, data.byteOffset, data.length);
  const n = w * h;

  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);

  /* already a cut-out: most of the edge is transparent */
  const clearEdge = border.filter((i) => px[i * 4 + 3] < 16).length;
  const alpha = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) alpha[i] = px[i * 4 + 3];

  if (clearEdge < border.length * 0.6) {
    /* the background colour: the median of the opaque edge */
    const med = (c: number) => {
      const v = border.map((i) => px[i * 4 + c]).sort((a, b) => a - b);
      return v[v.length >> 1];
    };
    const bg = [med(0), med(1), med(2)];
    const dist = (i: number) => {
      const r = px[i * 4] - bg[0];
      const g = px[i * 4 + 1] - bg[1];
      const b = px[i * 4 + 2] - bg[2];
      return Math.sqrt(r * r + g * g + b * b);
    };
    const flat = border.filter((i) => dist(i) < FAR).length;
    if (flat < border.length * 0.7) return null;

    /* flood in from the edge through everything close to the background */
    const seen = new Uint8Array(n);
    const stack: number[] = [];
    for (const i of border)
      if (dist(i) < FAR && !seen[i]) {
        seen[i] = 1;
        stack.push(i);
      }
    while (stack.length) {
      const i = stack.pop()!;
      const d = dist(i);
      const a = d <= NEAR ? 0 : Math.round(((d - NEAR) / (FAR - NEAR)) * 255);
      alpha[i] = Math.min(alpha[i], a);
      /* take the background back out of a see-through edge pixel */
      if (a > 0 && a < 255) {
        const t = a / 255;
        for (let c = 0; c < 3; c++)
          px[i * 4 + c] = (px[i * 4 + c] - (1 - t) * bg[c]) / t;
      }
      if (d > FAR) continue;
      const x = i % w;
      const y = (i / w) | 0;
      const near = [
        x > 0 ? i - 1 : -1,
        x < w - 1 ? i + 1 : -1,
        y > 0 ? i - w : -1,
        y < h - 1 ? i + w : -1,
      ];
      for (const j of near)
        if (j >= 0 && !seen[j] && dist(j) < FAR) {
          seen[j] = 1;
          stack.push(j);
        }
    }
    /* nearly everything gone means the object was the background colour */
    let kept = 0;
    for (let i = 0; i < n; i++) if (alpha[i] > 128) kept++;
    if (kept < n * 0.02) return null;
  }

  /* crop to what is left, with a little air */
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (alpha[y * w + x] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return null;
  for (let i = 0; i < n; i++) px[i * 4 + 3] = alpha[i];
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  const left = Math.max(0, x0 - pad);
  const top = Math.max(0, y0 - pad);
  const right = Math.min(w - 1, x1 + pad);
  const bottom = Math.min(h - 1, y1 + pad);

  return sharp(Buffer.from(px.buffer, px.byteOffset, px.length), {
    raw: { width: w, height: h, channels: 4 },
  })
    .extract({
      left,
      top,
      width: right - left + 1,
      height: bottom - top + 1,
    })
    .resize(OUT, OUT, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90, effort: 4 })
    .toBuffer();
}

/**
 * Fetches a photo, cuts it out and keeps it. Gives the path to serve it
 * from, or why not.
 */
export async function makeCutout(
  src: string,
): Promise<{ image: string } | { error: string }> {
  if (!storeReady()) return { error: "There's nowhere to keep it yet." };
  const id = createHash("sha256").update(src).digest("hex").slice(0, 24);
  if (await command(["EXISTS", key(id)])) return { image: imagePath(id) };
  const raw = await fetchImage(src);
  if (!raw) return { error: "Couldn't load the photo." };
  let out: Buffer | null;
  try {
    out = await cutOut(raw);
  } catch {
    return { error: "Couldn't read the photo." };
  }
  if (!out)
    return {
      error: "The photo has no plain background, so it stays as it is.",
    };
  /* Upstash takes about 1 MB a request; a cut-out is far under */
  if (out.length > 700_000) return { error: "The photo is too large." };
  await command(["SET", key(id), out.toString("base64")]);
  return { image: imagePath(id) };
}

export async function readCutout(id: string): Promise<Buffer | null> {
  if (!storeReady() || !/^[a-f0-9]{24}$/.test(id)) return null;
  const v = await command(["GET", key(id)]);
  return typeof v === "string" ? Buffer.from(v, "base64") : null;
}
