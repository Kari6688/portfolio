import { flosses, N, type Grid } from "./patterns";

/**
 * Painting the cloth, the stitches and the chart.
 *
 * Everything is laid out in cells. `cell` is the size of one square of
 * Aida in device pixels and `ox, oy` is where cell (0, 0) starts, so
 * the same functions draw the panel, the tile and the printed chart.
 */

export type Frame = { cell: number; ox: number; oy: number };

/**
 * How the cloth and the thread are made to look. These are the
 * defaults everywhere; the dials on /stitch (?dials on a deployed
 * build) set them with setLook while they are being tuned.
 */
export const LOOK_DEFAULT = {
  cloth: "#ece3cf",
  /* the woven blocks, the threads in them and the holes between */
  blocks: 0.3,
  weave: 0.035,
  holes: 0.27,
  holeSize: 0.11,
  /* one leg of a stitch: how thick, how far in from the holes, and how
     unevenly a hand lays it */
  width: 0.32,
  inset: 0.07,
  wobble: 0.05,
  /* two strands side by side, and how far apart */
  strands: 0.44,
  /* round in section: dark at the edges, lit along the top */
  edge: 0.45,
  sheen: 0.25,
  /* the plies twisting round each strand */
  twist: 0.78,
  slant: 0.78,
  groove: 0.24,
  grooveWidth: 0.16,
  crown: 0.43,
  /* pinched where it goes down a hole, and its shadow on the cloth */
  pinch: 0.55,
  shadow: 0.12,
};
export type Look = typeof LOOK_DEFAULT;
let look: Look = { ...LOOK_DEFAULT };
let palette: string[] = flosses.map((f) => f.hex);
let lookKey = "";

export function setLook(l: Partial<Look>, colours?: string[]) {
  look = { ...LOOK_DEFAULT, ...l };
  palette = flosses.map((f, i) => colours?.[i] || f.hex);
  lookKey = JSON.stringify(look) + palette.join();
}

/** A thread's colour as it is being drawn now. */
export const hexOf = (floss: number) => palette[floss] ?? flosses[floss].hex;

