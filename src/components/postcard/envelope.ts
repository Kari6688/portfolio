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
] as const;

export const DOODLES = [
  { id: "airmail", name: "Airmail" },
  { id: "wavy", name: "Wavy" },
  { id: "loops", name: "Loops" },
  { id: "holly", name: "Holly" },
  { id: "vines", name: "Vines" },
  { id: "bow", name: "Bow" },
  { id: "none", name: "Plain" },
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
export const SEAL_MOTIFS: Motif[] = ["holly", "star", "snowflake"];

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

type Pt = [number, number];
const f = (n: number) => n.toFixed(1);

/** A pen line along a polyline: straight, wavy, or in little loops. */
function along(points: Pt[], kind: "line" | "wavy" | "loops"): string {
  if (kind === "line") return "M" + points.map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
  let d = "";
  let carry = 0;
  for (let j = 0; j < points.length - 1; j++) {
    const [ax, ay] = points[j];
    const [bx, by] = points[j + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const tx = (bx - ax) / len;
    const ty = (by - ay) / len;
    const nx = -ty;
    const ny = tx;
    const step = 0.6;
    for (let s = 0; s <= len; s += step) {
      let a: number;
      let o: number;
      if (kind === "wavy") {
        a = s;
        o = 2.2 * Math.sin(((s + carry) / 8) * Math.PI * 2);
      } else {
        /* a prolate cycloid: rolls along, curling back on itself */
        const t = ((s + carry) / 8) * Math.PI * 2;
        a = s - 2.6 * Math.sin(t);
        o = 2.6 * (1 - Math.cos(t)) - 1.3;
      }
      const x = ax + tx * a + nx * o;
      const y = ay + ty * a + ny * o;
      d += `${d && s > 0 ? "L" : "M"}${f(x)} ${f(y)}`;
    }
    carry += len;
  }
  return d;
}

export type Stroke = { d: string; color: string; width?: number; fill?: string };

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
const pens = (pen: number) => PENS[pen]?.colors ?? PENS[0].colors;
const nth = (pen: number, k: number) => {
  const c = pens(pen);
  return c[k % c.length];
};

/* A sprig of holly: two leaves and a pair of berries, at a corner,
   turned to face into the envelope. */
function holly(x: number, y: number, rot: number, pen: number, size = 1): Stroke[] {
  const s = size * 1.9;
  const leaf = () =>
    `M0 0 C${f(3 * s)} ${f(-3.4 * s)} ${f(9 * s)} ${f(-3.6 * s)} ${f(13 * s)} 0 C${f(9 * s)} ${f(3.6 * s)} ${f(3 * s)} ${f(3.4 * s)} 0 0 M0 0 L${f(11 * s)} 0`;
  const g = (d: string, r: number) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot + r})"><path d="${d}"/></g>`;
  return [
    { d: g(leaf(), 10), color: nth(pen, 0), width: 0.9 },
    { d: g(leaf(), 75), color: nth(pen, 1), width: 0.9 },
    {
      d: `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><circle cx="${f(3 * s)}" cy="${f(3 * s)}" r="${f(1.5 * s)}"/><circle cx="${f(5.4 * s)}" cy="${f(1.4 * s)}" r="${f(1.5 * s)}"/></g>`,
      color: "#b3262f",
      fill: "#b3262f",
      width: 0.4,
    },
  ];
}

/* A trailing sprig, for the vines: a curve with leaves off it. */
function vine(x: number, y: number, len: number, pen: number): Stroke[] {
  let leaves = "";
  for (let k = 1; k < 6; k++) {
    const t = k / 6;
    const lx = x + len * t;
    const ly = y + Math.sin(t * Math.PI * 2) * 1.6;
    const up = k % 2 ? -1 : 1;
    leaves += `M${f(lx)} ${f(ly)} q3 ${f(up * 5)} 7.5 ${f(up * 3.3)} q-4.5 ${f(-up * 0.9)} -7.5 ${f(-up * 3.3)}`;
  }
  const stem = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return `${i ? "L" : "M"}${f(x + len * t)} ${f(y + Math.sin(t * Math.PI * 2) * 1.6)}`;
  }).join("");
  return [
    { d: stem, color: nth(pen, 0) },
    { d: leaves, color: nth(pen, 1), width: 0.8 },
  ];
}

