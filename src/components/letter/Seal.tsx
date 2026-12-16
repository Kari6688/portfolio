import { useId, type ReactNode } from "react";
import { WAXES, type Motif, type Wax } from "./code";

/* A repeatable wobble, so the same seed is the same blob on both ends. */
const rand = (seed: number) => {
  let s = Math.floor(seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

/**
 * The edge of a pour of wax: round where it was poured, lumpy where it
 * ran. Three slow waves around the circle plus a little grit, closed
 * with curves through the midpoints so it never has a corner.
 */
function blob(r: number, seed: number) {
  const rnd = rand(seed);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const N = 60;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const k =
      1 +
      0.055 * Math.sin(3 * t + ph[0]) +
      0.04 * Math.sin(5 * t + ph[1]) +
      0.025 * Math.sin(11 * t + ph[2]) +
      (rnd() - 0.5) * 0.012;
    pts.push([Math.cos(t) * r * k, Math.sin(t) * r * k]);
  }
  const mid = (a: [number, number], b: [number, number]) =>
    `${((a[0] + b[0]) / 2).toFixed(2)},${((a[1] + b[1]) / 2).toFixed(2)}`;
  let d = `M${mid(pts[N - 1], pts[0])}`;
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    d += ` Q${p[0].toFixed(2)},${p[1].toFixed(2)} ${mid(p, pts[(i + 1) % N])}`;
  }
  return d + "Z";
}

/* The line the seal breaks along, top to bottom, never straight. */
function crack(r: number, seed: number) {
  const rnd = rand(seed + 7);
  const pts: [number, number][] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const y = -r - 6 + ((2 * r + 12) * i) / steps;
    const x = i === 0 || i === steps ? (rnd() - 0.5) * 6 : (rnd() - 0.5) * 14;
    pts.push([x, y]);
  }
  return pts;
}

const star = (() => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 8.5 : 20;
    const t = (i / 10) * Math.PI * 2 - Math.PI / 2;
    d += `${i ? "L" : "M"}${(Math.cos(t) * r).toFixed(2)},${(Math.sin(t) * r).toFixed(2)}`;
  }
  return d + "Z";
})();

const flake = (() => {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const p = (a: number, b: number) => `${(a * c - b * s).toFixed(2)},${(a * s + b * c).toFixed(2)}`;
    d += `M${p(0, 0)}L${p(20, 0)}M${p(10, 0)}L${p(15, 5)}M${p(10, 0)}L${p(15, -5)}M${p(5, 0)}L${p(8, 3)}M${p(5, 0)}L${p(8, -3)}`;
  }
  return d;
})();

/* A holly leaf, stem at the origin, running left: a point at each lobe. */
const LEAF =
  "M0,0 L-3.5,-3.6 -6.5,-3 -8.5,-7 -11.5,-5 -14.5,-8.2 -16.5,-5 -20.5,-5.8 -23,0 -20.5,5.8 -16.5,5 -14.5,8.2 -11.5,5 -8.5,7 -6.5,3 -3.5,3.6Z";

export function MotifArt({ motif, initial }: { motif: Motif; initial: string }): ReactNode {
  switch (motif) {
    case "star":
      return <path d={star} />;
    case "snowflake":
      return <path d={flake} fill="none" strokeWidth={2.6} strokeLinecap="round" />;
    case "initial":
      return (
        <text
          x="0"
          y="1"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="34"
          fontFamily="var(--font-display)"
          fontStyle="italic"
        >
          {initial || "✶"}
        </text>
      );
    default:
      return (
        <g transform="translate(0,2)">
          <path d={LEAF} transform="translate(-2,2) rotate(-28)" />
          <path d={LEAF} transform="translate(2,2) scale(-1,1) rotate(-28)" />
          <circle cx="0" cy="-3" r="4" />
          <circle cx="-5.2" cy="-8" r="3.6" />
          <circle cx="5.2" cy="-8" r="3.6" />
        </g>
      );
  }
}

