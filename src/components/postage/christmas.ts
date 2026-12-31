/**
 * Day 18 — Christmas pictures, Christmas inks, and a stamp as settings.
 *
 * Drawn the same way as the pictures in ./art.ts, by hand in a 200 × 200
 * box and in two colours only: `f` where the plate carries ink and `c`
 * for a line cut back out of it. So each one prints as ink on paper in
 * an oval, or knocks out of a solid field of ink in a perforated frame,
 * from the one drawing.
 *
 * The stamp is kept as settings rather than a picture, the same way the
 * day 15 stamp is, so the postcard (day 19) can carry one in a link and
 * print it again on the other end: see `encodeXmas` and `decodeXmas`.
 */

import { borders, type Ink, type Motif } from "./art";
import { newYearInks, newYearMotifs } from "./newYear";

/* ------------------------------------------------------------ helpers */

const r1 = (n: number) => Math.round(n * 10) / 10;

const stroke = (d: string, col: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, col: string) => `<path d="${d}" fill="${col}"/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, col: string, rot = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ""}/>`;
const dot = (cx: number, cy: number, r: number, col: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;

/**
 * A holly leaf: a run of spines down each side with the edge scalloped
 * in between them, laid from its stalk at (x, y) along `angle` degrees.
 */
function hollyLeaf(x: number, y: number, len: number, wide: number, angle: number, spines = 3) {
  const a = (angle * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  /* along the leaf, then out from its middle */
  const at = (t: number, s: number) => {
    const px = x + ux * t * len - uy * s;
    const py = y + uy * t * len + ux * s;
    return `${r1(px)} ${r1(py)}`;
  };
  const w = (t: number) => wide * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const tips = Array.from({ length: spines }, (_, i) => (i + 1) / (spines + 1));
  let d = `M${at(0, 0)}`;
  /* one side out to the point */
  let prev = 0;
  for (const t of tips) {
    d += ` Q${at((prev + t) / 2, w((prev + t) / 2) * 0.55)} ${at(t, w(t) * 1.2)}`;
    prev = t;
  }
  d += ` Q${at((prev + 1) / 2, w((prev + 1) / 2) * 0.55)} ${at(1.04, 0)}`;
  /* and back down the other */
  prev = 1;
  for (const t of [...tips].reverse()) {
    d += ` Q${at((prev + t) / 2, -w((prev + t) / 2) * 0.55)} ${at(t, -w(t) * 1.2)}`;
    prev = t;
  }
  d += ` Q${at(prev / 2, -w(prev / 2) * 0.55)} ${at(0, 0)} Z`;
  const vein = `M${at(0.04, 0)} L${at(0.9, 0)}`;
  return { d, vein };
}

/* Six arms, drawn once and turned. */
const sixfold = (one: string) =>
  [0, 60, 120, 180, 240, 300].map((r) => `<g transform="rotate(${r} 100 100)">${one}</g>`).join("");

/* A five-point star around (cx, cy). */
function star(cx: number, cy: number, r: number, inner = 0.42) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    return `${r1(cx + Math.cos(a) * rr)} ${r1(cy + Math.sin(a) * rr)}`;
  });
  return `M${pts.join(" L")} Z`;
}

/* ------------------------------------------------------------ pictures */

