import { SEG, drawKoi, type KoiPose } from "@/components/hero/koiShape";
import { clamp, hash, makeField, rand, scales, MARKS, type Scene, type Stage } from "../stage";
import { markings } from "../school";

type Leaper = KoiPose & { size: number; vx: number; vy: number; wet: boolean; patches: number[] };
type Drop = { x: number; y: number; vx: number; vy: number };

const STAR = 1 + MARKS.indexOf("·");
const GLINT = 1 + MARKS.indexOf("+");

/**
 * The sea from the side, under a moon. The surface is a string: the
 * pointer plucks it and the wave runs out both ways. Every so often a
 * koi clears it, and a tap calls one up on the spot.
 */
export function tideScene(): Scene {
  const field = makeField();
  let h = new Float32Array(0); // how far the surface is pushed, per column
  let v = new Float32Array(0);
  let fish: Leaper[] = [];
  let drops: Drop[] = [];
  let next = 1.2;

  const swell = (s: Stage, x: number, t: number) =>
    s.H * 0.56 +
    Math.sin(x * 0.0065 - t * 0.7) * s.H * 0.035 +
    Math.sin(x * 0.017 + t * 0.95) * s.H * 0.018;
  const surface = (s: Stage, x: number, t: number) =>
    swell(s, x, t) - (h[clamp(Math.floor(x / s.cellW), 0, s.cols - 1)] ?? 0);

  const push = (s: Stage, x: number, r: number, amount: number) => {
    const c0 = Math.floor((x - r) / s.cellW);
    const c1 = Math.ceil((x + r) / s.cellW);
    for (let c = Math.max(0, c0); c <= Math.min(s.cols - 1, c1); c++) {
      const d = Math.abs(c * s.cellW - x) / r;
      if (d < 1) v[c] += amount * (1 - d * d);
    }
  };

  const splash = (s: Stage, x: number, y: number, k: number) => {
    push(s, x, 26, s.H * 0.9 * k);
    for (let i = 0; i < 9; i++) {
      drops.push({ x: x + rand(-8, 8), y: y - 4, vx: rand(-60, 60), vy: -rand(0.35, 0.8) * s.H * k });
    }
  };

  const leap = (s: Stage, x: number, y: number, way: number) => {
    const size = clamp(Math.min(s.W * 0.4, s.H * 0.55), 90, 230);
    const g = s.H * 2.1;
    // up from below, so the top of the arc is where it was asked for
    const from = s.H * 1.02;
    const vy = -Math.sqrt(2 * g * (from - clamp(y, s.H * 0.14, s.H * 0.4)));
    const vx = way * clamp(s.W * 0.2, 90, 230);
    const x0 = x + (vx * vy) / g;
    const ang = Math.atan2(vy, vx);
    fish.push({
      size,
      vx,
      vy,
      wet: true,
      phase: rand(0, 6),
      dart: 0.6,
      patches: [[2, 6, 10], [4, 5, 9], [1, 7, 8]][Math.floor(Math.random() * 3)],
      spine: Array.from({ length: SEG }, (_, i) => ({
        x: x0 - (Math.cos(ang) * size * i) / (SEG - 1),
        y: from - (Math.sin(ang) * size * i) / (SEG - 1),
      })),
    });
  };

  return {
    resize(s) {
      h = new Float32Array(s.cols);
      v = new Float32Array(s.cols);
      fish = [];
      drops = [];
    },
    press(s, x, y) {
      if (fish.length < 4) leap(s, x, y, x < s.W / 2 ? 1 : -1);
    },
    step(s, dt, t) {
      // the string: pulled toward its neighbours and toward level
      const sub = 3;
      const d = dt / sub;
      const stiff = 2600 / (s.cellW / 6);
      for (let n = 0; n < sub; n++) {
        for (let c = 0; c < s.cols; c++) {
          const l = h[Math.max(0, c - 1)];
          const r = h[Math.min(s.cols - 1, c + 1)];
          v[c] += ((l + r - 2 * h[c]) * stiff * 0.9 - h[c] * 9) * d;
          v[c] *= 1 - 0.9 * d;
        }
        for (let c = 0; c < s.cols; c++) h[c] = clamp(h[c] + v[c] * d, -s.H * 0.2, s.H * 0.24);
      }

      const p = s.pointer;
      if (p.on > 0.1 && Math.hypot(p.vx, p.vy) > 1) {
        const near = 1 - Math.abs(p.y - surface(s, p.x, t)) / (s.H * 0.4);
        if (near > 0) push(s, p.x, s.reach * 0.6, clamp(Math.hypot(p.vx, p.vy) * 14, 0, s.H * 1.6) * near * dt * 4);
      }

      next -= dt;
      if (next < 0 && fish.length < 2) {
        const way = Math.random() < 0.5 ? 1 : -1;
        leap(s, rand(0.15, 0.68) * s.W, s.H * rand(0.18, 0.34), way);
        next = rand(2.6, 5);
      }

      const g = s.H * 2.1;
      for (const f of fish) {
        const head = f.spine[0];
        f.vy += g * dt;
        head.x += f.vx * dt;
        head.y += f.vy * dt;
        f.phase += dt * 11;
        const gap = f.size / (SEG - 1);
        for (let i = 1; i < SEG; i++) {
          const a = f.spine[i - 1];
          const b = f.spine[i];
          const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          b.x = a.x + ((b.x - a.x) / len) * gap;
          b.y = a.y + ((b.y - a.y) / len) * gap;
        }
        const wet = head.y > surface(s, head.x, t);
        if (wet !== f.wet) splash(s, head.x, head.y, wet ? 0.8 : 0.5);
        f.wet = wet;
      }
      fish = fish.filter((f) => f.vy < 0 || f.spine[SEG - 1].y < s.H * 1.15);

      for (const q of drops) {
        q.vy += g * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
      }
      drops = drops.filter((q) => q.vy < 0 || q.y < surface(s, q.x, t));
    },
    paint(s, t) {
      const mx = s.W * 0.8;
      const my = s.H * 0.24;
      const mr = Math.min(s.H * 0.17, s.W * 0.11);

      for (let c = 0; c < s.cols; c++) {
        const x = (c + 0.5) * s.cellW;
        const top = surface(s, x, t);
        for (let r = 0; r < s.rows; r++) {
          const k = r * s.cols + c;
          const y = (r + 0.5) * s.cellH;
          const heat = s.heat[k];
          const n = hash(c, r);

          if (y < top - s.cellH * 0.5) {
            const d = Math.hypot(x - mx, y - my) / mr;
            if (d < 1) {
              // lit from the upper left, with two soft seas on it
              const seas =
                Math.max(0, 1 - Math.hypot(x - mx + mr * 0.25, y - my - mr * 0.1) / (mr * 0.42)) * 0.34 +
                Math.max(0, 1 - Math.hypot(x - mx - mr * 0.35, y - my + mr * 0.3) / (mr * 0.3)) * 0.3;
              const lit = 0.56 - ((x - mx) * 0.5 + (y - my) * 0.6) / mr / 3.4;
              s.tone[k] = clamp(lit - seas + heat * 0.4, 0.12, 0.95);
            } else if (n > 0.988) {
              s.tone[k] = 0.24 + 0.2 * Math.sin(t * 1.4 + n * 900);
              s.glyph[k] = s.tone[k] > 0.36 ? GLINT : STAR;
            } else if (heat > 0.25) {
              s.tone[k] = (heat - 0.2) * 0.3;
            }
            continue;
          }

          const deep = (y - top) / s.H;
          // the crest, then bands that loosen on the way down
          const band = Math.sin(y * 0.16 + Math.sin(x * 0.012 + t * 0.5) * 2.4 - t * 0.6) * 0.5 + 0.5;
          let tone = y - top < s.cellH * 0.7 ? 0.95 : Math.exp(-deep * 5.2) * (0.34 + band * 0.42);
          // the moon laid on the water, broken up by it
          const path = Math.abs(x - mx - Math.sin(y * 0.2 + t * 1.6) * mr * 0.3) / (mr * (0.7 + deep));
          if (path < 1 && deep > 0.02 && band > 0.35) tone = Math.max(tone, (1 - path) * 0.8);
          tone = Math.max(tone, heat * (0.6 + n * 0.3));
          s.tone[k] = tone < 0.09 ? ((r + c) % 2 ? 0 : 0.06) : tone;
        }
      }

      field.begin(s);
      for (const f of fish) drawKoi(field.ctx, f, f.size, markings(f.patches, f.size));
      field.read(s, (i, cover, blue) => {
        if (cover < 0.12) return;
        const c = i % s.cols;
        const y = (Math.floor(i / s.cols) + 0.5) * s.cellH;
        const under = y > surface(s, (c + 0.5) * s.cellW, t);
        s.tone[i] = under ? Math.max(s.tone[i], cover * 0.45) : scales(cover, i, s.cols);
        s.blue[i] = blue > 0.5 ? 1 : 0;
        s.glyph[i] = 0;
      });

      for (const q of drops) {
        const c = Math.floor(q.x / s.cellW);
        const r = Math.floor(q.y / s.cellH);
        if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) continue;
        s.tone[r * s.cols + c] = 0.8;
        s.glyph[r * s.cols + c] = STAR;
      }
    },
  };
}