/* a small repeatable random, so a stitch is the same stitch every draw */
export const rnd = (i: number, k: number) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const hexRgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Toward white for k > 0, toward black for k < 0. */
export function shade(h: string, k: number) {
  const [r, g, b] = hexRgb(h);
  const t = k > 0 ? 255 : 0;
  const a = Math.abs(k);
  return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`;
}

const luma = (h: string) => {
  const [r, g, b] = hexRgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/* ------------------------------------------------------------ cloth */

export const CLOTH = LOOK_DEFAULT.cloth;

/**
 * Aida: a woven square for every stitch, a hole at every corner where
 * the needle goes through, and a little unevenness in the weave.
 */
export function paintCloth(ctx: CanvasRenderingContext2D, w: number, h: number, f: Frame) {
  const { cell: c, ox, oy } = f;
  ctx.fillStyle = look.cloth;
  ctx.fillRect(0, 0, w, h);
  const x0 = Math.floor(-ox / c) - 1;
  const y0 = Math.floor(-oy / c) - 1;
  const x1 = Math.ceil((w - ox) / c) + 1;
  const y1 = Math.ceil((h - oy) / c) + 1;
  const r = c * look.holeSize;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const px = ox + x * c;
      const py = oy + y * c;
      const k = (x * 131 + y * 71) | 0;
      /* the block of threads, a shade lighter than the gaps round it */
      ctx.fillStyle = `rgba(255,252,243,${look.blocks * (1 + rnd(k, 1) * 0.55)})`;
      ctx.fillRect(px + r, py + r, c - 2 * r, c - 2 * r);
      /* its weave: two threads each way */
      ctx.fillStyle = `rgba(150,125,85,${look.weave})`;
      ctx.fillRect(px + r, py + c * 0.5 - c * 0.03, c - 2 * r, c * 0.06);
      ctx.fillRect(px + c * 0.5 - c * 0.03, py + r, c * 0.06, c - 2 * r);
    }
  }
  /* the holes */
  ctx.fillStyle = `rgba(122,100,66,${look.holes})`;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      ctx.beginPath();
      ctx.arc(ox + x * c, oy + y * c, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ----------------------------------------------------------- stitch */

/**
 * One strand of stranded cotton, from (0, 0) along x for `len`, `sw`
 * across: round in section, so dark at both edges and lit along the
 * top; its plies twisting round it as diagonal bands; and pinched at
 * each end where it goes down into a hole.
 */
function strand(ctx: CanvasRenderingContext2D, len: number, sw: number, hex: string, phase: number, light: number) {
  const h = sw / 2;
  const p = Math.min(sw * 0.9, len / 2);
  ctx.beginPath();
  const e = h * (1 - look.pinch);
  ctx.moveTo(0, -e);
  ctx.quadraticCurveTo(p * 0.35, -h, p, -h);
  ctx.lineTo(len - p, -h);
  ctx.quadraticCurveTo(len - p * 0.35, -h, len, -e);
  ctx.lineTo(len, e);
  ctx.quadraticCurveTo(len - p * 0.35, h, len - p, h);
  ctx.lineTo(p, h);
  ctx.quadraticCurveTo(p * 0.35, h, 0, e);
  ctx.closePath();
  const pale = luma(hex) > 0.85;
  const g = ctx.createLinearGradient(0, -h, 0, h);
  const ed = look.edge;
  g.addColorStop(0, shade(hex, -(pale ? ed * 0.5 : ed * 0.85)));
  g.addColorStop(0.3 - light * 0.08, shade(hex, Math.min(0.95, pale ? look.sheen * 1.8 : look.sheen + light * 0.1)));
  g.addColorStop(0.55, hex);
  g.addColorStop(1, shade(hex, -(pale ? ed * 0.66 : ed * 1.1)));
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  /* the twist: plies wound round the strand, as bands at a slant */
  const step = sw * look.twist;
  ctx.lineCap = "butt";
  for (let x = -sw * 1.5 + ((phase * step) % step); x < len + sw; x += step) {
    const sl = sw * look.slant;
    ctx.strokeStyle = shade(hex, -(pale ? look.groove * 0.62 : look.groove));
    ctx.lineWidth = sw * look.grooveWidth;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + sl, -h);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${look.crown})`;
    ctx.lineWidth = sw * look.grooveWidth * 0.62;
    ctx.beginPath();
    ctx.moveTo(x + sl * 0.27, h * 0.2);
    ctx.lineTo(x + sl * 0.6, -h * 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

function leg(
  ctx: CanvasRenderingContext2D,
  ax: number, ay: number, bx: number, by: number,
  t: number, hex: string, w: number, alpha: number, seed: number,
) {
  if (t <= 0) return;
  const full = Math.hypot(bx - ax, by - ay) || 1;
  const len = full * t;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  ctx.globalAlpha = alpha;
  /* its shadow on the cloth, soft and down to the right */
  ctx.save();
  ctx.translate(w * 0.08, w * 0.16);
  ctx.strokeStyle = `rgba(70,48,20,${look.shadow})`;
  ctx.lineCap = "round";
  ctx.lineWidth = w * 1.15;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, 0);
  ctx.lineTo(Math.max(w * 0.2, len - w * 0.2), 0);
  ctx.stroke();
  ctx.restore();
  /* two strands side by side, as floss is stitched, each with its own
     twist, lying a little unevenly */
  const sw = w * 0.56;
  for (const k of [-1, 1]) {
    ctx.save();
    ctx.translate(0, k * sw * look.strands + (rnd(seed, k + 3) - 0.5) * w * look.wobble);
    strand(ctx, len, sw, hex, rnd(seed, k + 7), k < 0 ? 1 : 0);
    ctx.restore();
  }
  ctx.restore();
}

/* A finished stitch is the same every time it is drawn, so it is drawn
   once, per thread, size and a few hand-made variations, and stamped. */
const sprites = new Map<string, HTMLCanvasElement>();
const VARIANTS = 6;

function geometry(c: number, seed: number) {
  const j = (k: number) => (rnd(seed, k) - 0.5) * c * look.wobble;
  const inset = c * look.inset;
  return {
    w: c * look.width,
    under: [inset + j(1), c - inset + j(2), c - inset + j(3), inset + j(4)],
    over: [inset + j(5), inset + j(6), c - inset + j(7), c - inset + j(8)],
  };
}

function sprite(floss: number, c: number, v: number) {
  const key = `${floss}|${c.toFixed(2)}|${v}|${lookKey}`;
  let s = sprites.get(key);
  if (s) return s;
  const pad = Math.ceil(c * 0.3);
  s = document.createElement("canvas");
  s.width = s.height = Math.ceil(c) + pad * 2;
  const ctx = s.getContext("2d")!;
  ctx.translate(pad, pad);
  const gm = geometry(c, v + 1);
  const hex = hexOf(floss);
  leg(ctx, gm.under[0], gm.under[1], gm.under[2], gm.under[3], 1, hex, gm.w, 1, v * 2 + 1);
  leg(ctx, gm.over[0], gm.over[1], gm.over[2], gm.over[3], 1, hex, gm.w, 1, v * 2 + 2);
  if (sprites.size > 300) sprites.clear();
  sprites.set(key, s);
  return s;
}

/**
 * One cross stitch at (x, y), `t` from 0 to 1 through being made: the
 * under leg first, bottom left to top right, then the top leg over it.
 * Every top leg on a piece leans the same way, which is the rule that
 * makes hand work look even.
 */
export function paintStitch(
  ctx: CanvasRenderingContext2D, f: Frame, x: number, y: number,
  floss: number, t = 1, alpha = 1,
) {
  const { cell: c, ox, oy } = f;
  const v = Math.floor(rnd(y * N + x, 11) * VARIANTS);
  const px = ox + x * c;
  const py = oy + y * c;
  if (t >= 1) {
    const s = sprite(floss, c, v);
    const pad = (s.width - Math.ceil(c)) / 2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(s, px - pad, py - pad);
    ctx.globalAlpha = 1;
    return;
  }
  const gm = geometry(c, v + 1);
  const hex = hexOf(floss);
  const u = gm.under;
  const o = gm.over;
  leg(ctx, px + u[0], py + u[1], px + u[2], py + u[3], Math.min(1, t * 2), hex, gm.w, alpha, v * 2 + 1);
  leg(ctx, px + o[0], py + o[1], px + o[2], py + o[3], Math.max(0, t * 2 - 1), hex, gm.w, alpha, v * 2 + 2);
}

export function paintStitches(ctx: CanvasRenderingContext2D, f: Frame, g: Grid, skip?: Set<number>) {
  for (let i = 0; i < g.length; i++) {
    if (g[i] < 0 || skip?.has(i)) continue;
    paintStitch(ctx, f, i % N, (i / N) | 0, g[i]);
  }
}

/* ------------------------------------------------------------ chart */

export const PAPER = "#fdfcf8";

/**
 * The printed pattern: a square for every stitch, tinted and marked
 * with its floss's symbol, a heavier line every ten counted from the
 * middle, and an arrow on each side pointing at the middle — which is
 * where you start, so the piece ends up centred on the cloth.
 */
export function paintChart(
  ctx: CanvasRenderingContext2D, f: Frame, g: Grid,
  area = { x0: 0, y0: 0, x1: N - 1, y1: N - 1 }, arrows = true,
) {
  const { cell: c, ox, oy } = f;
  const L = ox + area.x0 * c;
  const T = oy + area.y0 * c;
  const R = ox + (area.x1 + 1) * c;
  const B = oy + (area.y1 + 1) * c;
  ctx.fillStyle = "#fff";
  ctx.fillRect(L, T, R - L, B - T);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(c * 0.6)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  for (let y = area.y0; y <= area.y1; y++) {
    for (let x = area.x0; x <= area.x1; x++) {
      const v = g[y * N + x];
      if (v < 0) continue;
      const fl = { ...flosses[v], hex: hexOf(v) };
      const px = ox + x * c;
      const py = oy + y * c;
      ctx.fillStyle = luma(fl.hex) > 0.9 ? "#f1f0ea" : shade(fl.hex, 0.45);
      ctx.fillRect(px, py, c, c);
      ctx.fillStyle = luma(fl.hex) > 0.62 ? "#3a352c" : shade(fl.hex, -0.35);
      ctx.fillText(fl.sym, px + c / 2, py + c / 2 + c * 0.03);
    }
  }

  /* the heavy lines count in tens from the edge of the middle square;
     the arrows point at the middle of it */
  const mid = Math.floor(N / 2);
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  for (let x = area.x0; x <= area.x1 + 1; x++) {
    const bold = (x - mid) % 10 === 0;
    ctx.strokeStyle = bold ? "rgba(30,26,20,0.55)" : "rgba(30,26,20,0.14)";
    ctx.lineWidth = bold ? Math.max(1, c * 0.07) : Math.max(0.5, c * 0.03);
    const px = Math.round(ox + x * c) + 0.5;
    line(px, T, px, B);
  }
  for (let y = area.y0; y <= area.y1 + 1; y++) {
    const bold = (y - mid) % 10 === 0;
    ctx.strokeStyle = bold ? "rgba(30,26,20,0.55)" : "rgba(30,26,20,0.14)";
    ctx.lineWidth = bold ? Math.max(1, c * 0.07) : Math.max(0.5, c * 0.03);
    const py = Math.round(oy + y * c) + 0.5;
    line(L, py, R, py);
  }
  ctx.strokeStyle = "rgba(30,26,20,0.7)";
  ctx.lineWidth = Math.max(1, c * 0.08);
  ctx.strokeRect(L, T, R - L, B - T);

  if (!arrows) return;
  /* the middle, marked from every side */
  const cx = ox + (N / 2) * c;
  const cy = oy + (N / 2) * c;
  const a = c * 0.42;
  const gap = c * 0.25;
  ctx.fillStyle = "#3a352c";
  const tri = (x: number, y: number, dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dx * a * 1.3 - dy * a, y - dy * a * 1.3 - dx * a);
    ctx.lineTo(x - dx * a * 1.3 + dy * a, y - dy * a * 1.3 + dx * a);
    ctx.closePath();
    ctx.fill();
  };
  tri(cx, T - gap, 0, 1);
  tri(cx, B + gap, 0, -1);
  tri(L - gap, cy, 1, 0);
  tri(R + gap, cy, -1, 0);
}
