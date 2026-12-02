/**
 * A DialKit transition — an easing curve or a spring — as the two things
 * the library needs from it: a CSS timing function with its duration, for
 * the shelf's transitions, and a plain function of time, for the stack's
 * pull, which is driven frame by frame.
 *
 * A spring has no duration of its own, so it is run once here until it
 * settles; that is its duration, and the path it took on the way is the
 * curve, handed to CSS as `linear()` so an overshoot stays an overshoot.
 */
export type Curve = {
  ms: number;
  css: string;
  at: (u: number) => number;
};

type Config =
  | { type: "easing"; duration?: number; ease?: number[] }
  | {
      type: "spring";
      stiffness?: number;
      damping?: number;
      mass?: number;
      visualDuration?: number;
      bounce?: number;
    };

export function curve(c: unknown, fallback: Curve): Curve {
  const t = c as Config | undefined;
  if (t?.type === "easing" && t.ease?.length === 4) {
    const [x1, y1, x2, y2] = t.ease;
    return {
      ms: (t.duration ?? fallback.ms / 1000) * 1000,
      css: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
      at: bezier(x1, y1, x2, y2),
    };
  }
  if (t?.type === "spring") return spring(t);
  return fallback;
}

export function eased(
  seconds: number,
  ease: [number, number, number, number],
): Curve {
  return curve({ type: "easing", duration: seconds, ease }, null as never);
}

/* Motion's own reading of a spring: a visual duration and a bounce stand
   for a stiffness and a damping at unit mass; otherwise the three are
   given. */
function spring(t: Extract<Config, { type: "spring" }>): Curve {
  let k = t.stiffness ?? 100;
  let c = t.damping ?? 10;
  let m = t.mass ?? 1;
  if (t.visualDuration !== undefined) {
    const root = (2 * Math.PI) / (t.visualDuration * 1.2);
    k = root * root;
    c = 2 * Math.min(1, Math.max(0.05, 1 - (t.bounce ?? 0.25))) * Math.sqrt(k);
    m = 1;
  }

  const dt = 1 / 240;
  let x = 0;
  let v = 0;
  let time = 0;
  const path: number[] = [0];
  /* Until it is still and home, or four seconds, whichever comes first. */
  while (time < 4) {
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt;
    x += v * dt;
    time += dt;
    path.push(x);
    if (Math.abs(1 - x) < 0.0005 && Math.abs(v) < 0.005) break;
  }
  path[path.length - 1] = 1;

  const at = (u: number) => {
    const p = Math.min(1, Math.max(0, u)) * (path.length - 1);
    const i = Math.floor(p);
    const f = p - i;
    return i >= path.length - 1 ? 1 : path[i] * (1 - f) + path[i + 1] * f;
  };
  const steps = 48;
  const stops = Array.from({ length: steps + 1 }, (_, n) =>
    at(n / steps).toFixed(4),
  );
  return {
    ms: Math.round(time * 1000),
    css: `linear(${stops.join(", ")})`,
    at,
  };
}

/* A CSS cubic-bezier as a function of time. Newton's method on x, then y
   at that t — the same curve the dial draws. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const e = sx(t) - x;
      const d = dx(t);
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
