/* A seeded random, so a pond laid out at the same size comes out the
   same every time. */
export function rng(seed: number) {
  let s = Math.floor(Math.abs(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export type Rand = () => number;

export const range = (R: Rand, a: number, b: number) => a + (b - a) * R();

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * A blob with a wavering edge: the shape of a patch of colour on a
 * koi, a stone, a spot of rot on a leaf. A few harmonics on a circle,
 * each with its own phase.
 */
export function blob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  R: Rand,
  wobble = 0.22,
  rot = 0,
) {
  const h = [2, 3, 5, 7].map((k) => ({ k, a: (R() * wobble) / Math.sqrt(k - 1), p: R() * Math.PI * 2 }));
  const n = 40;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    let r = 1;
    for (const q of h) r += q.a * Math.sin(q.k * t + q.p);
    const x = Math.cos(t) * rx * r;
    const y = Math.sin(t) * ry * r;
    const px = cx + x * c - y * s;
    const py = cy + x * s + y * c;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
