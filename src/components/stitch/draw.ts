import { flosses, N, type Grid } from "./patterns";

/**
 * Painting the cloth, the stitches and the chart.
 *
 * Everything is laid out in cells. `cell` is the size of one square of
 * Aida in device pixels and `ox, oy` is where cell (0, 0) starts, so
 * the same functions draw the panel, the tile and the printed chart.
 */

export type Frame = { cell: number; ox: number; oy: number };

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

export const CLOTH = "#ece3cf";

/**
 * Aida: a woven square for every stitch, a hole at every corner where
 * the needle goes through, and a little unevenness in the weave.
 */
export function paintCloth(ctx: CanvasRenderingContext2D, w: number, h: number, f: Frame) {
  const { cell: c, ox, oy } = f;
  ctx.fillStyle = CLOTH;
  ctx.fillRect(0, 0, w, h);
  const x0 = Math.floor(-ox / c) - 1;
  const y0 = Math.floor(-oy / c) - 1;
  const x1 = Math.ceil((w - ox) / c) + 1;
  const y1 = Math.ceil((h - oy) / c) + 1;
  const r = c * 0.11;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const px = ox + x * c;
      const py = oy + y * c;
      const k = (x * 131 + y * 71) | 0;
      /* the block of threads, a shade lighter than the gaps round it */
      ctx.fillStyle = `rgba(255,252,243,${0.3 + rnd(k, 1) * 0.16})`;
      ctx.fillRect(px + r, py + r, c - 2 * r, c - 2 * r);
      /* its weave: two threads each way */
      ctx.fillStyle = "rgba(150,125,85,0.035)";
      ctx.fillRect(px + r, py + c * 0.5 - c * 0.03, c - 2 * r, c * 0.06);
      ctx.fillRect(px + c * 0.5 - c * 0.03, py + r, c * 0.06, c - 2 * r);
    }
  }
  /* the holes */
  ctx.fillStyle = "rgba(122,100,66,0.28)";
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      ctx.beginPath();
      ctx.arc(ox + x * c, oy + y * c, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ----------------------------------------------------------- stitch */

function leg(
  ctx: CanvasRenderingContext2D,
  ax: number, ay: number, bx: number, by: number,
  t: number, hex: string, w: number, alpha: number,
) {
  if (t <= 0) return;
  const ex = ax + (bx - ax) * t;
  const ey = ay + (by - ay) * t;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  /* the side of the thread facing the light, top left */
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const up = nx + ny < 0 ? 1 : -1;
  const line = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(ax + dx, ay + dy);
    ctx.lineTo(ex + dx, ey + dy);
    ctx.stroke();
  };
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  /* its shadow on the cloth */
  ctx.strokeStyle = "rgba(70,48,20,0.32)";
  ctx.lineWidth = w * 1.08;
  line(w * 0.06, w * 0.16);
  /* the thread */
  ctx.strokeStyle = hex;
  ctx.lineWidth = w;
  line(0, 0);
  /* two strands laid side by side, the seam between them a shade down */
  ctx.strokeStyle = shade(hex, luma(hex) > 0.85 ? -0.16 : -0.3);
  ctx.lineWidth = w * 0.11;
  ctx.globalAlpha = alpha * 0.55;
  line(0, 0);
  /* and each catching the light along its top */
  ctx.strokeStyle = shade(hex, 0.45);
  ctx.lineWidth = w * 0.16;
  ctx.globalAlpha = alpha * 0.5;
  line(nx * w * 0.24 * up, ny * w * 0.24 * up);
  ctx.globalAlpha = alpha * 0.22;
  line(-nx * w * 0.2 * up, -ny * w * 0.2 * up);
  ctx.globalAlpha = 1;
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
  const i = y * N + x;
  const j = (k: number) => (rnd(i, k) - 0.5) * c * 0.07;
  const px = ox + x * c;
  const py = oy + y * c;
  const inset = c * 0.08;
  const w = c * 0.3;
  const hex = flosses[floss].hex;
  leg(ctx, px + inset + j(1), py + c - inset + j(2), px + c - inset + j(3), py + inset + j(4), Math.min(1, t * 2), hex, w, alpha);
  leg(ctx, px + inset + j(5), py + inset + j(6), px + c - inset + j(7), py + c - inset + j(8), Math.max(0, t * 2 - 1), hex, w, alpha);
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
      const fl = flosses[v];
      const px = ox + x * c;
      const py = oy + y * c;
      ctx.fillStyle = luma(fl.hex) > 0.9 ? "#f1f0ea" : shade(fl.hex, 0.45);
      ctx.fillRect(px, py, c, c);
      ctx.fillStyle = luma(fl.hex) > 0.62 ? "#3a352c" : shade(fl.hex, -0.35);
      ctx.fillText(fl.sym, px + c / 2, py + c / 2 + c * 0.03);
    }
  }

  const mid = N / 2;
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
  const cx = ox + mid * c;
  const cy = oy + mid * c;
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
