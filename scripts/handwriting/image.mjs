import sharp from "sharp";

/** A photo, upright and grey, no wider or taller than `max`. */
export async function readGrey(file, max = 4000) {
  const { data, info } = await sharp(file)
    .rotate()
    .flatten({ background: "#fff" })
    .resize(max, max, { fit: "inside", withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { px: data, w: info.width, h: info.height };
}

const raw = (g) => ({ raw: { width: g.w, height: g.h, channels: 1 } });

/**
 * Ink as 0 to 255 whatever the light was doing. The paper is estimated at a
 * small size, brightest thing nearby and then blurred, and divided out.
 */
export async function toInk(g) {
  const sw = Math.max(8, Math.round(g.w / 16));
  const sh = Math.max(8, Math.round(g.h / 16));
  const small = await sharp(g.px, raw(g)).resize(sw, sh, { fit: "fill" }).raw().toBuffer();
  const c = small.length / (sw * sh);
  const r = 4;
  const lit = Buffer.alloc(sw * sh);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      let m = 0;
      for (let j = Math.max(0, y - r); j <= Math.min(sh - 1, y + r); j++)
        for (let i = Math.max(0, x - r); i <= Math.min(sw - 1, x + r); i++)
          m = Math.max(m, small[(j * sw + i) * c]);
      lit[y * sw + x] = m;
    }
  const { data: paper, info } = await sharp(lit, raw({ w: sw, h: sh }))
    .blur(4)
    .resize(g.w, g.h, { fit: "fill", kernel: "cubic" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const soft = await sharp(g.px, raw(g)).blur(0.8).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(g.w * g.h);
  for (let i = 0; i < out.length; i++) {
    const p = Math.max(1, paper[i * info.channels]);
    out[i] = 255 - Math.min(255, Math.round((soft.data[i * soft.info.channels] / p) * 255));
  }
  /* Stretched so the pen's own dark is near the top. */
  const hist = new Uint32Array(256);
  for (const v of out) hist[v]++;
  let left = Math.max(1, out.length * 0.002);
  let top = 255;
  while (top > 40 && (left -= hist[top]) > 0) top--;
  for (let i = 0; i < out.length; i++) out[i] = Math.min(255, Math.round((out[i] / top) * 255));
  return { px: out, w: g.w, h: g.h };
}

/** Otsu's threshold: the value that best splits paper from pen. */
export function threshold({ px }) {
  const hist = new Float64Array(256);
  for (const v of px) hist[v]++;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let wb = 0;
  let sb = 0;
  let best = 0;
  let at = 128;
  for (let t = 0; t < 256; t++) {
    wb += hist[t];
    const wf = px.length - wb;
    if (!wb || !wf) continue;
    sb += t * hist[t];
    const d = sb / wb - (sum - sb) / wf;
    const v = wb * wf * d * d;
    if (v > best) {
      best = v;
      at = t;
    }
  }
  return Math.min(170, Math.max(70, at));
}

/** Turned back level, by whichever small angle makes the rows sharpest. */
export async function level(g, cut) {
  const pts = [];
  const step = Math.max(1, Math.round(g.w / 1200));
  for (let y = 0; y < g.h; y += step)
    for (let x = 0; x < g.w; x += step) if (g.px[y * g.w + x] > cut) pts.push([x / step, y / step]);
  let best = -1;
  let at = 0;
  for (let deg = -10; deg <= 10; deg += 0.25) {
    const s = Math.sin((deg * Math.PI) / 180);
    const c = Math.cos((deg * Math.PI) / 180);
    const bins = new Map();
    for (const [x, y] of pts) {
      const b = Math.round((x * s + y * c) / 3);
      bins.set(b, (bins.get(b) ?? 0) + 1);
    }
    let v = 0;
    for (const n of bins.values()) v += n * n;
    if (v > best) {
      best = v;
      at = deg;
    }
  }
  if (Math.abs(at) < 0.25) return g;
  const { data, info } = await sharp(g.px, raw(g))
    .rotate(at, { background: "#000" })
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { px: data, w: info.width, h: info.height };
}
