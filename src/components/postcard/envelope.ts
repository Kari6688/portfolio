/**
 * How an envelope is decorated: its paper, a doodle drawn round it in a
 * paint pen, the pen's colour, and the wax it is sealed with.
 *
 * Everything is drawn in one box, 216 × 160, the envelope's own shape
 * near enough, and stretched onto whatever size it is shown at. The
 * flap's point comes down to 92, so its two edges run from the top
 * corners to (108, 92).
 */

import type { Motif, Wax } from "@/components/letter/code";

export const EW = 216;
export const EH = 160;
export const TIP = 92;

export const PAPERS = [
  { id: "cream", name: "Cream", paper: "#f1e7d4", shade: "#e7dbc4", text: "#2b2520", dark: false },
  { id: "pine", name: "Pine", paper: "#24503a", shade: "#1d4431", text: "#f4ecdc", dark: true },
  { id: "sky", name: "Sky", paper: "#a9c6de", shade: "#99b9d3", text: "#1f2a3a", dark: false },
  { id: "mustard", name: "Mustard", paper: "#d8a23a", shade: "#c99430", text: "#2b2116", dark: false },
  { id: "plum", name: "Plum", paper: "#4b2430", shade: "#3e1d27", text: "#f4e6dc", dark: true },
  /* the New Year's; a link names a paper by its place, so add to the end */
  { id: "midnight", name: "Midnight", paper: "#2f3e7c", shade: "#28366d", text: "#f4ecdc", dark: true },
  { id: "champagne", name: "Champagne", paper: "#ecdcb8", shade: "#dfcda6", text: "#2b2520", dark: false },
  { id: "silver", name: "Silver", paper: "#d3d9e4", shade: "#c4cbd8", text: "#1f2a3a", dark: false },
] as const;

export const DOODLES = [
  { id: "airmail", name: "Airmail" },
  { id: "wavy", name: "Wavy" },
  { id: "loops", name: "Loops" },
  { id: "holly", name: "Holly" },
  { id: "vines", name: "Vines" },
  { id: "bow", name: "Bow" },
  { id: "none", name: "Plain" },
  { id: "bursts", name: "Fireworks" },
] as const;
export type DoodleId = (typeof DOODLES)[number]["id"];

export const PENS = [
  { id: "white", name: "White", colors: ["#fbf7ee"] },
  { id: "gold", name: "Gold", colors: ["#d9b562"] },
  { id: "red", name: "Red", colors: ["#b3262f"] },
  { id: "rainbow", name: "Many", colors: ["#e8c24a", "#e78fa3", "#e2683c", "#8fb9e6"] },
] as const;

export const SEALS: { wax: Wax; name: string }[] = [
  { wax: "cranberry", name: "Cranberry" },
  { wax: "pine", name: "Pine" },
  { wax: "gold", name: "Gold" },
  { wax: "midnight", name: "Midnight" },
];
/* "initial" is the year, for a New Year card */
export const SEAL_MOTIFS: Motif[] = ["holly", "star", "snowflake", "initial"];
export const SEAL_YEAR = "27";

export type Deco = { paper: number; doodle: number; pen: number; seal: number; motif: number };
export const DECO_DEFAULT: Deco = { paper: 0, doodle: 0, pen: 2, seal: 0, motif: 0 };

const clampI = (n: unknown, len: number) => {
  const i = Math.floor(Number(n));
  return i >= 0 && i < len ? i : 0;
};
export const cleanDeco = (a: unknown): Deco => {
  if (!Array.isArray(a)) return { ...DECO_DEFAULT };
  const v = a;
  return {
    paper: clampI(v[0], PAPERS.length),
    doodle: clampI(v[1], DOODLES.length),
    pen: clampI(v[2], PENS.length),
    seal: clampI(v[3], SEALS.length),
    motif: clampI(v[4], SEAL_MOTIFS.length),
  };
};
export const packDeco = (d: Deco) => [d.paper, d.doodle, d.pen, d.seal, d.motif];

/* ----------------------------------------------------------- strokes */

/**
 * How the doodles are drawn, on dials: the pen's weight and how steady
 * the hand is, the size of each pattern, and the colours of the papers
 * and the pens.
 */
export type Look = {
  /** Stroke weight, against the envelope's 216 across. */
  width: number;
  /** How far the hand wanders off the line. */
  wobble: number;
  /** How far a line runs on past its corner. */
  overshoot: number;
  /** A second, fainter pass over each line, as a pen goes back over it. */
  retrace: number;
  /** How ragged the ink's edge is. */
  grain: number;
  /** How much the ink covers. */
  ink: number;
  inset: number;
  waveHeight: number;
  waveLength: number;
  loopSize: number;
  holly: number;
  vine: number;
  bow: number;
  papers: string[];
  pens: string[][];
  /** Holly berries. */
  berry: string;
  /** The wax, one colour for each of SEALS. */
  wax: string[];
  /** The name and postmark, on a light paper and on a dark one. */
  textLight: string;
  textDark: string;
  postmarkLight: string;
  postmarkDark: string;
};

