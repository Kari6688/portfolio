/**
 * The edge of the ink, found between pixels rather than along them.
 * Marching squares, with the ink always on the same side, so a counter
 * runs the other way from the shape it is in.
 */
export function contours({ px, w, h }, cut) {
  const at = (x, y) => px[y * w + x];
  const next = new Map();
  const key = (e) => `${e[0]},${e[1]}`;
  const cross = (x0, y0, x1, y1) => {
    const a = at(x0, y0);
    const b = at(x1, y1);
    const t = (cut + 0.5 - a) / (b - a);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const tl = at(x, y) > cut, tr = at(x + 1, y) > cut;
      const br = at(x + 1, y + 1) > cut, bl = at(x, y + 1) > cut;
      const n = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (n === 0 || n === 15) continue;
      const T = () => cross(x, y, x + 1, y), B = () => cross(x, y + 1, x + 1, y + 1);
      const L = () => cross(x, y, x, y + 1), R = () => cross(x + 1, y, x + 1, y + 1);
      const segs = {
        1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 5: [[L, T], [R, B]], 6: [[B, T]], 7: [[L, T]],
        8: [[T, L]], 9: [[T, B]], 10: [[T, R], [B, L]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]],
      }[n];
      for (const [a, b] of segs) {
        const p = a();
        next.set(key(p), [p, b()]);
      }
    }
  const loops = [];
  while (next.size) {
    const [first] = next.keys();
    const loop = [];
    let k = first;
    while (next.has(k)) {
      const [p, q] = next.get(k);
      next.delete(k);
      loop.push(p);
      k = key(q);
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

/** A closed loop with only the points it needs, to within `far`. */
export function simplify(loop, far) {
  const keep = new Uint8Array(loop.length);
  const half = loop.reduce((k, p, i) => (len(sub(p, loop[0])) > len(sub(loop[k], loop[0])) ? i : k), 0);
  keep[0] = keep[half] = 1;
  const jobs = [[0, half], [half, loop.length]];
  while (jobs.length) {
    const [a, b] = jobs.pop();
    const p = loop[a];
    const d = unit(sub(loop[b % loop.length], p));
    let worst = far;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const v = sub(loop[i], p);
      const off = Math.abs(v[0] * d[1] - v[1] * d[0]);
      if (off > worst) {
        worst = off;
        at = i;
      }
    }
    if (at > 0) {
      keep[at] = 1;
      jobs.push([a, at], [at, b]);
    }
  }
  return loop.filter((_, i) => keep[i]);
}

/**
 * The line the pen took, near enough to write it back: the ink thinned to
 * one pixel and walked from its ends, going straight on wherever two
 * strokes meet. Also gives the width of the pen.
 */
export function strokes({ px, w, h }, cut) {
  const on = new Uint8Array(w * h);
  let area = 0;
  for (let i = 0; i < on.length; i++) if (px[i] > cut) { on[i] = 1; area++; }
  const ring = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
  /* Each separate mark, before thinning: a dot can thin away to nothing. */
  const marks = [];
  const mark = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || mark[i] >= 0) continue;
    const m = { n: 0, x: 0, y: 0, walked: false };
    const stack = [i];
    mark[i] = marks.length;
    while (stack.length) {
      const p = stack.pop();
      m.n++;
      m.x += p % w;
      m.y += Math.floor(p / w);
      for (const d of ring) if (on[p + d] && mark[p + d] < 0) { mark[p + d] = marks.length; stack.push(p + d); }
    }
    marks.push(m);
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const odd of [0, 1]) {
      const gone = [];
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (!on[i]) continue;
          const v = ring.map((d) => on[i + d]);
          const b = v.reduce((a, c) => a + c, 0);
          if (b < 2 || b > 6) continue;
          let a = 0;
          for (let k = 0; k < 8; k++) if (!v[k] && v[(k + 1) % 8]) a++;
          if (a !== 1) continue;
          const [N, , E, , S, , W] = v;
          if (odd ? (N && E && W) || (N && S && W) : (N && E && S) || (E && S && W)) continue;
          gone.push(i);
        }
      for (const i of gone) on[i] = 0;
      if (gone.length) changed = true;
    }
  }
  const left = new Set();
  on.forEach((v, i) => v && left.add(i));
  const bone = left.size;
  const pen = Math.min(area / Math.max(1, bone), Math.sqrt(area) * 1.13);
  const all = new Set(left);
  const near = (i, set) => ring.map((d) => i + d).filter((q) => set.has(q));
  const lines = [];
  while (left.size) {
    let ends = [...left].filter((i) => near(i, all).length <= 1);
    if (!ends.length) ends = [...left];
    /* Topmost first, and the left one of two at much the same height. */
    const start = ends.reduce((a, b) => (Math.floor(b / w) + (b % w) * 0.5 < Math.floor(a / w) + (a % w) * 0.5 ? b : a));
    const line = [start];
    left.delete(start);
    for (let i = start; ; ) {
      const back = line[Math.max(0, line.length - 7)];
      const dir = [(i % w) - (back % w), Math.floor(i / w) - Math.floor(back / w)];
      let options = near(i, left);
      /* Stopped at a crossing already walked: step over it. */
      if (!options.length && line.length > 2) {
        const r = Math.ceil(pen * 0.6);
        options = [...left].filter((q) => {
          const v = [(q % w) - (i % w), Math.floor(q / w) - Math.floor(i / w)];
          return len(v) <= r && dot(unit(v), unit(dir)) > 0.8;
        });
      }
      if (!options.length) break;
      const score = (q) => dot(unit([(q % w) - (i % w), Math.floor(q / w) - Math.floor(i / w)]), unit(dir));
      i = options.reduce((a, b) => (score(b) > score(a) ? b : a));
      line.push(i);
      left.delete(i);
    }
    lines.push(line.map((i) => [i % w, Math.floor(i / w)]));
  }
  /* Spurs are shorter than the pen is wide; a mark with nothing left is a dot. */
  const kept = lines.filter((l) => l.length > pen * 0.7);
  for (const l of kept) marks[mark[l[0][1] * w + l[0][0]]].walked = true;
  const step = Math.max(2, Math.round(pen * 0.7));
  const out = kept.map((l) => l.filter((_, i) => i % step === 0 || i === l.length - 1));
  for (const m of marks) if (!m.walked) out.push([[m.x / m.n - 0.5, m.y / m.n], [m.x / m.n + 0.5, m.y / m.n]]);
  return { pen, lines: out };
}