export const christmasMotifs: Motif[] = [
  {
    id: "robin",
    name: "Robin",
    caption: "Robin Redbreast",
    value: "19",
    draw: (f, c) => {
      const l1 = hollyLeaf(150, 168, 34, 11, -20);
      const l2 = hollyLeaf(150, 168, 30, 10, 38);
      return [
        /* the branch it sits on, and a sprig of holly at its end */
        stroke("M8 170 C52 162 110 168 160 166 C172 165 182 162 192 158", f, 6),
        fill(l1.d, f),
        fill(l2.d, f),
        dot(146, 176, 5.5, f),
        dot(156, 180, 5, f),
        /* tail, body, head and beak */
        fill("M60 120 L14 88 L20 106 L8 112 L22 122 L18 136 L60 138 Z", f),
        ell(98, 116, 50, 42, f, -12),
        dot(138, 80, 26, f),
        fill("M160 74 L180 80 L160 87 Z", f),
        /* legs */
        stroke("M96 154 L94 168 M88 168 H100 M114 152 L116 167 M110 167 H122", f, 3.2),
        /* cut back: eye, the edge of the red breast, the wing */
        dot(144, 74, 3.4, c),
        stroke("M158 94 C156 122 138 146 108 154", c, 3),
        stroke("M154 104 C150 120 140 134 124 142", c, 1.8),
        stroke("M58 104 C76 92 102 94 120 112", c, 3),
        stroke("M62 116 C78 108 96 110 110 122", c, 2.4),
        stroke("M66 128 C78 124 90 126 100 134", c, 2),
        stroke(l1.vein, c, 1.6),
        stroke(l2.vein, c, 1.6),
      ].join("");
    },
  },
  {
    id: "fir",
    name: "Fir tree",
    caption: "O Tannenbaum",
    value: "20",
    draw: (f, c) =>
      [
        /* a star on top */
        fill(star(100, 20, 15), f),
        /* three tiers, each hem dipped */
        fill("M100 30 L136 76 Q118 70 100 74 Q82 70 64 76 Z", f),
        fill("M100 56 L150 114 Q125 106 100 111 Q75 106 50 114 Z", f),
        fill("M100 92 L168 158 Q134 149 100 155 Q66 149 32 158 Z", f),
        /* trunk and snow */
        `<rect x="90" y="152" width="20" height="20" fill="${f}"/>`,
        stroke("M14 176 C50 170 80 174 100 172 C130 170 160 176 188 172", f, 4),
        stroke("M30 188 H70 M90 188 H120 M140 188 H172", f, 2.6),
        /* snow falling */
        dot(26, 40, 3, f),
        dot(170, 46, 3.4, f),
        dot(40, 92, 2.6, f),
        dot(164, 98, 2.6, f),
        dot(22, 136, 3, f),
        dot(182, 132, 3, f),
        /* cut back: a garland swung round each tier, and baubles */
        stroke("M76 64 Q100 74 124 60", c, 2.4),
        stroke("M64 100 Q98 114 136 94", c, 2.4),
        stroke("M50 140 Q100 156 152 130", c, 2.4),
        dot(92, 52, 3.6, c),
        dot(116, 86, 4, c),
        dot(78, 92, 3.6, c),
        dot(120, 124, 4.4, c),
        dot(70, 128, 4, c),
        dot(98, 138, 3.6, c),
        fill(star(100, 20, 6), c),
      ].join(""),
  },
  {
    id: "reindeer",
    name: "Reindeer",
    caption: "On Dasher",
    value: "25",
    draw: (f, c) =>
      [
        /* antlers */
        stroke("M146 50 C142 34 132 24 118 20 M138 34 L126 36 M132 26 L130 12 M124 22 L114 30", f, 4.4),
        stroke("M156 48 C162 32 172 22 186 20 M166 32 L178 36 M172 26 L176 12 M180 22 L190 30", f, 4.4),
        /* body, chest, neck and head */
        ell(90, 110, 48, 26, f, -4),
        ell(130, 106, 20, 24, f),
        /* haunch and shoulder, so the legs come out of something */
        ell(64, 116, 20, 18, f, 10),
        ell(130, 118, 13, 14, f),
        stroke("M134 100 L148 62", f, 20),
        ell(156, 60, 17, 12, f, 24),
        ell(168, 70, 9, 7.5, f, 24),
        ell(142, 48, 8, 3.6, f, -28),
        /* tail */
        ell(42, 100, 9, 5, f, -36),
        /* legs, with a bend at the knee, and hooves */
        stroke("M126 122 L129 148 L126 176", f, 9),
        stroke("M136 120 L144 146 L150 172", f, 7),
        stroke("M60 124 L54 150 L62 176", f, 9),
        stroke("M78 126 L80 150 L76 176", f, 7),
        ell(126, 178, 6, 3, f),
        ell(151, 174, 5.5, 3, f, -20),
        ell(62, 178, 6, 3, f),
        ell(76, 178, 5.5, 3, f),
        /* snow underfoot */
        stroke("M14 184 H186", f, 3),
        /* cut back: eye, nose, a collar of bells, the line of the belly */
        dot(158, 56, 2.8, c),
        dot(174, 72, 3, c),
        stroke("M128 84 C136 92 148 92 154 84", c, 3),
        dot(134, 94, 3, c),
        dot(146, 96, 3, c),
        stroke("M56 124 C76 132 104 132 120 126", c, 2.2),
        stroke("M60 98 C80 90 104 90 120 96", c, 1.8),
      ].join(""),
  },
  {
    id: "holly",
    name: "Holly",
    caption: "Deck the Halls",
    value: "15",
    draw: (f, c) => {
      const leaves = [
        hollyLeaf(100, 112, 84, 26, -150),
        hollyLeaf(100, 112, 84, 26, -30),
        hollyLeaf(100, 112, 70, 22, 96, 2),
      ];
      return [
        ...leaves.map((l) => fill(l.d, f)),
        /* berries, a cluster over the stalks */
        dot(100, 100, 13, f),
        dot(84, 116, 12, f),
        dot(116, 118, 12, f),
        /* cut back: veins, the gloss on each berry */
        ...leaves.map((l) => stroke(l.vein, c, 2.4)),
        `<circle cx="100" cy="100" r="13" fill="none" stroke="${c}" stroke-width="2"/>`,
        `<circle cx="84" cy="116" r="12" fill="none" stroke="${c}" stroke-width="2"/>`,
        `<circle cx="116" cy="118" r="12" fill="none" stroke="${c}" stroke-width="2"/>`,
        dot(95, 95, 3, c),
        dot(80, 111, 2.8, c),
        dot(112, 113, 2.8, c),
      ].join("");
    },
  },
  {
    id: "bauble",
    name: "Bauble",
    caption: "Merry & Bright",
    value: "30",
    draw: (f, c) =>
      [
        /* the hook and its ribbon */
        stroke("M100 8 V30", f, 2.4),
        stroke("M100 14 C86 4 76 16 90 22 M100 14 C114 4 124 16 110 22", f, 3.2),
        /* the cap, the ball */
        `<rect x="86" y="30" width="28" height="16" rx="3" fill="${f}"/>`,
        dot(100, 116, 70, f),
        /* cut back: the cap's ribs, two bands, a zigzag, dots, a shine */
        stroke("M92 33 V43 M100 33 V43 M108 33 V43", c, 1.8),
        stroke("M34 96 Q100 116 166 96", c, 3),
        stroke("M34 140 Q100 160 166 140", c, 3),
        stroke("M40 118 L52 108 L64 126 L76 112 L88 130 L100 114 L112 130 L124 112 L136 126 L148 108 L160 118", c, 2.6),
        ...[46, 68, 92, 116, 140].map((x, i) => dot(x + 6, 74 - (i === 2 ? 4 : i % 2 ? 2 : 0) + (i === 0 || i === 4 ? 6 : 0), 3, c)),
        fill(star(100, 168, 9), c),
        dot(72, 164, 3, c),
        dot(128, 164, 3, c),
        stroke("M58 74 C64 62 74 54 86 50", c, 4),
      ].join(""),
  },
  {
    id: "gingerbread",
    name: "Gingerbread",
    caption: "Run, Run, Run",
    value: "10",
    draw: (f, c) =>
      [
        /* head, arms flung out, body, legs mid-run */
        dot(100, 46, 28, f),
        stroke("M50 82 Q100 98 150 74", f, 28),
        ell(100, 112, 32, 38, f),
        stroke("M90 130 L68 178", f, 28),
        stroke("M112 130 L138 176", f, 28),
        /* cut back: face */
        dot(90, 40, 4, c),
        dot(110, 40, 4, c),
        stroke("M88 56 Q100 66 112 56", c, 3),
        /* buttons */
        dot(100, 92, 5, c),
        dot(100, 112, 5, c),
        dot(100, 132, 5, c),
        /* icing at the wrists and the ankles */
        stroke("M48 72 L44 80 L50 86 L44 94", c, 2.6),
        stroke("M150 62 L156 70 L150 76 L156 84", c, 2.6),
        stroke("M60 168 L68 172 L72 164 L80 170", c, 2.6),
        stroke("M124 168 L132 162 L136 170 L146 166", c, 2.6),
        /* and a scalloped line on the chest */
        stroke("M74 100 q6 -6 12 0 M114 100 q6 -6 12 0", c, 2.2),
      ].join(""),
  },
  {
    id: "snowflake",
    name: "Snowflake",
    caption: "Let It Snow",
    value: "05",
    draw: (f, c) =>
      [
        sixfold(
          [
            stroke("M100 100 V16", f, 9),
            stroke("M100 70 L80 54 M100 70 L120 54", f, 6),
            stroke("M100 44 L86 30 M100 44 L114 30", f, 5),
            dot(100, 14, 6, f),
          ].join(""),
        ),
        dot(100, 100, 22, f),
        /* cut back: a star in the middle, a line down each arm */
        sixfold(stroke("M100 82 V30", c, 2)),
        `<path d="M100 88 L110.4 94 L110.4 106 L100 112 L89.6 106 L89.6 94 Z" fill="${c}"/>`,
        dot(100, 100, 4, f),
      ].join(""),
  },
  {
    id: "cottage",
    name: "Cottage",
    caption: "Home for Christmas",
    value: "35",
    draw: (f, c) =>
      [
        /* stars */
        fill(star(28, 28, 8), f),
        fill(star(170, 20, 6), f),
        dot(58, 16, 2.6, f),
        dot(184, 52, 2.4, f),
        /* chimney and its smoke */
        `<rect x="124" y="44" width="16" height="34" fill="${f}"/>`,
        stroke("M132 38 C124 30 140 24 132 14 C126 8 134 2 140 2", f, 3.4),
        /* the roof, then the walls */
        fill("M28 100 L100 42 L172 100 Z", f),
        `<rect x="44" y="96" width="112" height="72" fill="${f}"/>`,
        /* a little fir beside it */
        fill("M180 106 L196 136 L164 136 Z", f),
        fill("M180 124 L198 158 L162 158 Z", f),
        `<rect x="176" y="156" width="8" height="12" fill="${f}"/>`,
        /* snow on the ground */
        stroke("M6 172 C40 166 80 170 110 170 C140 170 170 166 196 172", f, 5),
        /* cut back: snow along the eaves, lit windows, the door */
        stroke("M36 98 L100 46 L164 98", c, 5),
        stroke("M124 52 H140", c, 3),
        `<rect x="58" y="110" width="26" height="22" fill="${c}"/>`,
        stroke("M71 110 V132 M58 121 H84", f, 2.6),
        `<rect x="116" y="110" width="26" height="22" fill="${c}"/>`,
        stroke("M129 110 V132 M116 121 H142", f, 2.6),
        `<path d="M88 168 V136 Q100 126 112 136 V168 Z" fill="${c}"/>`,
        dot(106, 154, 2.4, f),
        /* a wreath over the door */
        `<circle cx="100" cy="82" r="9" fill="none" stroke="${c}" stroke-width="3.4"/>`,
      ].join(""),
  },
];

