import type { Box, Mark, Spot } from "./types";

/**
 * Marks made by a hand.
 *
 * Every wobble comes from the note's own id, so a line is a little off in
 * the same way each time it is drawn and never shivers when the page is
 * measured again.
 */
function wobbler(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (by: number) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h ^= h >>> 13;
    return (((h >>> 0) % 1000) / 500 - 1) * by;
  };
}

type P = [number, number];
const n = (v: number) => v.toFixed(1);

/** A smooth line through points. */
export function through(pts: P[]) {
  if (!pts.length) return "";
  if (pts.length === 1) return `M${n(pts[0][0])} ${n(pts[0][1])}h.1`;
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    d += `Q${n(x)} ${n(y)} ${n((x + pts[i + 1][0]) / 2)} ${n((y + pts[i + 1][1]) / 2)}`;
  }
  const end = pts[pts.length - 1];
  return `${d}L${n(end[0])} ${n(end[1])}`;
}

/** Round the words, or a spot, and a little past where it began. */
function loop(b: Box, w: (by: number) => number, square: number) {
  const rx = b.w / 2;
  const ry = b.h / 2;
  const cx = b.x + rx;
  const cy = b.y + ry;
  const start = -2.2;
  const steps = 26;
  const pts: P[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + t * (Math.PI * 2 + 0.45);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const drift = 1 + (t - 0.5) * 0.08;
    pts.push([
      cx + Math.sign(c) * Math.abs(c) ** (2 / square) * rx * drift + w(0.9),
      cy + Math.sign(s) * Math.abs(s) ** (2 / square) * ry * drift + w(0.9),
    ]);
  }
  return through(pts);
}

export function drawMark(id: string, mark: Mark, spot: Spot): string[] {
  const w = wobbler(id);
  const { lines } = spot;
  if (spot.at) return [loop(lines[0], w, 2)];

  if (mark === "underline")
    return lines.map((l) => {
      const steps = Math.max(2, Math.round(l.w / 45));
      const y = l.y + l.h - 1;
      return through(
        Array.from({ length: steps + 1 }, (_, i): P => [
          l.x - 1 + ((l.w + 2) * i) / steps,
          y + w(1.3),
        ]),
      );
    });

  const x = Math.min(...lines.map((l) => l.x));
  const y = Math.min(...lines.map((l) => l.y));
  const right = Math.max(...lines.map((l) => l.x + l.w));
  const bottom = Math.max(...lines.map((l) => l.y + l.h));

  if (mark === "bracket") {
    const left = x - 11;
    return [
      through([
        [left + 7 + w(1), y + 1 + w(1)],
        [left + 1, y + 2],
        [left + w(1), y + 6],
        [left + w(1.2), (y + bottom) / 2],
        [left + w(1), bottom - 5],
        [left + 1, bottom - 1],
        [left + 8 + w(1), bottom + w(1)],
      ]),
    ];
  }

  /* Words that break over a line, end of one and start of the next, are
     ringed in two pieces rather than with everything between them. */
  const [a, b] = lines;
  if (lines.length === 2 && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) < Math.min(a.w, b.w) / 2)
    return lines.map((l) => loop({ x: l.x - 7, y: l.y - 3, w: l.w + 14, h: l.h + 6 }, w, 3));

  return [
    loop(
      { x: x - 9, y: y - 4, w: right - x + 18, h: bottom - y + 8 },
      w,
      lines.length > 1 ? 7 : 3,
    ),
  ];
}
