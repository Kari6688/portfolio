/**
 * One half of a cracker, drawn left-hand: a frilled end, a gold band
 * where it is pinched, the body, and a torn edge on the right. The
 * other half is the same drawing mirrored, and the two overlap by the
 * depth of the tear, so shut it reads as one cracker and pulled apart
 * each half has its own ragged edge.
 */
export const HALF_W = 208;
export const HALF_H = 96;

const tear = (() => {
  const pts: string[] = [];
  const teeth = 9;
  const top = 20;
  const bottom = 76;
  for (let i = 0; i <= teeth; i++) {
    const y = top + ((bottom - top) * i) / teeth;
    pts.push(`${i % 2 ? 200 : 208} ${y.toFixed(1)}`);
  }
  return pts.join(" L ");
})();

const body = `M 72 20 L 200 20 L ${tear} L 72 76 Z`;
const neck = "M 44 34 C 56 34 62 20 72 20 L 72 76 C 62 76 56 62 44 62 Z";
const frill =
  "M 6 8 L 14 14 L 22 6 L 30 14 L 38 8 L 44 34 L 44 62 L 38 88 L 30 82 L 22 90 L 14 82 L 6 88 C 2 64 2 32 6 8 Z";

export type Colours = { body: string; band: string; frill: string };

export function Half({ colours, id }: { colours: Colours; id: string }) {
  return (
    <svg viewBox={`0 0 ${HALF_W} ${HALF_H}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <pattern id={`${id}-stars`} width="26" height="20" patternUnits="userSpaceOnUse" x="4" y="6">
          <path
            d="M6 1 L7.4 4.6 L11 5 L8.2 7.4 L9 11 L6 9 L3 11 L3.8 7.4 L1 5 L4.6 4.6 Z"
            fill={colours.band}
            opacity="0.85"
          />
          <circle cx="19" cy="15" r="1.3" fill="#fff" opacity="0.7" />
        </pattern>
      </defs>
      <path d={frill} fill={colours.frill} />
      <path d="M 14 14 L 14 82 M 22 8 L 22 88 M 30 14 L 30 82" stroke="#000" strokeOpacity="0.12" strokeWidth="1.5" />
      <path d={frill} fill={`url(#${id}-shade)`} />
      <path d={neck} fill={colours.band} />
      <path d={neck} fill={`url(#${id}-shade)`} />
      <path d={body} fill={colours.body} />
      <path d={body} fill={`url(#${id}-stars)`} />
      <rect x="72" y="20" width="8" height="56" fill={colours.band} />
      <path d={body} fill={`url(#${id}-shade)`} />
    </svg>
  );
}

/** The paper crown that falls out. */
export function Crown({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true">
      <path
        d="M 6 58 L 4 14 L 26 34 L 42 6 L 60 30 L 78 6 L 94 34 L 116 14 L 114 58 Z"
        fill={colour}
        stroke="#000"
        strokeOpacity="0.12"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M 6 50 L 114 50" stroke="#000" strokeOpacity="0.1" strokeWidth="1.5" />
    </svg>
  );
}
