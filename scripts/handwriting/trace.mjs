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
 * one pixel, and the easiest way over all of it. `joins`, for a letter in a
 * word, is where the one before leaves off and where the next begins, or
 * nothing for the second when it is the last.
 * Also gives the width of the pen.
 */
export function strokes({ px, w, h }, cut, joins) {
  const on = new Uint8Array(w * h);
  let area = 0;
  for (let i = 0; i < on.length; i++) if (px[i] > cut) { on[i] = 1; area++; }
  const ring = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
  /* Each separate mark, before thinning: a dot can thin away to nothing. */
  const marks = [];
  const mark = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || mark[i] >= 0) continue;
    const m = { n: 0, x: 0, y: 0, bone: [] };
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
  let bone = 0;
  on.forEach((v, i) => {
    if (!v) return;
    bone++;
    marks[mark[i]].bone.push(i);
  });
  const pen = Math.min(area / Math.max(1, bone), Math.sqrt(area) * 1.13);
  /* The body of a letter first, and what goes over it from left to right. */
  const body = marks.reduce((a, b) => (b.n > a.n ? b : a));
  marks.sort((a, b) => (b === body) - (a === body) || a.x / a.n - b.x / b.n);
  const lines = marks.flatMap((m) => {
    const edges = graph(m.bone, w, pen);
    if (edges.length) return route(edges, pen, m === body && joins);
    /* A dot thins away to nothing. */
    return [[[m.x / m.n - 0.5, m.y / m.n], [m.x / m.n + 0.5, m.y / m.n]]];
  });
  return { pen, lines: lines.map((l) => smooth(l, Math.max(1, Math.round(pen * 0.3)))) };
}

/** A line with the steps of its pixels taken out, and its ends left alone. */
function smooth(l, r) {
  return l.map((p, i) => {
    const k = Math.min(r, i, l.length - 1 - i);
    if (!k) return p;
    const some = l.slice(i - k, i + k + 1);
    return [0, 1].map((c) => some.reduce((s, q) => s + q[c], 0) / some.length);
  });
}

/**
 * A thinned mark as the lines between the places where it ends or parts.
 * Each is { a, b, pts }, from place a to place b.
 */
function graph(pixels, w, pen) {
  const set = new Set(pixels);
  const ring = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1];
  /* Not cornerwise where there is a way round by the side. */
  const near = (i) => ring.map((d) => i + d).filter((q) => {
    if (!set.has(q)) return false;
    const x = (q % w) - (i % w);
    return Math.abs(q - i) === 1 || Math.abs(q - i) === w || !(set.has(i + x) || set.has(q - x));
  });
  const at = (i) => [i % w, Math.floor(i / w)];
  const place = new Map();
  const spots = [];
  const found = (i) => {
    const stack = [i];
    const own = [];
    place.set(i, spots.length);
    while (stack.length) {
      const p = stack.pop();
      own.push(p);
      if (near(p).length > 2) for (const q of near(p)) if (!place.has(q) && near(q).length > 2) { place.set(q, spots.length); stack.push(q); }
    }
    spots.push([0, 1].map((c) => own.reduce((s, q) => s + at(q)[c], 0) / own.length));
  };
  for (const i of pixels) if (!place.has(i) && near(i).length !== 2) found(i);
  if (!spots.length && pixels.length > 2) found(pixels[0]);
  let edges = [];
  const done = new Set();
  for (const [i, a] of place)
    for (const first of near(i)) {
      if (place.get(first) === a || done.has(first)) continue;
      const pts = [spots[a]];
      let was = i;
      let now = first;
      while (!place.has(now)) {
        done.add(now);
        pts.push(at(now));
        const on = near(now).filter((q) => q !== was && !done.has(q) && !(pts.length === 2 && place.get(q) === a));
        if (!on.length) break;
        was = now;
        now = on.find((q) => place.has(q)) ?? on[0];
      }
      const b = place.get(now) ?? a;
      if (pts.length === 1 && a >= b) continue;
      edges.push({ a, b, pts: [...pts, spots[b]] });
    }
  const long = (e) => e.pts.slice(1).reduce((s, p, i) => s + len(sub(p, e.pts[i])), 0);
  const ends = (n) => edges.reduce((s, e) => s + (e.a === n) + (e.b === n), 0);
  for (;;) {
    /* Spurs, which are the thinning's and not the pen's. */
    const spur = edges
      .filter((e) => long(e) < pen * 0.75 && e.a !== e.b && Math.min(ends(e.a), ends(e.b)) === 1 && Math.max(ends(e.a), ends(e.b)) > 2)
      .sort((a, b) => long(a) - long(b))[0];
    if (spur) {
      edges = edges.filter((e) => e !== spur);
      continue;
    }
    /* Two strokes that cross thin to two forks side by side: one place. */
    const short = edges.find((e) => long(e) < pen * (e.a === e.b ? 2 : 0.9) && (e.a === e.b || Math.min(ends(e.a), ends(e.b)) > 2));
    if (short) {
      const { a, b } = short;
      edges = edges.filter((e) => e !== short);
      if (a === b) continue;
      const mid = [0, 1].map((c) => (spots[a][c] + spots[b][c]) / 2);
      spots[a] = mid;
      for (const e of edges) {
        const [from, to] = [e.a === a || e.a === b, e.b === a || e.b === b];
        if (from) { e.a = a; e.pts = [mid, ...e.pts.slice(1)]; }
        if (to) { e.b = a; e.pts = [...e.pts.slice(0, -1), mid]; }
      }
      continue;
    }
    /* Two lines that only meet each other are one. */
    const n = spots.findIndex((_, k) => ends(k) === 2 && !edges.some((e) => e.a === k && e.b === k));
    if (n < 0) break;
    const [e, f] = edges.filter((x) => x.a === n || x.b === n);
    const to = e.b === n ? e : { a: e.b, b: e.a, pts: [...e.pts].reverse() };
    const from = f.a === n ? f : { a: f.b, b: f.a, pts: [...f.pts].reverse() };
    edges = [...edges.filter((x) => x !== e && x !== f), { a: to.a, b: from.b, pts: [...to.pts, ...from.pts.slice(1)] }];
  }
  return edges.filter((e) => long(e) > 1);
}

