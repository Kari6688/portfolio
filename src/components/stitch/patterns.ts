/**
 * Day 17 — the cloth, the threads and the motifs to start from.
 *
 * The grid is square and fixed: a pattern is a count of stitches, and
 * a chart is only worth printing if the count does not move under it.
 * The count is odd so there is a middle square, with as many squares
 * to its left as to its right: a mirrored or centred piece then sits
 * exactly in the middle of the cloth.
 */
export const N = 29;

export type Floss = {
  /** The DMC number, which is what a chart's key is read for. */
  dmc: string;
  name: string;
  /** Close to the skein, on screen. */
  hex: string;
  /** What marks it on the chart, so a chart still reads printed in black. */
  sym: string;
};

export const flosses: Floss[] = [
  { dmc: "321", name: "Christmas Red", hex: "#c42d3c", sym: "●" },
  { dmc: "815", name: "Garnet", hex: "#86202d", sym: "▲" },
  { dmc: "3326", name: "Light Rose", hex: "#efa3aa", sym: "○" },
  { dmc: "725", name: "Topaz", hex: "#f2b632", sym: "★" },
  { dmc: "699", name: "Green", hex: "#0f6b38", sym: "■" },
  { dmc: "704", name: "Chartreuse", hex: "#7fb631", sym: "□" },
  { dmc: "312", name: "Baby Blue", hex: "#36618a", sym: "◆" },
  { dmc: "3761", name: "Sky Blue", hex: "#a9d3e0", sym: "◇" },
  { dmc: "801", name: "Coffee Brown", hex: "#5c3a1f", sym: "△" },
  { dmc: "310", name: "Black", hex: "#1c1a1c", sym: "×" },
  { dmc: "B5200", name: "Snow White", hex: "#fbfbf7", sym: "+" },
];

const F = (dmc: string) => flosses.findIndex((f) => f.dmc === dmc);

/** A grid is one floss index per cell, -1 where the cloth is bare. */
export type Grid = Int8Array;

export const blank = (): Grid => new Int8Array(N * N).fill(-1);

export type Symmetry = "off" | "mirror" | "four" | "eight";

/** Every cell a stitch at (x, y) also lands in, itself first. */
export function echoes(x: number, y: number, s: Symmetry): [number, number][] {
  const m = N - 1;
  const out: [number, number][] = [[x, y]];
  const add = (a: number, b: number) => {
    if (!out.some(([p, q]) => p === a && q === b)) out.push([a, b]);
  };
  if (s === "mirror" || s === "four" || s === "eight") add(m - x, y);
  if (s === "four" || s === "eight") {
    add(x, m - y);
    add(m - x, m - y);
  }
  if (s === "eight") {
    add(y, x);
    add(m - y, x);
    add(y, m - x);
    add(m - y, m - x);
  }
  return out;
}

export type Motif = { id: string; name: string; grid: Grid };

/* A motif is drawn as rows of letters, one letter a floss, and centred
   on the cloth. */
function fromRows(rows: string[], key: Record<string, string>): Grid {
  const g = blank();
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const ox = Math.floor((N - w) / 2);
  const oy = Math.floor((N - h) / 2);
  rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      if (key[c]) g[(oy + y) * N + ox + x] = F(key[c]);
    }),
  );
  return g;
}

/* Left half and the middle column; the right half is the left turned over. */
const mirrored = (half: string[]) =>
  half.map((r) => r + [...r.slice(0, -1)].reverse().join(""));

const tree = fromRows(
  mirrored([
    "........Y",
    ".......YY",
    "........Y",
    "........G",
    ".......GG",
    "......GGG",
    ".....GGRG",
    ".......GG",
    "......GGG",
    ".....GGGG",
    "....GYGGL",
    "......GGG",
    ".....GGGG",
    "....GGGGG",
    "...GGRGGL",
    "..GGGGGGG",
    ".......BB",
    ".......BB",
    ".....RRRR",
    ".....RRRR",
    ".....RRRR",
  ]),
  { Y: "725", G: "699", L: "704", R: "321", B: "801" },
);

