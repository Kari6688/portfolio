import { hash, MARKS, type Mark, type Rows, type Stage } from "./stage";

const mark = (m: Mark) => 1 + MARKS.indexOf(m);
const DOT = mark("·");
const PLUS = mark("+");
const BRIGHT = mark("*");

type Falling = { x: number; y: number; age: number };

/** How long one takes to fall, in seconds. */
const FALL = 1.1;

/**
 * A night sky, for wherever a photo has open sky in it. It only comes
 * out on dark paper: that is up to the scene. Most stars are a
 * dot; a few are bright enough to have arms. Now and then one falls, and
 * a tap on the sky brings one down.
 */
export function makeStars() {
  let falling: Falling[] = [];
  let next = 3;
  /* Where the stars are. It only changes with the grid, and working it out
     for every cell of every frame is most of what a night sky costs. */
  let out: { c: number; r: number; n: number; size: number }[] = [];
  let grid = "";

  const scatter = (s: Stage) => {
    const many = s.cfg.stars / 100;
    out = [];
    for (let r = 0; r < s.rows; r++) {
      // thinner toward the horizon, where the light still is, and fewer at
      // the very top, so the sky does not start at a line
      const down = r / s.rows;
      const chance = many * 0.05 * (1 - down * 0.9) * Math.min(1, 0.05 + down * 4);
      for (let c = 0; c < s.cols; c++) {
        const n = hash(c + 3, r + 11);
        if (n <= chance) out.push({ c, r, n, size: hash(c, r + 40) });
      }
    }
  };

  return {
    fall(x: number, y: number) {
      if (falling.length < 4) falling.push({ x, y, age: 0 });
    },

    step(s: Stage, dt: number) {
      for (const f of falling) f.age += dt;
      falling = falling.filter((f) => f.age < FALL);
      if (!s.cfg.shooting || !s.cfg.stars) return;
      next -= dt;
      if (next < 0) {
        this.fall((0.25 + Math.random() * 0.65) * s.W, (0.04 + Math.random() * 0.16) * s.H);
        next = 5 + Math.random() * 6;
      }
    },

    /** The rows a falling one passes through. */
    busy(s: Stage): Rows | null {
      if (!falling.length) return null;
      const drop = Math.min(s.W * 0.3, 340) * 0.42;
      const ys = falling.map((f) => f.y);
      return [Math.floor(Math.min(...ys) / s.cellH), Math.floor((Math.max(...ys) + drop) / s.cellH)];
    },

    paint(s: Stage, t: number, from: number, to: number, open: (cell: number) => boolean) {
      const put = (c: number, r: number, tone: number, glyph: number) => {
        if (c < 0 || r < from || c >= s.cols || r > to) return;
        const k = r * s.cols + c;
        if (!open(k) || tone <= s.tone[k]) return;
        s.tone[k] = tone;
        s.glyph[k] = glyph;
      };

      const now = [s.cols, s.rows, s.cfg.stars].join("/");
      if (now !== grid) {
        grid = now;
        scatter(s);
      }
      for (const { c, r, n, size } of out) {
        if (r < from - 1 || r > to + 1) continue;
        const flicker = Math.sin(t * (0.8 + size * 2.4) + n * 9000) * 0.5 * s.cfg.twinkle;
        const heat = s.heat[r * s.cols + c];
        if (size > 0.93) {
          put(c, r, Math.min(1, 0.85 + heat), BRIGHT);
          if (flicker > -0.15) {
            const arm = 0.4 + flicker * 0.4;
            put(c - 1, r, arm, DOT);
            put(c + 1, r, arm, DOT);
            put(c, r - 1, arm, DOT);
            put(c, r + 1, arm, DOT);
          }
        } else {
          const tone = (size > 0.66 ? 0.62 : 0.4) + flicker * 0.5 + heat * 0.4;
          if (tone > 0.08) put(c, r, Math.min(1, tone), size > 0.66 ? PLUS : DOT);
        }
      }

      for (const f of falling) {
        const go = 1 - Math.pow(1 - f.age / FALL, 2);
        const far = Math.min(s.W * 0.3, 340);
        const fade = 1 - Math.pow(f.age / FALL, 3);
        for (let i = 0; i < 26; i++) {
          const at = go - i * 0.018;
          if (at < 0) break;
          const c = Math.floor((f.x - at * far) / s.cellW);
          const r = Math.floor((f.y + at * far * 0.42) / s.cellH);
          put(c, r, Math.max(0.1, (1 - i / 26) * fade), i === 0 ? BRIGHT : i < 6 ? PLUS : DOT);
        }
      }
    },
  };
}