export const LOOK_DEFAULT: Look = {
  width: 1.5,
  wobble: 0.7,
  overshoot: 2.2,
  retrace: 0.35,
  grain: 0.9,
  ink: 0.92,
  inset: 7,
  waveHeight: 2.2,
  waveLength: 8,
  loopSize: 2.6,
  holly: 1.9,
  vine: 1,
  bow: 1,
  papers: PAPERS.map((p) => p.paper),
  pens: PENS.map((p) => [...p.colors]),
  berry: "#b3262f",
  wax: ["#9a1d2b", "#1f5038", "#b1832c", "#25335e"],
  textLight: "#2b2520",
  textDark: "#f4ecdc",
  postmarkLight: "#2a2522",
  postmarkDark: "#f4ecdc",
};

type Pt = [number, number];
const f = (n: number) => n.toFixed(1);

/* A slow, uneven wander, the same every time for the same line. */
const wander = (s: number, seed: number) =>
  0.6 * Math.sin(s / 13 + seed) + 0.3 * Math.sin(s / 5.3 + seed * 2.7) + 0.1 * Math.sin(s / 2.1 + seed * 5.1);
const seedOf = (x: number, y: number, k = 0) => ((x * 12.9898 + y * 78.233 + k * 37.719) % 6.283) + 1;

/** A pen line along a polyline: straight, wavy, or in little loops, as a hand draws it. */
function along(points: Pt[], kind: "line" | "wavy" | "loops", L: Look, pass = 0): string {
  let d = "";
  let carry = 0;
  for (let j = 0; j < points.length - 1; j++) {
    let [ax, ay] = points[j];
    let [bx, by] = points[j + 1];
    const len0 = Math.hypot(bx - ax, by - ay);
    const tx = (bx - ax) / len0;
    const ty = (by - ay) / len0;
    /* a quick straight line runs on past where it meant to stop */
    if (kind === "line") {
      ax -= tx * L.overshoot * 0.6;
      ay -= ty * L.overshoot * 0.6;
      bx += tx * L.overshoot;
      by += ty * L.overshoot;
    }
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -ty;
    const ny = tx;
    const seed = seedOf(ax, ay, pass);
    const step = kind === "line" ? 1.5 : 0.6;
    for (let s = 0; s <= len + 0.01; s += step) {
      let a = s;
      let o = 0;
      if (kind === "wavy") {
        o = L.waveHeight * Math.sin(((s + carry) / L.waveLength) * Math.PI * 2);
      } else if (kind === "loops") {
        /* a prolate cycloid: rolls along, curling back on itself */
        const t = ((s + carry) / L.waveLength) * Math.PI * 2;
        a = s - L.loopSize * Math.sin(t);
        o = L.loopSize * (1 - Math.cos(t)) - L.loopSize / 2;
      }
      o += L.wobble * wander(s + carry, seed);
      const x = ax + tx * a + nx * o;
      const y = ay + ty * a + ny * o;
      d += `${d && s > 0 ? "L" : "M"}${f(x)} ${f(y)}`;
    }
    carry += len;
  }
  return d;
}

export type Stroke = { d: string; color: string; width?: number; fill?: string; pts?: Pt[]; kind?: "line" | "wavy" | "loops" };

const ring = (i: number): Pt[][] => [
  [
    [i, i],
    [EW - i, i],
  ],
  [
    [EW - i, i],
    [EW - i, EH - i],
  ],
  [
    [EW - i, EH - i],
    [i, EH - i],
  ],
  [
    [i, EH - i],
    [i, i],
  ],
];

/* Each side in the next colour, the way a handful of pens is used. */
const nth = (L: Look, pen: number, k: number) => {
  const c = L.pens[pen] ?? L.pens[0];
  return c[k % c.length];
};

/* A line drawn along points: kept as points, so each pass is drawn fresh. */
const line = (pts: Pt[], kind: "line" | "wavy" | "loops", color: string, width?: number): Stroke => ({
  d: "",
  pts,
  kind,
  color,
  width,
});

/* A sprig of holly: two leaves and a pair of berries, at a corner,
   turned to face into the envelope. */