/** Makes a place of the nearest point to `to`, if none is there already. */
function split(edges, to, pen) {
  let near = { far: Infinity };
  for (const e of edges)
    e.pts.forEach((p, i) => {
      const far = len(sub(p, to));
      if (far < near.far) near = { far, e, i };
    });
  const { e, i } = near;
  if ([e.pts[0], e.pts.at(-1)].some((p) => len(sub(p, e.pts[i])) < pen * 0.3)) return;
  const n = 1 + Math.max(...edges.flatMap((x) => [x.a, x.b]));
  edges.push({ a: n, b: e.b, pts: e.pts.slice(i) });
  e.b = n;
  e.pts = e.pts.slice(0, i + 1);
}

/**
 * The least trouble a pen can take to go over every line: it would sooner
 * go straight on than turn, sooner turn than go back over what is there,
 * and lifts only when that is shorter still.
 */
function route(edges, pen, joins) {
  if (joins) for (const to of joins) if (to) split(edges, to, pen);
  /* Only #, which is no one line anyway, has too many to weigh up. */
  if (edges.length > 12) return edges.map((e) => e.pts).sort((p, q) => p[0][0] - q[0][0]);
  const ways = edges.flatMap((e, k) => [
    { k, a: e.a, b: e.b, pts: e.pts },
    { k, a: e.b, b: e.a, pts: [...e.pts].reverse() },
  ]);
  const reach = Math.max(3, Math.round(pen * 0.8));
  for (const v of ways) {
    v.long = v.pts.slice(1).reduce((s, p, i) => s + len(sub(p, v.pts[i])), 0);
    v.out = unit(sub(v.pts[Math.min(reach, v.pts.length - 1)], v.pts[0]));
    v.in = unit(sub(v.pts.at(-1), v.pts.at(-1 - Math.min(reach, v.pts.length - 1))));
  }
  const all = 2 ** edges.length - 1;
  const xs = ways.map((v) => v.pts[0]);
  const east = Math.max(...xs.map((p) => p[0]));
  const start = (p) => (joins ? len(sub(p, joins[0])) * 8 : (p[1] + p[0] * 0.5) * 2);
  const finish = (p) => (!joins ? 0 : joins[1] ? len(sub(p, joins[1])) * 8 : (east - p[0]) * 8);

  /* Nearest first, over (the line just drawn, the lines drawn so far). */
  const best = new Map();
  const heap = [];
  const push = (cost, v, seen, from, lift) => {
    const key = v * (all + 1) + seen;
    if ((best.get(key)?.cost ?? Infinity) <= cost) return;
    best.set(key, { cost, from, lift });
    let i = heap.push([cost, key]) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let k = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[k][0]) k = c;
        if (k === i) break;
        [heap[i], heap[k]] = [heap[k], heap[i]];
        i = k;
      }
    }
    return top;
  };
  /* What is passed over on the left has to be gone back for. */
  const mid = edges.map((e) => e.pts.reduce((s, p) => s + p[0], 0) / e.pts.length);
  const passed = (k, seen) => mid.reduce((s, x, i) => s + (i === k || seen & (1 << i) ? 0 : Math.max(0, mid[k] - x) * 0.2), 0);
  const END = ways.length;
  ways.forEach((v, i) => push(start(v.pts[0]) + passed(v.k, 0), i, 1 << v.k, -1, true));
  let key;
  for (;;) {
    let cost;
    [cost, key] = pop();
    if (best.get(key).cost < cost) continue;
    const seen = key % (all + 1);
    const at = (key - seen) / (all + 1);
    if (at === END) break;
    const v = ways[at];
    if (seen === all) push(cost + finish(v.pts.at(-1)), END, all, key, false);
    ways.forEach((u, i) => {
      const again = seen & (1 << u.k) ? u.long * 1.2 : 0;
      const by = again ? 0 : passed(u.k, seen);
      if (u.a === v.b) {
        /* Turning back at the end of a line is what a pen does there. */
        const back = u.k === v.k && u.a !== u.b;
        const turn = back ? 0.3 : (1 - dot(v.in, u.out)) / 2;
        push(cost + again + by + turn * pen * 4, i, seen | (1 << u.k), key, false);
      } else if (!again) {
        /* Put down again, it goes on to the right if it can. */
        const against = Math.max(0, u.pts[0][0] - u.pts.at(-1)[0]);
        push(cost + by + against + pen * 5 + len(sub(u.pts[0], v.pts.at(-1))), i, seen | (1 << u.k), key, true);
      }
    });
  }
  const lines = [];
  for (key = best.get(key).from; key >= 0; ) {
    const { from, lift } = best.get(key);
    const v = ways[Math.floor(key / (all + 1))];
    lines[0] = [...v.pts, ...(lines[0] ?? []).slice(1)];
    if (lift && from >= 0) lines.unshift([]);
    key = from;
  }
  return lines;
}
