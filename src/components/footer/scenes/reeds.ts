import { clamp, hash, MARKS, type Mark, type Scene, type Stage } from "../stage";

type Reed = {
  x: number;
  tall: number; // px
  layer: 0 | 1 | 2; // back to front
  head: boolean; // a cattail
  lean: number; // px at the tip, from being pushed
  v: number;
  loose: number;
};
type Fly = { x: number; y: number; a: number; b: number };

const mark = (m: Mark) => 1 + MARKS.indexOf(m);
const UP = mark("|");
const RIGHT = mark("/");
const LEFT = mark("\\");
const TIP = mark("'");
const FLY = mark("*");
const EMBER = mark("·");

const TONES = [0.2, 0.5, 0.92];

/**
 * Reeds growing up from the bottom of the page. The wind crosses them in
 * gusts, the pointer parts them, and a tap flattens a circle that springs
 * back. Each stem is set in the stroke that matches its slant.
 */
export function reedScene(): Scene {
  let reeds: Reed[] = [];
  let flies: Fly[] = [];
  let gusts: { x: number; age: number }[] = [];

  const wind = (s: Stage, r: Reed, t: number) => {
    const gust = Math.sin(r.x * 0.0042 - t * 0.85) * 0.5 + 0.5;
    return (
      (gust * gust * 0.3 + Math.sin(t * 1.9 + r.x * 0.03 + r.loose * 6) * 0.035 + (r.loose - 0.5) * 0.16) *
      r.tall
    );
  };

  return {
    resize(s) {
      const n = Math.round(s.W / (s.cellW * 1.55));
      reeds = Array.from({ length: n }, (_, i) => {
        const a = hash(i, 1);
        const b = hash(i, 2);
        const layer = (a < 0.42 ? 0 : a < 0.76 ? 1 : 2) as Reed["layer"];
        const x = ((i + b) / n) * s.W;
        // a bank rather than a hedge: tall at the sides, low in the middle
        const u = x / s.W;
        const bank = 0.46 + 0.3 * Math.pow(Math.abs(u - 0.46) * 2, 1.5) + Math.sin(u * 17) * 0.07;
        const tall = s.H * bank * (0.45 + hash(i, 3) * 0.72);
        return {
          x,
          tall: Math.min(tall, s.H * 0.94),
          layer,
          head: layer > 0 && hash(i, 4) > 0.72 && tall > s.H * 0.35,
          lean: 0,
          v: 0,
          loose: hash(i, 5),
        };
      }).sort((p, q) => p.layer - q.layer);
      flies = Array.from({ length: Math.round(clamp(s.W / 130, 4, 12)) }, (_, i) => ({
        x: hash(i, 7) * s.W,
        y: (0.12 + hash(i, 8) * 0.5) * s.H,
        a: hash(i, 9) * 20,
        b: 0.4 + hash(i, 10) * 0.6,
      }));
    },
    press(_s, x) {
      gusts.push({ x, age: 0 });
    },
    step(s, dt) {
      const p = s.pointer;
      for (const g of gusts) g.age += dt;
      const R = s.reach * 1.5;
      for (const r of reeds) {
        let force = 0;
        const dx = r.x - p.x;
        if (p.on > 0.05 && Math.abs(dx) < R && p.y > s.H - r.tall * 1.1) {
          force += Math.sign(dx || 1) * (1 - Math.abs(dx) / R) * r.tall * 0.55 * p.on;
          force += clamp(p.vx * 1.2, -60, 60) * (1 - Math.abs(dx) / R);
        }
        for (const g of gusts) {
          // the push travels out, so the far ones go later
          const front = Math.abs(r.x - g.x) - g.age * s.W * 0.9;
          if (Math.abs(front) < s.W * 0.09) {
            force += Math.sign(r.x - g.x || 1) * r.tall * 0.95 * Math.max(0, 1 - g.age * 1.5);
          }
        }
        r.v += ((force - r.lean) * 46 - r.v * (4.4 + r.loose * 2)) * dt;
        r.lean = clamp(r.lean + r.v * dt, -r.tall * 0.8, r.tall * 0.8);
      }
      gusts = gusts.filter((g) => g.age < 0.7);
    },
    paint(s, t) {
      const put = (c: number, r: number, tone: number, glyph: number, blue = 0) => {
        if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return;
        const k = r * s.cols + c;
        s.tone[k] = Math.min(1, tone + s.heat[k] * 0.45);
        s.glyph[k] = glyph;
        s.blue[k] = blue;
      };

      for (const f of flies) {
        const glow = Math.sin(t * f.b * 2 + f.a) * 0.5 + 0.5;
        if (glow < 0.2) continue;
        const x = f.x + Math.sin(t * 0.3 * f.b + f.a) * 46 + Math.sin(t * 0.7 + f.a * 2) * 14;
        const y = f.y + Math.cos(t * 0.4 * f.b + f.a) * 24;
        put(Math.floor(x / s.cellW), Math.floor(y / s.cellH), glow > 0.5 ? 0.8 : 0.3, glow > 0.5 ? FLY : EMBER, 1);
      }

      for (const r of reeds) {
        const bend = clamp(wind(s, r, t) + r.lean, -r.tall * 0.85, r.tall * 0.85);
        // a stem that leans over is no longer than it was
        const tall = Math.sqrt(r.tall * r.tall - bend * bend * 0.8);
        const n = Math.max(2, Math.round(tall / s.cellH));
        const tone = TONES[r.layer];
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const x = r.x + bend * u * u;
          const c = Math.floor(x / s.cellW);
          const row = s.rows - 1 - i;
          const slant = (2 * bend * u) / n / s.cellW;
          const left = n - i;
          if (r.head && left >= 1 && left <= 5) {
            put(c, row, tone, 0);
            put(c + 1, row, tone, 0);
          } else if (left === 0 && !r.head) {
            put(c, row, tone, TIP);
          } else {
            put(c, row, tone, slant > 0.36 ? RIGHT : slant < -0.36 ? LEFT : UP);
          }
        }
      }
    },
  };
}