type Props = {
  wax: Wax;
  motif: Motif;
  initial: string;
  /** How much wax there is, 0 to 1 — it grows while it is poured. */
  pour: number;
  seed: number;
  /** Whether the stamp has come down on it yet. */
  pressed: boolean;
  /** Its colours, instead of the wax's own. */
  colors?: { base: string; light: string; dark: string };
  /** Broken open, the two halves apart. */
  broken?: boolean;
  className?: string;
};

/**
 * A wax seal, drawn: the pour, the bevel of the stamp's rim pressed into
 * it, and the motif sunk into the middle. The imprint is the motif three
 * times over — a dark copy up and left, a light copy down and right, and
 * the shape itself in a deeper wax — which is how a deboss catches a
 * light from the top left.
 */
export default function Seal({ wax, motif, initial, pour, seed, pressed, broken, colors, className }: Props) {
  const id = useId().replace(/:/g, "");
  const w = colors ?? WAXES[wax];
  const r = 18 + 30 * pour;
  const edge = blob(r, seed);
  const line = crack(r, seed);
  const cut = line.map((p) => p.join(",")).join(" ");
  const left = `-80,-80 ${line[0][0]},-80 ${cut} ${line[line.length - 1][0]},80 -80,80`;
  const right = `80,-80 ${line[0][0]},-80 ${cut} ${line[line.length - 1][0]},80 80,80`;

  const face = (
    <g>
      <path d={edge} fill={`url(#${id}g)`} />
      {/* The pour's own lip, a little raised all the way round. */}
      <path d={edge} fill="none" stroke={w.light} strokeOpacity={0.35} strokeWidth={1.2} transform="translate(0.6,0.8)" />
      <path d={edge} fill="none" stroke={w.dark} strokeOpacity={0.5} strokeWidth={1} />
      {pressed && (
        <g>
          {/* The rim of the stamp, pressed in. */}
          <circle r={30} fill="none" stroke={w.dark} strokeOpacity={0.55} strokeWidth={2.4} transform="translate(-0.7,-0.7)" />
          <circle r={30} fill="none" stroke={w.light} strokeOpacity={0.55} strokeWidth={2.4} transform="translate(0.8,0.8)" />
          <circle r={30} fill={w.base} fillOpacity={0.35} />
          <g fill={w.dark} stroke={w.dark} fillOpacity={0.75} strokeOpacity={0.75} transform="translate(-0.8,-0.8)">
            <MotifArt motif={motif} initial={initial} />
          </g>
          <g fill={w.light} stroke={w.light} fillOpacity={0.6} strokeOpacity={0.6} transform="translate(0.9,0.9)">
            <MotifArt motif={motif} initial={initial} />
          </g>
          <g fill={w.base} stroke={w.base}>
            <MotifArt motif={motif} initial={initial} />
          </g>
        </g>
      )}
    </g>
  );

  return (
    <svg
      className={className}
      viewBox="-60 -60 120 120"
      data-broken={broken ? "" : undefined}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}g`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor={w.light} />
          <stop offset="0.45" stopColor={w.base} />
          <stop offset="1" stopColor={w.dark} />
        </radialGradient>
        <clipPath id={`${id}l`}>
          <polygon points={left} />
        </clipPath>
        <clipPath id={`${id}r`}>
          <polygon points={right} />
        </clipPath>
        <filter id={`${id}s`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0.6" dy="1.6" stdDeviation="1.4" floodOpacity="0.45" />
        </filter>
      </defs>
      {/* Whole until it breaks: two clipped halves side by side leave a
          hairline down the middle, which reads as a crack too early. */}
      <g filter={`url(#${id}s)`}>
        {broken ? (
          <>
            <g clipPath={`url(#${id}l)`} data-half="left">
              {face}
            </g>
            <g clipPath={`url(#${id}r)`} data-half="right">
              {face}
            </g>
          </>
        ) : (
          face
        )}
      </g>
    </svg>
  );
}