const bow = (x: number, y: number, color: string): Stroke => ({
  d: `M${x} ${y} c-6 -7 -14 -3 -9 2 c2 2 6 0 9 -2 M${x} ${y} c6 -7 14 -3 9 2 c-2 2 -6 0 -9 -2 M${x} ${y} c-1 4 -3 8 -6 11 M${x} ${y} c1 4 3 8 7 10`,
  color,
});

/**
 * What is drawn on the back, in two layers: the body of the envelope
 * (under the flap) and the flap itself, in the flap's own box, which is
 * the top 92 of the 160.
 */
export function backDoodle(d: Deco): { body: Stroke[]; flap: Stroke[] } {
  const id = DOODLES[d.doodle]?.id ?? "none";
  const i = 7;
  if (id === "none") return { body: [], flap: [] };
  if (id === "airmail") return { body: [], flap: [] };
  const flapEdge = (kind: "line" | "wavy" | "loops"): Stroke[] => [
    { d: along([[10, 4], [108, TIP - 9]], kind), color: nth(d.pen, 1) },
    { d: along([[108, TIP - 9], [EW - 10, 4]], kind), color: nth(d.pen, 2) },
  ];
  if (id === "wavy" || id === "loops") {
    const sides = ring(i)
      .slice(1)
      .map((pts, k) => ({ d: along(pts, id), color: nth(d.pen, k + 1) }));
    return { body: sides, flap: flapEdge(id) };
  }
  if (id === "holly") {
    return {
      body: [...holly(i + 7, EH - i - 7, -45, d.pen), ...holly(EW - i - 7, EH - i - 7, -135, d.pen)],
      /* the flap is widest across its top, so its sprig sits there */
      flap: [...holly(EW / 2 - 3, 14, 30, d.pen, 0.9), ...holly(EW / 2 + 3, 14, 150, d.pen, 0.9)],
    };
  }
  if (id === "vines") {
    return {
      body: [
        /* the top is under the flap, and the pocket is open there */
        ...ring(i).slice(1).map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.7 })),
        ...ring(i + 2.4).slice(1).map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.5 })),
        ...vine(EW / 2 - 30, EH - 17, 60, d.pen),
      ],
      flap: flapEdge("line"),
    };
  }
  /* bow: one fine line round the edge and down the flap, tied below
     the wax, which sits on the flap's point */
  return {
    body: [
      ...ring(i)
        .slice(1)
        .map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.7 })),
      bow(EW / 2, EH - 26, nth(d.pen, 0)),
    ],
    flap: flapEdge("line").map((s) => ({ ...s, color: nth(d.pen, 0), width: 0.7 })),
  };
}

/** What is drawn round the front, where the address goes. */
export function frontDoodle(d: Deco): Stroke[] {
  const id = DOODLES[d.doodle]?.id ?? "none";
  const i = 7;
  if (id === "none" || id === "airmail") return [];
  if (id === "wavy" || id === "loops") return ring(i).map((pts, k) => ({ d: along(pts, id), color: nth(d.pen, k) }));
  if (id === "holly")
    return [
      ...holly(i + 7, i + 7, 45, d.pen),
      ...holly(i + 7, EH - i - 7, -45, d.pen),
      ...holly(EW - i - 7, EH - i - 7, -135, d.pen),
    ];
  if (id === "vines")
    return [
      ...ring(i).map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.7 })),
      ...ring(i + 2.4).map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.5 })),
      ...vine(24, 20, 56, d.pen),
      ...vine(EW - 80, EH - 20, 56, d.pen),
    ];
  return [...ring(i).map((pts) => ({ d: along(pts, "line"), color: nth(d.pen, 0), width: 0.7 })), bow(28, 22, nth(d.pen, 0))];
}

/** Strokes as SVG markup: a path, or a group already drawn. */
export const strokesSvg = (list: Stroke[]) =>
  list
    .map((s) => {
      const w = (s.width ?? 1.1) * 1.45;
      const paint = `fill="${s.fill ?? "none"}" stroke="${s.color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
      return s.d.startsWith("<") ? `<g ${paint}>${s.d}</g>` : `<path d="${s.d}" ${paint}/>`;
    })
    .join("");