/* ---------------------------------------------------------------- inks */

/** The festive inks. `light` ink sits on dark paper, so it is laid on
 *  rather than multiplied into it. */
export const christmasInks: Ink[] = [
  { id: "holly", name: "Holly red", ink: "#a52a2a", paper: "#f3ede1" },
  { id: "pine", name: "Pine", ink: "#1f4a37", paper: "#ece6d5" },
  { id: "gilt", name: "Gold on midnight", ink: "#d9b562", paper: "#1b2944", light: true },
  { id: "snow", name: "Snow on red", ink: "#f6f0e4", paper: "#8d2125", light: true },
  { id: "frost", name: "Frost blue", ink: "#2d5a8a", paper: "#edf1f0" },
  { id: "soot", name: "Soot", ink: "#22201d", paper: "#f3efe6" },
];

/* ---------------------------------------------------- a stamp as data */

/* Everything a stamp can be printed with: day 18's pictures and inks, then
   the New Year postcard's. A stamp's code is its place in these. */
export const stampMotifs: Motif[] = [...christmasMotifs, ...newYearMotifs];
export const stampInks: Ink[] = [...christmasInks, ...newYearInks];

/** The longest line a stamp will carry. */
export const WORDS_MAX = 22;

/**
 * A Christmas stamp as settings: which picture, ink and border (by their
 * place in the lists above and in art.ts), which press, the words on it
 * (`null` is the picture's own) and whether it has been postmarked.
 */
