import type { Note, Point, Stroke } from "./note";

/** Something to say on a day when the words don't come. */
export const kindWords = [
  "Thinking of you",
  "No need to reply. Just hi.",
  "You’re doing better than you think",
  "Saw a dog you would have loved",
  "Proud of you",
  "I miss your laugh",
  "Same moon, at least",
  "Eat something nice today",
];

const curve = (n: number, f: (t: number) => Point): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n).map(Math.round) as Point);

const heart = (cx: number, cy: number, r: number): Point[] =>
  curve(36, (t) => {
    const a = t * Math.PI * 2;
    return [
      cx + (r * 16 * Math.sin(a) ** 3) / 16,
      cy - (r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16,
    ];
  });
const ring = (cx: number, cy: number, r: number): Point[] =>
  curve(26, (t) => [cx + r * Math.cos(t * 6.6 - 1.4), cy + r * 0.96 * Math.sin(t * 6.6 - 1.4)]);
const smile: Stroke[] = [
  ring(100, 104, 48),
  [[84, 90], [84, 99]],
  [[115, 89], [115, 98]],
  curve(12, (t) => [78 + t * 44, 114 + Math.sin(t * Math.PI) * 18]),
];
const sun: Stroke[] = [
  ring(100, 104, 26),
  ...Array.from({ length: 9 }, (_, i): Stroke => {
    const a = (i / 9) * Math.PI * 2;
    const at = (r: number): Point => [Math.round(100 + r * Math.cos(a)), Math.round(104 + r * Math.sin(a))];
    return [at(38), at(i % 2 ? 52 : 58)];
  }),
];

/** What comes back, in turn. */
export const replies: Note[] = [
  { paper: "pink", strokes: [heart(100, 98, 46)], words: "", picture: null },
  { paper: "yellow", strokes: smile, words: "", picture: null },
  { paper: "green", strokes: [], words: "You made my day", picture: null },
  { paper: "yellow", strokes: sun, words: "", picture: null },
];

/** The two on the wall's tile. */
export const tileNotes: [Note, Note] = [
  { paper: "blue", strokes: [heart(116, 82, 40)], words: "", picture: null },
  { paper: "yellow", strokes: [], words: "Proud of you", picture: null },
];
