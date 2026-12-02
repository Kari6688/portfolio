/**
 * How much of a stamp's face reaches the paper.
 *
 * Rubber picks ink up unevenly and lays it down more unevenly still: the
 * felt leaves it thicker in some places than others, the hand leans, the
 * paper has a tooth. So a print is not the drawing at some opacity — it
 * is the drawing with holes in it, and the less ink there is, the more of
 * it is hole.
 *
 * That is what this makes: a grey mask, white where ink lands. Two scales
 * of noise for the felt and one for the paper's grain, plus a tilt, so one
 * side of every print is heavier than the other the way a stamp pressed
 * by hand always is. The same `ink` that sets how much lands sets where
 * the threshold sits — full ink clears it almost everywhere, a third of
 * that leaves blotches, a tenth leaves a ghost.
 */

const N = 256;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lattice(seed: number) {
  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

let canvas: HTMLCanvasElement | null = null;

export type Grain = {
  /** How much ink the press drives into the paper, 1 is a firm hand. */
  pressure: number;
  /** Size of the felt's blotches, in mask pixels. */
  blotch: number;
  /** How much the paper's tooth breaks the print up, 0–1. */
  grain: number;
  /** How much one side of a print outweighs the other, 0–1. */
  tilt: number;
  /** Edge of the threshold: low is crisp and dry, high is soft. */
  softness: number;
};

export const defaultGrain: Grain = {
  pressure: 1,
  blotch: 30,
  grain: 0.5,
  tilt: 0.33,
  softness: 0.13,
};

export function inkMask(ink: number, seed: number, g: Grain = defaultGrain): string {
  canvas ??= document.createElement("canvas");
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(N, N);
  const rnd = mulberry32(seed);
  const felt = lattice(seed);
  const pore = lattice(seed + 17);
  const grain = lattice(seed + 41);

  /* The lean: which way, and by how much. */
  const a = rnd() * Math.PI * 2;
  const gx = Math.cos(a);
  const gy = Math.sin(a);
  const tilt = g.tilt * (0.66 + rnd() * 0.66);
  const ox = rnd() * 50;
  const oy = rnd() * 50;

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = (x / N - 0.5) * 2;
      const v = (y / N - 0.5) * 2;
      const pressure = ink * g.pressure * (1 + tilt * (u * gx + v * gy));
      const n =
        0.55 * felt(ox + x / g.blotch, oy + y / g.blotch) +
        0.3 * pore(x / 9, y / 9) +
        0.3 * g.grain * grain(x / 2.2, y / 2.2);
      let alpha = smooth(0, g.softness, pressure * 1.32 - n - 0.06 + 0.15 * (0.5 - g.grain));
      /* Specks where the paper's tooth stood proud of the ink. */
      if (grain(x * 0.9 + 300, y * 0.9) > 1 - 0.14 * g.grain) alpha *= 0.25;
      const lum = Math.round(alpha * 255);
      const i = (y * N + x) * 4;
      img.data[i] = lum;
      img.data[i + 1] = lum;
      img.data[i + 2] = lum;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * What one press leaves on the rubber.
 *
 * Most of it. A freshly inked stamp gives the paper the bulk of what it
 * carries, so the second print has about a third to work with and the
 * third barely anything — which is the sequence anyone who has used one
 * at a station expects.
 */
export const afterPress = (ink: number, keep = 0.36) =>
  ink < 0.03 ? 0 : ink * keep;
