import type { XmasStamp } from "@/components/postage/christmas";
import { flosses } from "@/components/stitch/patterns";

/**
 * What a postcard is made of: a picture on the front, a stamp on it,
 * and on the back a message and a little patch of cross stitch.
 */

export type Picture = {
  id: string;
  name: string;
  /** A photo, filling the front. */
  src?: string;
  /** Where the photo is cut, as object-position. */
  at?: string;
  /** A printed card instead of a photo: drawn in the component. */
  printed?: "fawns" | "bauble" | "dots";
};

export const PICTURES: Picture[] = [
  { id: "street", name: "Snowy street", src: "/frost/nyc.webp", at: "50% 40%" },
  { id: "fawns", name: "Fawns", printed: "fawns" },
  { id: "window", name: "Window", src: "/frost/window-snow.webp", at: "50% 45%" },
  { id: "bauble", name: "Bauble", printed: "bauble" },
  { id: "evening", name: "Evening in", src: "/lamps/room-living.webp", at: "78% 50%" },
  /* last, so links made before it keep their pictures */
  { id: "dots", name: "Dot tree", printed: "dots" },
];

/** Whether a picture can be shown as dots: a photo can, and the dot tree is nothing else. */
export const canDither = (p: Picture) => !!p.src || p.printed === "dots";

/** Day 19's Christmas stamps, a few of them ready to put on. */
const xmas = (name: string, m: number, k: number, b: number, seed: number) => ({
  name,
  stamp: { m, k, b, seed, words: null, mark: false } satisfies XmasStamp,
});

export const STAMPS: { name: string; stamp: XmasStamp }[] = [
  xmas("Robin", 0, 0, 0, 3),
  xmas("Fir", 1, 1, 0, 5),
  xmas("Reindeer", 2, 2, 1, 2),
  xmas("Bauble", 4, 3, 2, 4),
  xmas("Snowflake", 6, 4, 3, 6),
  xmas("Cottage", 7, 0, 0, 7),
];

/* ------------------------------------------------------------ stitch */

/* The same DMC flosses as day 17's charts, so a patch here is sewn in
   the threads from there. */
const floss = (dmc: string) => flosses.find((f) => f.dmc === dmc)!.hex;

export const THREADS = {
  red: { name: "Red", color: floss("321") },
  green: { name: "Green", color: floss("699") },
  gold: { name: "Gold", color: floss("725") },
  blue: { name: "Blue", color: floss("312") },
} as const;
export type Thread = keyof typeof THREADS;
/** Where the back is cross-stitched: a patch of aida, a border round the edge, or both. */
export type StitchMode = "patch" | "border" | "both";
export const threadIds = Object.keys(THREADS) as Thread[];

/** The cloth: a square of aida, this many holes across. */
export const CLOTH = 11;

/* Charts, one character a cell: r g y b for a thread, x for whichever
   thread is picked, . for bare cloth. */
const chart = (rows: string[]) => rows;

export const CHARTS: { id: string; name: string; rows: string[] }[] = [
  {
    id: "heart",
    name: "Heart",
    rows: chart([
      "...........",
      "..xx...xx..",
      ".xxxx.xxxx.",
      "xxxxxxxxxxx",
      "xxxxxxxxxxx",
      ".xxxxxxxxx.",
      "..xxxxxxx..",
      "...xxxxx...",
      "....xxx....",
      ".....x.....",
      "...........",
    ]),
  },
  {
    id: "tree",
    name: "Tree",
    rows: chart([
      ".....y.....",
      "....yyy....",
      ".....g.....",
      "....ggg....",
      "...gggrg...",
      "..ggggggg..",
      "...grggg...",
      "..gggggrg..",
      ".gggrggggg.",
      ".....y.....",
      "....rrr....",
    ]),
  },
  {
    id: "star",
    name: "Star",
    rows: chart([
      ".....y.....",
      "....yyy....",
      "....yyy....",
      "yyyyyyyyyyy",
      ".yyyyyyyyy.",
      "..yyyyyyy..",
      "...yyyyy...",
      "..yyyyyyy..",
      "..yyy.yyy..",
      ".yy.....yy.",
      ".y.......y.",
    ]),
  },
  {
    id: "flake",
    name: "Snowflake",
    rows: chart([
      ".....x.....",
      ".x..xxx..x.",
      "..x..x..x..",
      "...x.x.x...",
      ".x..xxx..x.",
      "xxxxxxxxxxx",
      ".x..xxx..x.",
      "...x.x.x...",
      "..x..x..x..",
      ".x..xxx..x.",
      ".....x.....",
    ]),
  },
];

const CODE: Record<string, Thread> = { r: "red", g: "green", y: "gold", b: "blue" };

/** A chart as stitches, in the order a hand would sew them: row by row. */
export function stitchesOf(rows: string[], current: Thread): [number, Thread][] {
  const out: [number, Thread][] = [];
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === ".") return;
      out.push([r * CLOTH + c, ch === "x" ? current : CODE[ch]]);
    }),
  );
  return out;
}