const heart = fromRows(
  [
    "..RRR...RRR..",
    ".RRRRR.RRRRR.",
    "RRPPRRRRRRRRR",
    "RPPRRRRRRRRRR",
    "RRRRRRRRRRRRR",
    "RRRRRRRRRRRRR",
    "RRRRRRRRRRRRG",
    ".RRRRRRRRRRG.",
    "..RRRRRRRRG..",
    "...RRRRRRG...",
    "....RRRRG....",
    ".....RRG.....",
    "......G......",
  ],
  { R: "321", P: "3326", G: "815" },
);

const robin = fromRows(
  [
    ".....BBBB........",
    "....BBBBBB.......",
    "...BBKBBBBB......",
    "..YBBBBBBBBB.....",
    "...RRBBBBBBBB....",
    "..RRRRBBBBBBBB..B",
    "..RRRRRBBBBBBBBBB",
    "..RRRRRRBBBBBBBB.",
    "...RRRRRBBBBBBB..",
    "....RRRRWWBBBB...",
    ".....WWWWWWBB....",
    "........K..K.....",
    "........K..K.....",
    "GGGGGGGGGGGGGGGGG",
    "..L...L...L...L..",
  ],
  { B: "801", K: "310", Y: "725", R: "321", W: "B5200", G: "699", L: "704" },
);

/* Eight arms and a V on each, drawn rather than typed, and turned
   about one middle square so every arm is one stitch wide. */
function flake(): Grid {
  const g = blank();
  const c = (N - 1) / 2;
  const put = (dx: number, dy: number, f: number) => {
    for (const [a, b] of [[dx, dy], [dy, dx]])
      for (const sx of [1, -1])
        for (const sy of [1, -1]) {
          const x = c + a * sx;
          const y = c + b * sy;
          if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = f;
        }
  };
  const dark = F("312");
  const light = F("3761");
  put(0, 0, dark);
  /* the long arms, and a V at two places along each */
  for (let i = 1; i <= 11; i++) put(0, i, i > 9 ? light : dark);
  for (const [i, o] of [[4, 1], [5, 2], [8, 1], [9, 2], [10, 3]] as const) put(o, i, i > 7 ? light : dark);
  /* the short ones between, tipped in the light blue */
  for (let i = 1; i <= 5; i++) put(i, i, i > 3 ? light : dark);
  put(2, 1, light);
  return g;
}

export const motifs: Motif[] = [
  { id: "blank", name: "Bare cloth", grid: blank() },
  { id: "tree", name: "Tree", grid: tree },
  { id: "flake", name: "Snowflake", grid: flake() },
  { id: "heart", name: "Heart", grid: heart },
  { id: "robin", name: "Robin", grid: robin },
];

/** The smallest box around everything stitched, or null on bare cloth. */
export function bounds(g: Grid) {
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let i = 0; i < g.length; i++) {
    if (g[i] < 0) continue;
    const x = i % N, y = (i / N) | 0;
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** How many of each floss, in palette order, leaving out the unused. */
export function tally(g: Grid) {
  const n = new Array(flosses.length).fill(0);
  for (const v of g) if (v >= 0) n[v]++;
  return flosses.map((f, i) => ({ f, i, n: n[i] })).filter((r) => r.n > 0);
}

/* A skein of stranded cotton, two strands at a time on 14-count Aida,
   comes to roughly this many full stitches. */
export const STITCHES_PER_SKEIN = 1600;

export const encode = (g: Grid) =>
  Array.from(g, (v) => (v < 0 ? "." : String.fromCharCode(97 + v))).join("");

export function decode(s: string | null): Grid | null {
  if (!s) return null;
  const side = Math.round(Math.sqrt(s.length));
  if (side * side !== s.length || side > N) return null;
  const g = blank();
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 97;
    g[((i / side) | 0) * N + (i % side)] = c >= 0 && c < flosses.length ? c : -1;
  }
  return g;
}

/**
 * The same piece moved so the cloth left bare round it is the same on
 * the left as on the right, and at the top as at the bottom. A piece an
 * odd number of squares wide comes out exact; an even one cannot, on a
 * cloth with a middle square, and keeps the odd square on the right.
 */
export function centre(g: Grid): Grid {
  const b = bounds(g);
  if (!b) return new Int8Array(g);
  const dx = Math.floor((N - b.w) / 2) - b.x0;
  const dy = Math.floor((N - b.h) / 2) - b.y0;
  const out = blank();
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) out[(y + dy) * N + x + dx] = g[y * N + x];
  return out;
}
