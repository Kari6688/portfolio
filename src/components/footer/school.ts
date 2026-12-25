/**
 * Karima's koi, swimming along a strip rather than around a pond: they
 * cross the footer, leave by one side and come back in at the other.
 */
import { SEG, drawKoi, type KoiPose, type Pt } from "@/components/hero/koiShape";
import { clamp, rand, type Stage } from "./stage";

export type Swimmer = KoiPose & {
  size: number;
  speed: number;
  /** 1 swims right, -1 swims left. */
  way: 1 | -1;
  heading: number;
  wander: number;
  /** Which stretches of the spine carry a patch. */
  patches: number[];
};

const PATCHES = [
  [2, 6, 10],
  [4, 5, 9],
  [],
  [1, 7, 8],
  [3, 8, 11],
  [6],
];

const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The patches of a kohaku, in the site's blue. */
export const markings = (patches: number[], size: number) =>
  patches.length
    ? (ctx: CanvasRenderingContext2D, pts: Pt[]) => {
        ctx.fillStyle = "rgb(0,0,255)";
        for (const i of patches) {
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y, size * 0.105, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    : undefined;

export function makeSchool() {
  const fish: Swimmer[] = [];

  const length = (s: Stage) => clamp(Math.min(Math.max(s.W * 0.22, 175), s.H * 0.72), 90, 320);

  const spawn = (s: Stage, i: number, n: number): Swimmer => {
    const size = length(s) * [1, 0.82, 0.92, 0.72, 1.05, 0.78][i % 6];
    const way = i % 3 === 1 ? -1 : 1;
    const heading = way === 1 ? 0 : Math.PI;
    const x = ((i + 0.5) / n) * s.W;
    const y = s.H * [0.34, 0.7, 0.56, 0.26, 0.76, 0.46][i % 6];
    return {
      size,
      way,
      heading,
      speed: rand(0.2, 0.28) * size,
      wander: rand(0, 100),
      phase: rand(0, 6),
      dart: 0,
      patches: PATCHES[i % PATCHES.length],
      spine: Array.from({ length: SEG }, (_, j) => ({ x: x - (way * size * j) / (SEG - 1), y })),
    };
  };

  return {
    fish,

    resize(s: Stage) {
      fish.length = 0;
      this.fill(s);
    },

    fill(s: Stage) {
      const n = Math.max(2, Math.round(s.cfg.koi * clamp(s.W / 1300, 0.6, 1.4)));
      if (fish.length > n) fish.length = n;
      while (fish.length < n) fish.push(spawn(s, fish.length, n));
    },

    step(s: Stage, dt: number) {
      this.fill(s);
      for (const f of fish) {
        const head = f.spine[0];
        f.wander += dt * 0.5;
        // mostly along, with a slow rise and fall
        let slope = Math.sin(f.wander) * 0.45 + Math.sin(f.wander * 2.1 + 1) * 0.2;
        // back toward the middle before a back or a fin leaves the strip
        const off = (head.y / s.H - 0.5) * 2;
        slope -= off * Math.abs(off) * 1.1;
        for (const o of fish) {
          if (o === f) continue;
          const dx = o.spine[4].x - head.x;
          const dy = o.spine[4].y - head.y;
          const near = 1 - Math.hypot(dx, dy) / (f.size * 0.9);
          if (near > 0) slope -= Math.sign(dy || 1) * near * 1.3;
        }
        const want = Math.atan2(clamp(slope, -1.1, 1.1), f.way);
        f.heading += turnTo(f.heading, want) * Math.min(1, dt * (0.9 + f.dart * 3));

        const v = f.speed * (1 + f.dart * 4);
        head.x += Math.cos(f.heading) * v * dt;
        head.y = clamp(head.y + Math.sin(f.heading) * v * dt, s.H * 0.08, s.H * 0.92);
        f.dart *= Math.exp(-dt / 0.7);
        f.phase += dt * (3 + f.dart * 10);

        const gap = f.size / (SEG - 1);
        for (let i = 1; i < SEG; i++) {
          const a = f.spine[i - 1];
          const b = f.spine[i];
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          b.x = a.x + ((b.x - a.x) / d) * gap;
          b.y = a.y + ((b.y - a.y) / d) * gap;
        }

        // out one side, tail and all, and in at the other
        const past = f.size * 1.4;
        const tail = f.spine[SEG - 1];
        const shift =
          f.way === 1 && tail.x > s.W + past * 0.3
            ? -(s.W + past * 1.3)
            : f.way === -1 && tail.x < -past * 0.3
              ? s.W + past * 1.3
              : 0;
        if (shift) for (const p of f.spine) p.x += shift;

        // the wake: warm water off the tail, and a little off the shoulders
        s.warm(tail.x - Math.cos(f.heading) * f.size * 0.12, tail.y, f.size * 0.13, 0.42 + f.dart * 0.4);
        s.warm(f.spine[4].x, f.spine[4].y, f.size * 0.19, 0.26 + f.dart * 0.3);
      }
    },

    draw(ctx: CanvasRenderingContext2D) {
      for (const f of fish) drawKoi(ctx, f, f.size, markings(f.patches, f.size));
    },

    /** Anything close to the tap bolts, away from it. */
    startle(x: number, y: number) {
      for (const f of fish) {
        const near = Math.min(...f.spine.map((p) => Math.hypot(p.x - x, p.y - y)));
        if (near > f.size * 0.5) continue;
        f.dart = 1;
        f.way = f.spine[0].x >= x ? 1 : -1;
        f.heading += turnTo(f.heading, Math.atan2(f.spine[0].y - y, f.spine[0].x - x)) * 0.5;
      }
    },
  };
}
