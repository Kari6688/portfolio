/**
 * New Year pictures and inks for the stamp press, for the New Year
 * postcard (/new-year). Drawn as day 18's are: by hand in a 200 × 200
 * box, `f` where the plate carries ink and `c` for a line cut back out.
 *
 * They follow the Christmas ones in the lists a stamp's code points into
 * (see christmas.ts), so only ever add to the end of either list: a link
 * someone was sent names its stamp by its place there.
 */

import type { Ink, Motif } from "./art";

const r1 = (n: number) => Math.round(n * 10) / 10;
const stroke = (d: string, col: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, col: string) => `<path d="${d}" fill="${col}"/>`;
const dot = (cx: number, cy: number, r: number, col: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;
const ringOf = (cx: number, cy: number, r: number, col: string, w: number) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`;

const polar = (cx: number, cy: number, r: number, turn: number) => {
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return [r1(cx + Math.cos(a) * r), r1(cy + Math.sin(a) * r)] as const;
};

/** A firework: spokes from near its middle, a spark at the end of each. */
function burst(cx: number, cy: number, r: number, n: number, col: string, w: number, inner = 0.3) {
  let d = "";
  let sparks = "";
  for (let i = 0; i < n; i++) {
    /* every other spoke falls short */
    const R = i % 2 ? r * 0.7 : r;
    const [x0, y0] = polar(cx, cy, r * inner, i / n);
    const [x1, y1] = polar(cx, cy, R, i / n);
    d += `M${x0} ${y0} L${x1} ${y1} `;
    sparks += dot(x1, y1, w * (i % 2 ? 0.9 : 1.25), col);
  }
  return stroke(d.trim(), col, w) + sparks;
}

/** A four-point twinkle. */
const twinkle = (x: number, y: number, r: number, col: string) =>
  fill(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`, col);

/** A coupe, tipped to one side about the foot of its bowl. */
const coupe = (f: string, c: string) =>
  [
    fill("M-34 -40 H34 C34 -12 18 2 0 2 C-18 2 -34 -12 -34 -40 Z", f),
    stroke("M0 0 V52", f, 5.5),
    fill("M-24 60 Q0 46 24 60 Z", f),
    stroke("M-27 -28 Q-13 -33 0 -28 T27 -28", c, 2.6),
    dot(-10, -17, 2.4, c),
    dot(4, -12, 2, c),
    dot(13, -20, 2.4, c),
  ].join("");

