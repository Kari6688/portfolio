/** One character on its own: only its own ink, with a clear border. */
export function crop(ink, c, cut) {
  const pad = 3;
  const w = c.x1 - c.x0 + 1 + pad * 2;
  const h = c.y1 - c.y0 + 1 + pad * 2;
  const px = new Uint8Array(w * h);
  /* Its own pixels and the soft edge round them, never a neighbour's. */
  for (const p of c.px) {
    const x = (p % ink.w) - c.x0 + pad;
    const y = Math.floor(p / ink.w) - c.y0 + pad;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const q = p + dy * ink.w + dx;
        const v = ink.px[q] ?? 0;
        const own = dx === 0 && dy === 0;
        if (own || v <= cut) px[(y + dy) * w + x + dx] = v;
      }
  }
  return { px, w, h, ox: c.x0 - pad, oy: c.y0 - pad };
}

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
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };

/** A loop with the photo's grain smoothed out, evenly spaced. */
function even(loop, gap) {
  const total = loop.reduce((s, p, i) => s + len(sub(loop[(i + 1) % loop.length], p)), 0);
  const n = Math.max(12, Math.round(total / gap));
  const out = [];
  let i = 0;
  let done = 0;
  for (let k = 0; k < n; k++) {
    const want = (k / n) * total;
    let l = len(sub(loop[(i + 1) % loop.length], loop[i]));
    while (done + l < want && i < loop.length - 1) {
      done += l;
      i++;
      l = len(sub(loop[(i + 1) % loop.length], loop[i]));
    }
    const t = l ? (want - done) / l : 0;
    out.push(add(loop[i], mul(sub(loop[(i + 1) % loop.length], loop[i]), t)));
  }
  let s = out;
  for (let pass = 0; pass < 2; pass++)
    s = s.map((p, j) => add(mul(p, 0.5), mul(add(s[(j + n - 1) % n], s[(j + 1) % n]), 0.25)));
  return s;
}

/* Schneider's curve fitting: as few cubics as hold the line to `err`. */
function fit(pts, t1, t2, err, out) {
  const n = pts.length;
  if (n === 2) {
    const d = len(sub(pts[1], pts[0])) / 3;
    out.push([pts[0], add(pts[0], mul(t1, d)), add(pts[1], mul(t2, d)), pts[1]]);
    return;
  }
  const u = [0];
  for (let i = 1; i < n; i++) u.push(u[i - 1] + len(sub(pts[i], pts[i - 1])));
  for (let i = 1; i < n; i++) u[i] /= u[n - 1] || 1;
  let split = 0;
  for (let round = 0; round < 4; round++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    const a = pts[0], d = pts[n - 1];
    for (let i = 0; i < n; i++) {
      const t = u[i], s = 1 - t;
      const b1 = 3 * t * s * s, b2 = 3 * t * t * s;
      const p1 = mul(t1, b1), p2 = mul(t2, b2);
      const r = sub(pts[i], add(mul(a, s * s * s + b1), mul(d, t * t * t + b2)));
      c00 += dot(p1, p1); c01 += dot(p1, p2); c11 += dot(p2, p2);
      x0 += dot(p1, r); x1 += dot(p2, r);
    }
    const det = c00 * c11 - c01 * c01;
    const chord = len(sub(d, a));
    let l1 = det ? (x0 * c11 - x1 * c01) / det : 0;
    let l2 = det ? (c00 * x1 - c01 * x0) / det : 0;
    if (l1 < chord * 1e-3 || l2 < chord * 1e-3) l1 = l2 = chord / 3;
    const q = [a, add(a, mul(t1, l1)), add(d, mul(t2, l2)), d];
    let worst = 0;
    split = n >> 1;
    for (let i = 1; i < n - 1; i++) {
      const t = u[i], s = 1 - t;
      const p = [0, 1].map((k) => s ** 3 * q[0][k] + 3 * s * s * t * q[1][k] + 3 * s * t * t * q[2][k] + t ** 3 * q[3][k]);
      const e = sub(p, pts[i]);
      const m = dot(e, e);
      if (m > worst) { worst = m; split = i; }
      const d1 = [0, 1].map((k) => 3 * (s * s * (q[1][k] - q[0][k]) + 2 * s * t * (q[2][k] - q[1][k]) + t * t * (q[3][k] - q[2][k])));
      const d2 = [0, 1].map((k) => 6 * (s * (q[2][k] - 2 * q[1][k] + q[0][k]) + t * (q[3][k] - 2 * q[2][k] + q[1][k])));
      const den = dot(d1, d1) + dot(e, d2);
      if (den) u[i] = Math.min(1, Math.max(0, t - dot(e, d1) / den));
    }
    if (worst < err * err) { out.push(q); return; }
    if (worst > 16 * err * err) break;
  }
  const mid = unit(sub(pts[split - 1], pts[split + 1]));
  fit(pts.slice(0, split + 1), t1, mid, err, out);
  fit(pts.slice(split), mul(mid, -1), t2, err, out);
}

/** A loop as cubics: corners stay corners, everything between is a curve. */
export function curves(loop, { gap = 1.5, err = 0.7 } = {}) {
  const p = even(loop, gap);
  const n = p.length;
  const reach = 3;
  const turn = p.map((q, i) => dot(unit(sub(q, p[(i + n - reach) % n])), unit(sub(p[(i + reach) % n], q))));
  let marks = turn
    .map((v, i) => i)
    .filter((i) => turn[i] < 0.55 && [-3, -2, -1, 1, 2, 3].every((k) => turn[i] <= turn[(i + k + n) % n]));
  const smooth = marks.length === 0;
  if (smooth) marks = [0];
  const out = [];
  marks.forEach((m, k) => {
    const to = marks[(k + 1) % marks.length];
    const run = [];
    for (let i = m; ; i = (i + 1) % n) {
      run.push(p[i]);
      if (i === to && run.length > 1) break;
    }
    const e = Math.min(2, run.length - 1);
    const t1 = smooth ? unit(sub(p[1], p[n - 1])) : unit(sub(run[e], run[0]));
    const t2 = smooth ? mul(t1, -1) : unit(sub(run[run.length - 1 - e], run[run.length - 1]));
    fit(run, t1, t2, err, out);
  });
  return out;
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
