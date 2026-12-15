/**
 * What a stamp is made of: a border, a picture and an ink.
 *
 * Everything is drawn here by hand in a 300 × 380 sheet, the picture in
 * a 200 × 200 box of its own that each border places where it fits. A
 * picture is two colours and no more, the way a one-plate print is: `f`
 * is where the plate carries ink and `c` is a line cut back out of it
 * (an eye, the edge of a wing, the snow on a ridge). Written that way, the
 * same drawing prints as ink on paper or knocks out of a solid field of
 * ink, by swapping which colour is which.
 */

export const W = 300;
export const H = 380;

export type Motif = {
  id: string;
  name: string;
  /** What is printed under it, and its face value. */
  caption: string;
  value: string;
  /** The drawing, in a 200 × 200 box, with `f` for ink and `c` for cuts. */
  draw: (f: string, c: string) => string;
};

const stroke = (d: string, col: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, col: string) => `<path d="${d}" fill="${col}"/>`;
const ell = (cx: number, cy: number, rx: number, ry: number, col: string, rot = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ""}/>`;

/* A picture that is a file rather than paths: the white-ink copy in
   /postage when ink is white on the plate, the black-ink copy when it
   is a cut. `w` and `h` are the file's own size, so it sits in the 200 ×
   200 box at its own proportion. */
const file = (name: string, w: number, h: number, pad = 12) => (f: string) => {
  const k = Math.min((200 - pad * 2) / w, (200 - pad * 2) / h);
  const iw = w * k;
  const ih = h * k;
  const src = `/postage/${name}${f === "#fff" ? "" : "-k"}.png`;
  return `<image href="${src}" x="${(200 - iw) / 2}" y="${(200 - ih) / 2}" width="${iw}" height="${ih}"/>`;
};

export const motifs: Motif[] = [
  {
    id: "hare",
    name: "Hare",
    caption: "The Hare",
    value: "20",
    draw: (f, c) =>
      [
        /* ground and its tufts */
        stroke("M24 176 H178", f, 3.5),
        stroke("M34 176 l-4 -10 M40 176 l1 -12 M46 176 l5 -9 M150 176 l-3 -11 M156 176 l2 -13 M162 176 l6 -8 M171 176 l-2 -7", f, 2.6),
        /* the body, sat up */
        ell(92, 128, 52, 40, f),
        ell(68, 136, 38, 34, f),
        ell(126, 112, 26, 30, f, 20),
        /* head, snout and ears */
        ell(146, 86, 22, 19, f, -10),
        ell(163, 94, 11, 9, f),
        ell(128, 46, 8, 30, f, -18),
        ell(143, 48, 7.5, 29, f, 8),
        /* feet and tail */
        ell(78, 168, 32, 7, f),
        ell(138, 168, 15, 6, f),
        `<circle cx="34" cy="116" r="11" fill="${f}"/>`,
        /* cut back: eye, the line of the haunch, the inside of an ear */
        `<circle cx="151" cy="82" r="3.2" fill="${c}"/>`,
        stroke("M48 146 C52 118 76 104 104 120", c, 3),
        stroke("M131 26 C126 40 125 54 128 66", c, 2.4),
        stroke("M116 150 C118 158 122 162 128 164", c, 2.4),
      ].join(""),
  },
  {
    id: "swan",
    name: "Swan",
    caption: "The Swan",
    value: "35",
    draw: (f, c) =>
      [
        /* the water */
        stroke("M20 172 H66 M80 172 H146 M158 172 H182", f, 4),
        stroke("M38 184 H96 M110 184 H162", f, 3.2),
        stroke("M60 195 H90 M104 195 H130", f, 2.4),
        /* body, then the wing raised off it */
        fill("M24 112 C48 122 72 128 102 126 L150 122 C170 122 176 142 160 154 C140 168 70 168 42 150 C30 142 24 128 24 112 Z", f),
        fill("M34 120 C52 78 98 62 132 58 C114 80 112 108 98 128 Z", f),
        /* the neck, the head and the beak */
        stroke("M152 128 C168 110 166 84 150 70 C136 56 140 36 158 34", f, 14),
        `<circle cx="159" cy="36" r="9.5" fill="${f}"/>`,
        fill("M166 32 L186 42 L165 44 Z", f),
        /* cut back: eye and feathers */
        `<circle cx="160" cy="33" r="2.6" fill="${c}"/>`,
        stroke("M54 118 C68 94 88 80 116 72", c, 2.8),
        stroke("M66 124 C78 106 94 96 112 90", c, 2.6),
        stroke("M80 128 C88 116 98 110 108 106", c, 2.4),
        stroke("M58 148 C86 156 120 156 146 146", c, 2.2),
      ].join(""),
  },
  {
    id: "peak",
    name: "Peak",
    caption: "High Pass",
    value: "50",
    draw: (f, c) =>
      [
        /* the sun, and two birds */
        `<circle cx="160" cy="40" r="15" fill="${f}"/>`,
        stroke("M34 58 q6 -6 12 0 q6 -6 12 0", f, 2.6),
        stroke("M62 40 q5 -5 10 0 q5 -5 10 0", f, 2.4),
        /* the range */
        fill("M8 180 L58 112 L74 124 L110 50 L126 72 L138 64 L192 180 Z", f),
        /* cut back: snow on the summit, the ridges below it */
        fill("M93 86 L110 50 L126 72 L138 64 L154 98 L140 88 L128 100 L116 84 L104 98 Z", c),
        stroke("M110 54 L104 108 L92 140 L86 168", c, 2.6),
        stroke("M138 70 L144 110 L158 148", c, 2.4),
        stroke("M58 116 L64 144 L58 170", c, 2.2),
        stroke("M30 172 H70 M120 172 H176", c, 2),
      ].join(""),
  },
  {
    id: "dove",
    name: "Dove",
    caption: "Good News",
    value: "75",
    draw: (f, c) =>
      [
        /* a star overhead */
        fill("M40 26 L44 40 L58 44 L44 48 L40 62 L36 48 L22 44 L36 40 Z", f),
        fill("M40 34 L50 34 L46 44 L50 54 L40 54 L34 44 Z", f),
        /* far wing, tail, body, near wing */
        fill("M96 108 C76 84 60 64 50 46 C80 54 104 76 116 104 Z", f),
        fill("M64 122 L22 112 L28 128 L20 142 L62 132 Z", f),
        ell(102, 120, 46, 18, f, -12),
        fill("M82 112 C74 76 96 42 138 24 C126 52 124 84 116 110 Z", f),
        /* head and beak, and the sprig it carries */
        `<circle cx="148" cy="104" r="13" fill="${f}"/>`,
        fill("M159 100 L174 105 L159 110 Z", f),
        stroke("M170 108 C178 124 180 140 176 160", f, 2.6),
        ell(182, 124, 7, 3.2, f, 55),
        ell(168, 132, 7, 3.2, f, -50),
        ell(184, 144, 7, 3.2, f, 60),
        ell(170, 152, 7, 3.2, f, -55),
        /* cut back: eye, feathers, the line of the breast */
        `<circle cx="151" cy="100" r="2.6" fill="${c}"/>`,
        stroke("M96 104 C100 82 112 58 130 40", c, 2.8),
        stroke("M104 108 C108 90 116 72 126 60", c, 2.4),
        stroke("M70 120 C92 130 116 130 136 116", c, 2.2),
        stroke("M30 124 L58 126", c, 2),
      ].join(""),
  },
  {
    id: "poppy",
    name: "Poppy",
    caption: "In Bloom",
    value: "10",
    draw: file("poppy", 493, 640),
  },
  {
    id: "bud",
    name: "Buds",
    caption: "First Buds",
    value: "15",
    draw: file("bud", 200, 471),
  },
  {
    id: "daisy",
    name: "Daisy",
    caption: "Wild Daisy",
    value: "25",
    draw: file("daisy", 393, 640),
  },
  {
    id: "swallow",
    name: "Swallow",
    caption: "Airmail",
    value: "30",
    draw: file("swallow", 374, 270),
  },
  {
    id: "block-swan",
    name: "Swan, cut",
    caption: "Still Water",
    value: "40",
    draw: file("swan-block", 306, 302),
  },
  {
    id: "rabbits",
    name: "Rabbits",
    caption: "Three Hares",
    value: "45",
    draw: file("rabbits", 510, 273),
  },
  {
    id: "tulips",
    name: "Tulips",
    caption: "Two Tulips",
    value: "55",
    draw: file("tulips", 201, 119),
  },
  {
    id: "stars",
    name: "Stars",
    caption: "Night & Day",
    value: "60",
    draw: file("stars", 434, 223),
  },
  {
    id: "ornament",
    name: "Ornament",
    caption: "Fleuron",
    value: "65",
    draw: file("ornament", 249, 640),
  },
];

/* ----------------------------------------------------------- borders */

export type Border = {
  id: string;
  name: string;
  /** Torn along perforations, or a plain cut card. */
  perforated: boolean;
  /** A solid field of ink with the picture knocked out of it. */
  solid: boolean;
  /** Where the 200 × 200 picture goes: its top-left and its scale. */
  art: { x: number; y: number; s: number };
  /** The printed frame, with `f` for ink and `c` for cuts. */
  frame: (f: string, c: string) => string;
  /** Where the caption and the value sit. */
  caption: { y: number; size: number };
  value: { x: number; y: number; anchor: "start" | "end" | "middle"; size?: number };
};

/* The cartouche: an oval with its four shoulders turned in. */
const CARTOUCHE =
  "M150 40 C190 40 210 66 224 86 C216 104 228 118 244 128 C254 170 254 210 244 252 C228 262 216 276 224 294 C210 314 190 340 150 340 C110 340 90 314 76 294 C84 276 72 262 56 252 C46 210 46 170 56 128 C72 118 84 104 76 86 C90 66 110 40 150 40 Z";

export const borders: Border[] = [
  {
    id: "perf",
    name: "Perforated",
    perforated: true,
    solid: true,
    art: { x: 40, y: 64, s: 1.1 },
    frame: (f) =>
      `<rect x="28" y="28" width="244" height="324" fill="${f}"/>`,
    caption: { y: 336, size: 15 },
    value: { x: 260, y: 58, anchor: "end" },
  },
  {
    id: "oval",
    name: "Oval",
    perforated: false,
    solid: false,
    art: { x: 66, y: 88, s: 0.84 },
    frame: (f) =>
      `<ellipse cx="150" cy="170" rx="96" ry="132" fill="none" stroke="${f}" stroke-width="7"/>`,
    caption: { y: 348, size: 15 },
    value: { x: 30, y: 46, anchor: "start" },
  },
  {
    id: "double",
    name: "Double oval",
    perforated: false,
    solid: false,
    art: { x: 72, y: 94, s: 0.78 },
    frame: (f) =>
      [
        `<ellipse cx="150" cy="172" rx="98" ry="134" fill="none" stroke="${f}" stroke-width="3.2"/>`,
        `<ellipse cx="150" cy="172" rx="88" ry="124" fill="none" stroke="${f}" stroke-width="1.6"/>`,
        /* a sprig either side, on the waist */
        stroke("M26 172 h14 M30 160 l10 8 M30 184 l10 -8", f, 2.2),
        stroke("M274 172 h-14 M270 160 l-10 8 M270 184 l-10 -8", f, 2.2),
      ].join(""),
    caption: { y: 348, size: 14 },
    value: { x: 26, y: 46, anchor: "start" },
  },
  {
    id: "cartouche",
    name: "Cartouche",
    perforated: false,
    solid: false,
    art: { x: 70, y: 110, s: 0.8 },
    frame: (f) =>
      [
        `<path d="${CARTOUCHE}" fill="none" stroke="${f}" stroke-width="6"/>`,
        `<path d="${CARTOUCHE}" fill="none" stroke="${f}" stroke-width="1.6" transform="translate(150 190) scale(0.92) translate(-150 -190)"/>`,
      ].join(""),
    caption: { y: 364, size: 13 },
    value: { x: 278, y: 34, anchor: "end" },
  },
];

/* --------------------------------------------------------------- inks */

export type Ink = {
  id: string;
  name: string;
  ink: string;
  paper: string;
  /** No ink at all: the plate pressed blind into a dark card. */
  blind?: boolean;
  /** Pale ink on dark paper: laid on top rather than multiplied in. */
  light?: boolean;
};

export const inks: Ink[] = [
  { id: "cobalt", name: "Cobalt", ink: "#2b44b4", paper: "#f1eee5" },
  { id: "oxblood", name: "Oxblood", ink: "#7c2a26", paper: "#efe5d3" },
  { id: "moss", name: "Moss", ink: "#36503a", paper: "#e8e2cf" },
  { id: "soot", name: "Soot", ink: "#22201d", paper: "#f3efe6" },
  { id: "night", name: "Night", ink: "#ece2c9", paper: "#22284a", light: true },
  { id: "blind", name: "Blind", ink: "#000", paper: "#6d5a48", blind: true },
];

/* ------------------------------------------------------- perforations */

/**
 * The outline of a perforated sheet: a rectangle with half-holes bitten
 * out of every edge, evenly spaced and whole at the corners, which is
 * how a sheet tears along its comb.
 */
export function perforated(r: number, pitch: number) {
  const along = (len: number) => {
    const n = Math.max(1, Math.round((len - pitch) / pitch));
    const step = (len - pitch) / n;
    return Array.from({ length: n + 1 }, (_, i) => pitch / 2 + i * step);
  };
  const xs = along(W);
  const ys = along(H);
  let d = `M0 0`;
  for (const x of xs) d += ` L${x - r} 0 A${r} ${r} 0 0 0 ${x + r} 0`;
  d += ` L${W} 0`;
  for (const y of ys) d += ` L${W} ${y - r} A${r} ${r} 0 0 0 ${W} ${y + r}`;
  d += ` L${W} ${H}`;
  for (const x of [...xs].reverse()) d += ` L${x + r} ${H} A${r} ${r} 0 0 0 ${x - r} ${H}`;
  d += ` L0 ${H}`;
  for (const y of [...ys].reverse()) d += ` L0 ${y + r} A${r} ${r} 0 0 0 0 ${y - r}`;
  return d + " Z";
}

export const card = (radius: number) =>
  `M${radius} 0 H${W - radius} Q${W} 0 ${W} ${radius} V${H - radius} Q${W} ${H} ${W - radius} ${H} H${radius} Q0 ${H} 0 ${H - radius} V${radius} Q0 0 ${radius} 0 Z`;