export const newYearMotifs: Motif[] = [
  {
    id: "fireworks",
    name: "Fireworks",
    caption: "Happy New Year",
    value: "27",
    draw: (f, c) =>
      [
        burst(88, 70, 60, 20, f, 4),
        burst(162, 44, 28, 14, f, 2.8),
        burst(168, 116, 20, 12, f, 2.4),
        twinkle(20, 24, 9, f),
        twinkle(24, 122, 7, f),
        /* the roofs under it */
        fill("M4 188 V158 H22 V146 H40 V160 H54 L66 142 L78 160 V134 H98 V152 H112 V164 H126 V140 H132 V126 H136 V140 H146 V158 H164 V148 H182 V162 H196 V188 Z", f),
        /* cut back: the lit windows */
        ...[
          [12, 168], [28, 156], [28, 170], [62, 164], [84, 144], [84, 158], [90, 172], [104, 168], [134, 150], [140, 164], [156, 170], [172, 158], [186, 172],
        ].map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="6" fill="${c}"/>`),
      ].join(""),
  },
  {
    id: "midnight",
    name: "Clock",
    caption: "Happy New Year",
    value: "12",
    draw: (f, c) =>
      [
        dot(100, 102, 80, f),
        fill("M86 24 L100 6 L114 24 Z", f),
        dot(100, 8, 6, f),
        ringOf(100, 102, 70, c, 2.6),
        /* the hours, longer at the quarters */
        ...Array.from({ length: 12 }, (_, i) => {
          const [x0, y0] = polar(100, 102, i % 3 ? 56 : 50, i / 12);
          const [x1, y1] = polar(100, 102, 63, i / 12);
          return stroke(`M${x0} ${y0} L${x1} ${y1}`, c, i % 3 ? 3.2 : 5.4);
        }),
        /* a breath before midnight */
        stroke("M100 102 L83 70", c, 7),
        stroke("M100 102 L94.5 50", c, 4.4),
        dot(100, 102, 6.5, c),
        twinkle(24, 24, 11, f),
        twinkle(178, 30, 9, f),
        twinkle(184, 178, 8, f),
        twinkle(18, 176, 8, f),
      ].join(""),
  },
  {
    id: "cheers",
    name: "Coupes",
    caption: "Happy New Year",
    value: "20",
    draw: (f, c) =>
      [
        `<g transform="translate(62 116) rotate(15)">${coupe(f, c)}</g>`,
        `<g transform="translate(138 116) rotate(-15)">${coupe(f, c)}</g>`,
        /* the clink, and what jumps out of the glasses */
        stroke("M100 58 V26 M86 60 L74 34 M114 60 L126 34", f, 4),
        dot(100, 14, 4.5, f),
        dot(68, 22, 4, f),
        dot(132, 22, 4, f),
        dot(46, 42, 3, f),
        dot(154, 42, 3, f),
        twinkle(24, 30, 9, f),
        twinkle(176, 30, 9, f),
      ].join(""),
  },
  {
    id: "year",
    name: "2027",
    caption: "Happy New Year",
    value: "27",
    draw: (f, c) => {
      /* set in tape: each figure one fat line with a thin one cut down it */
      const two = "M0 22 C0 -6 46 -6 46 22 C46 42 0 52 0 76 H48";
      const nought = "M24 0 C54 0 54 76 24 76 C-6 76 -6 0 24 0 Z";
      const seven = "M0 2 H48 C32 26 22 48 20 76";
      const at = (x: number, y: number, d: string) =>
        `<g transform="translate(${x} ${y})">${stroke(d, f, 17)}${stroke(d, c, 2.6)}</g>`;
      return [at(38, 14, two), at(114, 14, nought), at(38, 110, two), at(114, 110, seven), twinkle(12, 100, 9, f), twinkle(188, 100, 9, f)].join("");
    },
  },
  {
    id: "mirror-ball",
    name: "Mirror ball",
    caption: "Happy New Year",
    value: "30",
    draw: (f, c) =>
      [
        stroke("M100 0 V34", f, 3),
        `<rect x="90" y="30" width="20" height="12" rx="2" fill="${f}"/>`,
        dot(100, 108, 68, f),
        /* its tiles: rows across, and seams that curve round it */
        ...[-46, -24, 0, 24, 46].map((dy) => {
          const half = Math.sqrt(68 * 68 - dy * dy);
          return stroke(`M${r1(100 - half)} ${108 + dy} Q100 ${r1(108 + dy * 1.22)} ${r1(100 + half)} ${108 + dy}`, c, 2.2);
        }),
        ...[16, 40, 58].map((rx) => `<ellipse cx="100" cy="108" rx="${rx}" ry="68" fill="none" stroke="${c}" stroke-width="2.2"/>`),
        /* tiles that have caught the light */
        `<rect x="64" y="87" width="17" height="19" fill="${c}"/>`,
        `<rect x="119" y="111" width="18" height="19" fill="${c}"/>`,
        `<rect x="87" y="65" width="24" height="16" fill="${c}"/>`,
        twinkle(26, 50, 15, f),
        twinkle(176, 62, 12, f),
        twinkle(180, 160, 14, f),
        twinkle(22, 164, 10, f),
      ].join(""),
  },
  {
    id: "bottle",
    name: "Bottle",
    caption: "Happy New Year",
    value: "35",
    draw: (f, c) =>
      [
        `<g transform="translate(78 124) rotate(24)">${[
          fill("M-26 66 V-4 C-26 -26 -11 -28 -11 -50 V-70 H11 V-50 C11 -28 26 -26 26 -4 V66 Q0 72 -26 66 Z", f),
          `<rect x="-14" y="-76" width="28" height="9" rx="3" fill="${f}"/>`,
          /* the foil's edge, the label and its star */
          stroke("M-13 -40 Q0 -35 13 -40", c, 2.6),
          `<rect x="-19" y="6" width="38" height="38" fill="${c}"/>`,
          twinkle(0, 25, 13, f),
        ].join("")}</g>`,
        /* the cork, away, and what follows it */
        `<rect x="150" y="6" width="17" height="20" rx="4" fill="${f}" transform="rotate(38 158 16)"/>`,
        stroke("M116 46 L128 28 M124 52 L146 42 M106 42 L106 22", f, 4),
        dot(136, 18, 4, f),
        dot(158, 48, 4.5, f),
        dot(98, 12, 3.6, f),
        dot(146, 66, 3.4, f),
        dot(172, 66, 3, f),
        twinkle(168, 116, 14, f),
        twinkle(150, 158, 9, f),
        twinkle(24, 44, 11, f),
      ].join(""),
  },
];

export const newYearInks: Ink[] = [
  { id: "silver", name: "Silver on midnight", ink: "#dbe4f2", paper: "#171f43", light: true },
  { id: "champagne", name: "Champagne", ink: "#94681f", paper: "#f7efdc" },
  { id: "noir", name: "Gold on black", ink: "#e0bb68", paper: "#17161b", light: true },
  { id: "midnight", name: "Midnight blue", ink: "#22305f", paper: "#eef0f3" },
  { id: "blush", name: "Blush on plum", ink: "#f4cfc9", paper: "#472338", light: true },
];
