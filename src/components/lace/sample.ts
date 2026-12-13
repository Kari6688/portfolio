import type { Pt, Stroke } from "./engine";

/**
 * The doily on the wall: a few lines drawn once, the way a hand would
 * draw them, in doily units. Repeated eight times round it is a piece.
 */

const loop = (cx: number, cy: number, rx: number, ry: number, turn: number, n = 40): Pt[] => {
  const pts: Pt[] = [];
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return pts;
};

const wave = (n = 50): Pt[] => {
  const pts: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const t = -0.42 + 0.84 * u;
    const r = 0.6 + 0.07 * Math.sin(u * Math.PI * 3);
    pts.push([r * Math.cos(t), r * Math.sin(t)]);
  }
  return pts;
};

const spoke = (n = 30): Pt[] => {
  const pts: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const r = 0.5 + 0.38 * u;
    const t = 0.36 + 0.12 * Math.sin(u * Math.PI);
    pts.push([r * Math.cos(t), r * Math.sin(t)]);
  }
  return pts;
};

export const SAMPLE: Stroke[] = [
  { pts: loop(0.27, 0, 0.17, 0.065, 0), closed: true },
  { pts: wave(), closed: false },
  { pts: loop(0.8, 0, 0.07, 0.04, Math.PI / 2), closed: true },
  { pts: spoke(), closed: false },
  { pts: loop(0, 0, 0.07, 0.07, 0, 24), closed: true },
];