function holly(L: Look, x: number, y: number, rot: number, pen: number, size = 1): Stroke[] {
  const s = size * L.holly;
  const leaf = () =>
    `M0 0 C${f(3 * s)} ${f(-3.4 * s)} ${f(9 * s)} ${f(-3.6 * s)} ${f(13 * s)} 0 C${f(9 * s)} ${f(3.6 * s)} ${f(3 * s)} ${f(3.4 * s)} 0 0 M0 0 L${f(11 * s)} 0`;
  const g = (d: string, r: number) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot + r})"><path d="${d}"/></g>`;
  return [
    { d: g(leaf(), 10), color: nth(L, pen, 0), width: 0.9 },
    { d: g(leaf(), 75), color: nth(L, pen, 1), width: 0.9 },
    {
      d: `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><circle cx="${f(3 * s)}" cy="${f(3 * s)}" r="${f(1.5 * s)}"/><circle cx="${f(5.4 * s)}" cy="${f(1.4 * s)}" r="${f(1.5 * s)}"/></g>`,
      color: L.berry,
      fill: L.berry,
      width: 0.4,
    },
  ];
}

/* A trailing sprig, for the vines: a curve with leaves off it. */
function vine(L: Look, x: number, y: number, len0: number, pen: number): Stroke[] {
  const len = len0 * L.vine;
  const v = L.vine;
  let leaves = "";
  for (let k = 1; k < 6; k++) {
    const t = k / 6;
    const lx = x + len * t;
    const ly = y + Math.sin(t * Math.PI * 2) * 1.6 * v;
    const up = k % 2 ? -1 : 1;
    leaves += `M${f(lx)} ${f(ly)} q${f(3 * v)} ${f(up * 5 * v)} ${f(7.5 * v)} ${f(up * 3.3 * v)} q${f(-4.5 * v)} ${f(-up * 0.9 * v)} ${f(-7.5 * v)} ${f(-up * 3.3 * v)}`;
  }
  const stem = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return `${i ? "L" : "M"}${f(x + len * t)} ${f(y + Math.sin(t * Math.PI * 2) * 1.6 * v)}`;
  }).join("");
  return [
    { d: stem, color: nth(L, pen, 0) },
    { d: leaves, color: nth(L, pen, 1), width: 0.8 },
  ];
}

/* A firework in the same pen: spokes, every other one short, and sparks. */
function firework(L: Look, x: number, y: number, r: number, pen: number, k = 0): Stroke[] {
  const n = 16;
  let d = "";
  let sparks = "";
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.12 * Math.sin(i * 5 + x)) / n) * Math.PI * 2;
    const R = r * (i % 2 ? 0.66 : 1);
    const p = (q: number) => `${f(x + Math.cos(a) * q)} ${f(y + Math.sin(a) * q)}`;
    d += `M${p(r * 0.28)}L${p(R)}`;
    const [sx, sy] = [x + Math.cos(a) * (R + 2.6), y + Math.sin(a) * (R + 2.6)];
    sparks += `<circle cx="${f(sx)}" cy="${f(sy)}" r=".7"/>`;
  }
  const color = nth(L, pen, k);
  return [
    { d, color, width: 0.7 },
    { d: sparks, color: nth(L, pen, k + 1), fill: nth(L, pen, k + 1), width: 0.4 },
  ];
}

const bow = (L: Look, x: number, y: number, color: string): Stroke => {
  const b = L.bow;
  const n = (v: number) => f(v * b);
  return {
    d: `M${x} ${y} c${n(-6)} ${n(-7)} ${n(-14)} ${n(-3)} ${n(-9)} ${n(2)} c${n(2)} ${n(2)} ${n(6)} 0 ${n(9)} ${n(-2)} M${x} ${y} c${n(6)} ${n(-7)} ${n(14)} ${n(-3)} ${n(9)} ${n(2)} c${n(-2)} ${n(2)} ${n(-6)} 0 ${n(-9)} ${n(-2)} M${x} ${y} c${n(-1)} ${n(4)} ${n(-3)} ${n(8)} ${n(-6)} ${n(11)} M${x} ${y} c${n(1)} ${n(4)} ${n(3)} ${n(8)} ${n(7)} ${n(10)}`,
    color,
  };
};

/**
 * What is drawn on the back, in two layers: the body of the envelope
 * (under the flap) and the flap itself, in the flap's own box, which is
 * the top 92 of the 160.
 */