export type XmasStamp = {
  m: number;
  k: number;
  b: number;
  seed: number;
  words: string | null;
  mark: boolean;
};

/** The words a new stamp starts with, whatever the picture. */
export const XMAS_WORDS = "Merry Christmas";

export const XMAS_DEFAULT: XmasStamp = { m: 0, k: 0, b: 0, seed: 1, words: XMAS_WORDS, mark: false };

/** The words that will be printed, cleaned up. */
export const wordsFor = (s: XmasStamp) =>
  (s.words ?? stampMotifs[s.m]?.caption ?? "").replace(/\s+/g, " ").trim().slice(0, WORDS_MAX);

const clampI = (n: number, len: number) => (Number.isInteger(n) && n >= 0 && n < len ? n : 0);

/**
 * Short enough for a link: `m.k.b.seed.mark` and then the words, if
 * they are not the picture's own. "0.2.1.7.1~Love from Montreal". Put
 * it in a link with URLSearchParams, which does the escaping.
 */
export function encodeXmas(s: XmasStamp) {
  const head = [s.m, s.k, s.b, s.seed, s.mark ? 1 : 0].join(".");
  return s.words === null ? head : `${head}~${s.words.slice(0, WORDS_MAX)}`;
}

/** `all` lets in the New Year's pictures and inks too, for a postcard;
 *  day 18's press has only its own. */
export function decodeXmas(code: string | null | undefined, all = false): XmasStamp | null {
  if (!code) return null;
  const cut = code.indexOf("~");
  const head = cut < 0 ? code : code.slice(0, cut);
  const n = head.split(".").map(Number);
  if (n.length < 4 || n.some((x) => !Number.isFinite(x))) return null;
  const words = cut < 0 ? null : code.slice(cut + 1).slice(0, WORDS_MAX);
  return {
    m: clampI(n[0], (all ? stampMotifs : christmasMotifs).length),
    k: clampI(n[1], (all ? stampInks : christmasInks).length),
    b: clampI(n[2], borders.length),
    seed: Math.max(1, Math.floor(n[3]) || 1),
    words,
    mark: n[4] === 1,
  };
}
