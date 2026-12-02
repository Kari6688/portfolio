/*
  The card's way in and out, as numbers the Web Animations API takes.

  DialKit's transition control hands back either an easing (a duration
  and a bezier) or a spring (stiffness, damping, mass — or the friendlier
  visual duration and bounce). WAAPI has no spring, so a spring is solved
  here and written out as a CSS linear() curve: the same motion, sampled,
  with the duration it actually takes to settle.
*/

export type Transition =
  | { type: "easing"; duration: number; ease: [number, number, number, number] }
  | {
      type: "spring";
      stiffness?: number;
      damping?: number;
      mass?: number;
      visualDuration?: number;
      bounce?: number;
    };

export type Timing = { duration: number; easing: string };

/** A spring's stiffness and damping, from whichever form it came in. */
function springParams(s: Extract<Transition, { type: "spring" }>) {
  const mass = s.mass ?? 1;
  if (s.visualDuration !== undefined) {
    /* The same conversion Motion uses, so a spring tuned here means the
       same thing as one tuned anywhere else on the site. */
    const k = Math.pow((2 * Math.PI) / (s.visualDuration * 1.2), 2);
    const ratio = Math.min(1, Math.max(0.05, 1 - (s.bounce ?? 0)));
    return { k, c: 2 * ratio * Math.sqrt(k), m: 1 };
  }
  return { k: s.stiffness ?? 300, c: s.damping ?? 26, m: mass };
}

/** Solves a spring from 0 to 1 and samples it as a linear() easing. */
function springTiming(s: Extract<Transition, { type: "spring" }>): Timing {
  const { k, c, m } = springParams(s);
  const dt = 1 / 240;
  let x = 1;
  let v = 0;
  let t = 0;
  const samples: number[] = [0];
  /* Integrated rather than closed-form, so any damping works the same
     way; settled once it is within a thousandth and barely moving. */
  while (t < 4) {
    for (let i = 0; i < 4; i++) {
      const a = (-k * x - c * v) / m;
      v += a * dt;
      x += v * dt;
      t += dt;
    }
    samples.push(1 - x);
    if (Math.abs(x) < 0.001 && Math.abs(v) < 0.01) break;
  }
  samples[samples.length - 1] = 1;
  const pts = samples.map((p) => Number(p.toFixed(4))).join(", ");
  return { duration: Math.round(t * 1000), easing: `linear(${pts})` };
}

export function timing(tr: Transition, speed = 1): Timing {
  const base: Timing =
    tr.type === "spring"
      ? springTiming(tr)
      : {
          duration: Math.round(tr.duration * 1000),
          easing: `cubic-bezier(${tr.ease.join(", ")})`,
        };
  return { ...base, duration: Math.max(1, base.duration / Math.max(0.05, speed)) };
}

export type Match = "width" | "height" | "contain" | "cover" | "stretch";

/**
 * The transform that puts a box laid out at `from` over `to`, and the
 * corner radius it needs on the way so the corners read as `corner`
 * pixels on screen rather than being scaled with everything else.
 */
export function over(
  to: DOMRect,
  from: DOMRect,
  match: Match,
  corner: number | null,
) {
  const w = to.width / from.width;
  const h = to.height / from.height;
  let sx = w;
  let sy = h;
  if (match === "width") sy = sx = w;
  else if (match === "height") sx = sy = h;
  else if (match === "contain") sx = sy = Math.min(w, h);
  else if (match === "cover") sx = sy = Math.max(w, h);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  return {
    transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
    radius:
      corner === null ? undefined : `${corner / sx}px / ${corner / sy}px`,
  };
}
