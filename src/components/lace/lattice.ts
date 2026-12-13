/**
 * The pricking: where the pins go, and which threads run between them.
 *
 * Everything here is in doily units, the centre at 0,0 and the edge of
 * the lace at radius 1, so the same piece can be drawn at any size and
 * redrawn when the window changes.
 *
 * The ground is a torchon net laid out in rings, the way a round
 * pricking is: each ring has a few more pins than the one inside it, the
 * pins on alternate rings sit half a step round, and every pin is joined
 * to the two nearest on the ring outside it. That gives the diamond
 * mesh of a bobbin-lace ground, curved round the centre. The counts are
 * all multiples of the fold, so the net itself is as symmetric as the
 * drawing on it.
 */

export type Pin = {
  x: number;
  y: number;
  /** Ring, from 0 at the centre to `rings` at the edge. */
  ring: number;
  /** Where it lands when folded into the first wedge, for distance tests. */
  fx: number;
  fy: number;
};

export type Thread = {
  a: number;
  b: number;
  /** "net" is a twisted pair; "edge" is a scallop on the headside. */
  kind: "net" | "edge";
};

export type Pricking = {
  folds: number;
  rings: number;
  pins: Pin[];
  threads: Thread[];
  /** Threads that touch each pin, by pin index. */
  byPin: number[][];
};

/** How far apart the rings are, in doily units. */
export const RING_GAP = 0.052;

/**
 * Fold a point into the first wedge of a doily with `folds` mirrors.
 *
 * The wedge runs from angle 0 to π/folds. Folding both ends of a
 * distance into it gives the distance to the nearest of all the copies,
 * which is what lets a stroke be tested once rather than once per copy.
 */
export function fold(x: number, y: number, folds: number): [number, number] {
  const r = Math.hypot(x, y);
  if (r === 0) return [0, 0];
  const a = (Math.PI * 2) / folds;
  let t = Math.atan2(y, x) % a;
  if (t < 0) t += a;
  if (t > a / 2) t = a - t;
  return [r * Math.cos(t), r * Math.sin(t)];
}

/**
 * The 2 × folds ways of placing a copy: each rotation, plain and
 * mirrored. As [cos, sin, mirror] so a canvas can take them as a
 * transform.
 */
export function copies(folds: number): Array<[number, number, boolean]> {
  const out: Array<[number, number, boolean]> = [];
  for (let k = 0; k < folds; k++) {
    const t = (k * Math.PI * 2) / folds;
    out.push([Math.cos(t), Math.sin(t), false]);
    out.push([Math.cos(t), Math.sin(t), true]);
  }
  return out;
}

export function buildPricking(folds: number): Pricking {
  const rings = Math.floor(0.94 / RING_GAP);
  const pins: Pin[] = [];
  const ringStart: number[] = [];
  const ringCount: number[] = [];

  pins.push({ x: 0, y: 0, ring: 0, fx: 0, fy: 0 });
  ringStart.push(0);
  ringCount.push(1);

  for (let k = 1; k <= rings; k++) {
    /* About one mesh per ring-gap of circumference, rounded to the fold
       so every wedge has the same pins. The innermost rings are at
       least one pin per fold. */
    const per = Math.max(1, Math.round((Math.PI * 2 * k) / folds / 1.15));
    const count = per * folds;
    const off = k % 2 === 0 ? 0.5 : 0;
    ringStart.push(pins.length);
    ringCount.push(count);
    for (let j = 0; j < count; j++) {
      const t = ((j + off) / count) * Math.PI * 2;
      const r = k * RING_GAP;
      const x = r * Math.cos(t);
      const y = r * Math.sin(t);
      const [fx, fy] = fold(x, y, folds);
      pins.push({ x, y, ring: k, fx, fy });
    }
  }

  const threads: Thread[] = [];
  const seen = new Set<string>();
  const join = (a: number, b: number, kind: Thread["kind"]) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (a === b || seen.has(key)) return;
    seen.add(key);
    threads.push({ a, b, kind });
  };

  const angle = (i: number) => {
    const p = pins[i];
    return Math.atan2(p.y, p.x);
  };
  const wrap = (d: number) => {
    let v = d % (Math.PI * 2);
    if (v > Math.PI) v -= Math.PI * 2;
    if (v < -Math.PI) v += Math.PI * 2;
    return v;
  };

  /* The centre takes a thread to every pin of the first ring. */
  for (let j = 0; j < ringCount[1]; j++) join(0, ringStart[1] + j, "net");

  /* Every other pin: to the nearest pin either side of it on the ring
     outside. Then, so that no pin of the outer ring is left with one
     thread, each of those reaches back to its two nearest inside. */
  for (let k = 1; k < rings; k++) {
    const inner = ringStart[k];
    const outer = ringStart[k + 1];
    const nIn = ringCount[k];
    const nOut = ringCount[k + 1];
    const nearestTwo = (from: number, start: number, n: number) => {
      const ta = angle(from);
      let left = -1;
      let right = -1;
      let dl = Infinity;
      let dr = Infinity;
      for (let j = 0; j < n; j++) {
        const d = wrap(angle(start + j) - ta);
        if (d >= 0 && d < dl) {
          dl = d;
          left = start + j;
        }
        if (d < 0 && -d < dr) {
          dr = -d;
          right = start + j;
        }
      }
      return [left, right];
    };
    for (let j = 0; j < nIn; j++) {
      const [l, r] = nearestTwo(inner + j, outer, nOut);
      if (l >= 0) join(inner + j, l, "net");
      if (r >= 0) join(inner + j, r, "net");
    }
    for (let j = 0; j < nOut; j++) {
      const [l, r] = nearestTwo(outer + j, inner, nIn);
      if (l >= 0) join(outer + j, l, "net");
      if (r >= 0) join(outer + j, r, "net");
    }
  }

  /* The headside: a scallop between each pair of pins on the last ring. */
  const last = ringStart[rings];
  const nLast = ringCount[rings];
  for (let j = 0; j < nLast; j++) join(last + j, last + ((j + 1) % nLast), "edge");

  const byPin: number[][] = pins.map(() => []);
  threads.forEach((t, i) => {
    byPin[t.a].push(i);
    byPin[t.b].push(i);
  });

  return { folds, rings, pins, threads, byPin };
}

/** Even-odd point in polygon, in doily units. */
export function inside(x: number, y: number, poly: ReadonlyArray<readonly [number, number]>) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Is the point inside any copy of the polygon? */
export function insideAnyCopy(
  x: number,
  y: number,
  poly: ReadonlyArray<readonly [number, number]>,
  folds: number,
) {
  for (const [c, s, m] of copies(folds)) {
    /* The copy is p ↦ R(m ? M p : p). Undo it on the pin instead:
       rotate back, then mirror. */
    const px = c * x + s * y;
    let py = -s * x + c * y;
    if (m) py = -py;
    if (inside(px, py, poly)) return true;
  }
  return false;
}
