/** The rows as they are written on the sheet, top to bottom. */
export const ROWS = [
  "ABCDEFGHIJKLM",
  "NOPQRSTUVWXYZ",
  "abcdefghijklm",
  "nopqrstuvwxyz",
  "0123456789",
  ".,!?'\"-:;()&@/",
].map((r) => [...r]);

/** Every separate piece of ink, with its box and its pixels. */
export function pieces({ px, w, h }, cut) {
  const seen = new Uint8Array(w * h);
  const out = [];
  for (let i = 0; i < px.length; i++) {
    if (seen[i] || px[i] <= cut) continue;
    const stack = [i];
    const own = [];
    seen[i] = 1;
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (stack.length) {
      const p = stack.pop();
      own.push(p);
      const x = p % w;
      const y = (p - x) / w;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (!seen[q] && px[q] > cut) {
            seen[q] = 1;
            stack.push(q);
          }
        }
    }
    const edge = x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1;
    out.push({ x0, x1, y0, y1, px: own, edge });
  }
  /* The table past the paper touches the edge; dust is far smaller than a dot. */
  const areas = out.filter((p) => !p.edge).map((p) => p.px.length).sort((a, b) => b - a);
  const typical = areas[Math.min(areas.length - 1, 30)] ?? 0;
  return out.filter((p) => !p.edge && p.px.length > typical * 0.02);
}

/** Cut lines between rows, at the emptiest heights between the busiest. */
function rowCuts(ps, h, n) {
  const top = Math.min(...ps.map((p) => p.y0));
  const bottom = Math.max(...ps.map((p) => p.y1));
  const sum = new Float64Array(h + 1);
  /* Each piece counts once, by its middle and its height, so a wide M is not worth four commas. */
  const pitch = (bottom - top) / n;
  for (const p of ps) {
    const mid = (p.y0 + p.y1) / 2;
    const s = pitch * 0.16;
    for (let y = Math.max(0, Math.floor(mid - 3 * s)); y <= Math.min(h, mid + 3 * s); y++)
      sum[y] += Math.exp(-((y - mid) ** 2) / (2 * s * s));
  }
  /* n peaks at least half a row apart, then the lowest point between each two. */
  const order = [];
  for (let y = 1; y < h; y++) if (sum[y] >= sum[y - 1] && sum[y] > sum[y + 1]) order.push(y);
  order.sort((a, b) => sum[b] - sum[a]);
  const peaks = [];
  for (const y of order) if (peaks.length < n && peaks.every((q) => Math.abs(q - y) > pitch * 0.5)) peaks.push(y);
  if (peaks.length < n) throw new Error(`Found ${peaks.length} rows of writing, expected ${n}.`);
  peaks.sort((a, b) => a - b);
  return peaks.slice(1).map((b, i) => {
    let at = peaks[i];
    for (let y = peaks[i]; y <= b; y++) if (sum[y] < sum[at]) at = y;
    return at;
  });
}

const join = (a, b) => ({
  x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1),
  y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1),
  px: a.px.concat(b.px),
});

/**
 * The sheet as named characters. Pieces standing over one another are one
 * character; if a row still has too many, the closest two are joined until
 * it has the right number. Too few means two are touching, which only a
 * person can settle, so it says which row.
 */
export function characters(ink, cut, rows = ROWS) {
  const ps = pieces(ink, cut);
  const cuts = rowCuts(ps, ink.h, rows.length);
  const notes = [];
  const out = [];
  rows.forEach((names, r) => {
    const row = ps
      .filter((p) => {
        const m = (p.y0 + p.y1) / 2;
        return m > (cuts[r - 1] ?? -1) && m <= (cuts[r] ?? Infinity);
      })
      .sort((a, b) => a.x0 - b.x0);
    const chars = [];
    for (const p of row) {
      const last = chars[chars.length - 1];
      const over = last ? Math.min(last.x1, p.x1) - Math.max(last.x0, p.x0) : -1;
      if (last && over > 0.35 * Math.min(last.x1 - last.x0, p.x1 - p.x0)) chars[chars.length - 1] = join(last, p);
      else chars.push(p);
    }
    while (chars.length > names.length) {
      let k = 0;
      for (let i = 1; i < chars.length - 1; i++)
        if (chars[i + 1].x0 - chars[i].x1 < chars[k + 1].x0 - chars[k].x1) k = i;
      notes.push(`Row ${r + 1}: joined two marks near “${names[Math.min(k, names.length - 1)]}”.`);
      chars.splice(k, 2, join(chars[k], chars[k + 1]));
    }
    if (chars.length < names.length)
      throw new Error(`Row ${r + 1} has ${chars.length} characters, expected ${names.length} (${names.join(" ")}).`);
    chars.forEach((c, i) => out.push({ ...c, name: names[i], row: r }));
  });
  return { chars: out, notes };
}
