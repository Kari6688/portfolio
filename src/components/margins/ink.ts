import { through } from "./pencil";
import type { Box, Note, Spot, Stroke } from "./types";

/**
 * Lines made by the reader's own hand.
 *
 * A stroke is kept as points around the words it was made on, each with
 * how hard it was pressed, and drawn as the outline of a line that swells
 * and thins. A finger or a mouse has no pressure, so its speed stands in.
 */

type P = [number, number];

/** How much of the width goes with the press. */
const GIVE = 0.45;

/** Points are x, y, press, with press from 0 to 1. */
export function outline(width: number, pts: number[]): string {
  const n = pts.length / 3;
  const half = (i: number) => {
    const ends = Math.min(1, 0.55 + 0.15 * Math.min(i, n - 1 - i));
    return (width / 2) * (1 + GIVE * (pts[i * 3 + 2] * 2 - 1)) * ends;
  };
  if (n === 1 || (n === 2 && Math.hypot(pts[3] - pts[0], pts[4] - pts[1]) < 0.5)) {
    const r = Math.max(width / 2, 0.8);
    return `M${(pts[0] - r).toFixed(1)} ${pts[1].toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  }
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1) * 3;
    const b = Math.min(n - 1, i + 1) * 3;
    const dx = pts[b] - pts[a];
    const dy = pts[b + 1] - pts[a + 1];
    const d = Math.hypot(dx, dy) || 1;
    const r = half(i);
    left.push([pts[i * 3] - (dy / d) * r, pts[i * 3 + 1] + (dx / d) * r]);
    right.push([pts[i * 3] + (dy / d) * r, pts[i * 3 + 1] - (dx / d) * r]);
  }
  return `${through(left)}${through(right.reverse()).replace("M", "L")}Z`;
}

export function boxOf(pts: number[]): Box {
  let [x, y, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pts.length; i += 3) {
    x = Math.min(x, pts[i]);
    r = Math.max(r, pts[i]);
    y = Math.min(y, pts[i + 1]);
    b = Math.max(b, pts[i + 1]);
  }
  return { x, y, w: r - x, h: b - y };
}

/** How far apart two boxes are, or nothing when they touch. */
export const apart = (a: Box, b: Box) =>
  Math.hypot(
    Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w),
    Math.max(0, a.y - b.y - b.h, b.y - a.y - a.h),
  );

/** The point on the page a note's strokes are measured from. */
export const origin = ({ at, lines }: Spot) =>
  at ?? { x: lines[0].x + lines[0].w / 2, y: lines[0].y + lines[0].h / 2 };

export const shift = (pts: number[], dx: number, dy: number) =>
  pts.map((v, i) => (i % 3 === 2 ? v : Math.round((v + (i % 3 ? dy : dx)) * 10) / 10));

/** A stroke is rubbed out whole, from anywhere along it. */
const under = (s: Stroke, x: number, y: number) => {
  const reach = 8 + s.width / 2;
  for (let i = 0; i < s.pts.length; i += 3) {
    const j = Math.min(i + 3, s.pts.length - 3);
    const [ax, ay, bx, by] = [s.pts[i], s.pts[i + 1], s.pts[j], s.pts[j + 1]];
    const l = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
    if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < reach) return true;
  }
  return false;
};

export function rubOut(notes: Note[], spots: Record<string, Spot>, x: number, y: number): Note[] {
  let changed = false;
  const left = notes.flatMap((note) => {
    const spot = spots[note.id];
    if (!note.ink || !spot?.shown) return [note];
    const o = origin(spot);
    const ink = note.ink.filter((s) => !under(s, x - o.x, y - o.y));
    if (ink.length === note.ink.length) return [note];
    changed = true;
    return ink.length ? [{ ...note, ink }] : [];
  });
  return changed ? left : notes;
}
