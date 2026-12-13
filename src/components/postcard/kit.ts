import type { StampSettings } from "@/components/postage/defaults";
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
  printed?: "fawns" | "bauble";
};

export const PICTURES: Picture[] = [
  { id: "street", name: "Snowy street", src: "/frost/nyc.webp", at: "50% 40%" },
  { id: "fawns", name: "Fawns", printed: "fawns" },
  { id: "window", name: "Window", src: "/frost/window-snow.webp", at: "50% 45%" },
  { id: "bauble", name: "Bauble", printed: "bauble" },
  { id: "evening", name: "Evening in", src: "/lamps/room-living.webp", at: "78% 50%" },
];

/** Stamps from day 15's press, picked for the season. */
export const STAMPS: (StampSettings & { name: string })[] = [
  { name: "Ornament", b: 0, m: 12, k: 1, seed: 3 },
  { name: "Stars", b: 0, m: 11, k: 4, seed: 5 },
  { name: "Hare", b: 1, m: 0, k: 2, seed: 2 },
  { name: "Dove", b: 2, m: 3, k: 0, seed: 4 },
  { name: "Rabbits", b: 3, m: 9, k: 1, seed: 6 },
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