export function backDoodle(d: Deco, L: Look = LOOK_DEFAULT): { body: Stroke[]; flap: Stroke[] } {
  const id = DOODLES[d.doodle]?.id ?? "none";
  const i = L.inset;
  if (id === "none" || id === "airmail") return { body: [], flap: [] };
  const flapEdge = (kind: "line" | "wavy" | "loops"): Stroke[] => [
    line([[10, 4], [108, TIP - 9]], kind, nth(L, d.pen, 1)),
    line([[108, TIP - 9], [EW - 10, 4]], kind, nth(L, d.pen, 2)),
  ];
  if (id === "wavy" || id === "loops") {
    const sides = ring(i)
      .slice(1)
      .map((pts, k) => line(pts, id, nth(L, d.pen, k + 1)));
    return { body: sides, flap: flapEdge(id) };
  }
  if (id === "holly") {
    return {
      body: [...holly(L, i + 7, EH - i - 7, -45, d.pen), ...holly(L, EW - i - 7, EH - i - 7, -135, d.pen)],
      /* the flap is widest across its top, so its sprig sits there */
      flap: [...holly(L, EW / 2 - 3, 14, 30, d.pen, 0.9), ...holly(L, EW / 2 + 3, 14, 150, d.pen, 0.9)],
    };
  }
  if (id === "bursts") {
    return {
      body: [...firework(L, 30, EH - 34, 17, d.pen), ...firework(L, EW - 34, EH - 40, 20, d.pen, 2), ...firework(L, EW - 72, EH - 19, 9, d.pen, 1), ...firework(L, 66, EH - 18, 8, d.pen, 3)],
      flap: [...firework(L, EW / 2, 27, 16, d.pen, 1), ...firework(L, 62, 20, 9, d.pen, 2), ...firework(L, EW - 62, 20, 9, d.pen)],
    };
  }
  if (id === "vines") {
    return {
      body: [
        /* the top is under the flap, and the pocket is open there */
        ...ring(i).slice(1).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.7)),
        ...ring(i + 2.4).slice(1).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.5)),
        ...vine(L, EW / 2 - 30, EH - 17, 60, d.pen),
      ],
      flap: flapEdge("line"),
    };
  }
  /* bow: one fine line round the edge and down the flap, tied below
     the wax, which sits on the flap's point */
  return {
    body: [...ring(i).slice(1).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.7)), bow(L, EW / 2, EH - 26, nth(L, d.pen, 0))],
    flap: flapEdge("line").map((s) => ({ ...s, color: nth(L, d.pen, 0), width: 0.7 })),
  };
}

/** What is drawn round the front, where the address goes. */
export function frontDoodle(d: Deco, L: Look = LOOK_DEFAULT): Stroke[] {
  const id = DOODLES[d.doodle]?.id ?? "none";
  const i = L.inset;
  if (id === "none" || id === "airmail") return [];
  if (id === "wavy" || id === "loops") return ring(i).map((pts, k) => line(pts, id, nth(L, d.pen, k)));
  if (id === "holly")
    return [
      ...holly(L, i + 7, i + 7, 45, d.pen),
      ...holly(L, i + 7, EH - i - 7, -45, d.pen),
      ...holly(L, EW - i - 7, EH - i - 7, -135, d.pen),
    ];
  if (id === "bursts")
    return [
      ...firework(L, 32, 32, 19, d.pen),
      ...firework(L, 68, 21, 9, d.pen, 1),
      ...firework(L, EW - 32, EH - 34, 21, d.pen, 2),
      ...firework(L, EW - 24, EH - 72, 9, d.pen, 3),
    ];
  if (id === "vines")
    return [
      ...ring(i).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.7)),
      ...ring(i + 2.4).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.5)),
      ...vine(L, 24, 20, 56, d.pen),
      ...vine(L, EW - 80, EH - 20, 56, d.pen),
    ];
  return [...ring(i).map((pts) => line(pts, "line", nth(L, d.pen, 0), 0.7)), bow(L, 28, 22, nth(L, d.pen, 0))];
}

/**
 * Strokes as SVG markup, in paint-pen ink: a slightly ragged edge, and
 * for each line a second, fainter pass that does not quite follow the
 * first, the way a pen goes back over a line.
 */
export const strokesSvg = (list: Stroke[], L: Look = LOOK_DEFAULT) => {
  if (!list.length) return "";
  const filter = `pc-ink-${Math.round(L.grain * 100)}`;
  const defs =
    L.grain > 0
      ? `<defs><filter id="${filter}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="${f(L.grain)}" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`
      : "";
  const paths = list
    .map((s) => {
      const w = (s.width ?? 1.1) * L.width;
      const paint = (op: number, ww: number) =>
        `fill="${s.fill ?? "none"}" stroke="${s.color}" stroke-width="${Math.max(0.1, ww).toFixed(2)}" stroke-opacity="${op.toFixed(2)}" fill-opacity="${op.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"`;
      if (s.pts && s.kind) {
        const main = `<path d="${along(s.pts, s.kind, L)}" ${paint(L.ink, w)}/>`;
        const again = L.retrace > 0 ? `<path d="${along(s.pts, s.kind, L, 1)}" ${paint(L.ink * L.retrace, w * 0.7)}/>` : "";
        return main + again;
      }
      return s.d.startsWith("<") ? `<g ${paint(L.ink, w)}>${s.d}</g>` : `<path d="${s.d}" ${paint(L.ink, w)}/>`;
    })
    .join("");
  return `${defs}<g${L.grain > 0 ? ` filter="url(#${filter})"` : ""}>${paths}</g>`;
};
