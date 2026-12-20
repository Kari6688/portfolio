import { XMAS_WORDS, type XmasStamp } from "@/components/postage/christmas";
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
  /** A small copy for the picker. */
  thumb?: string;
};

const pic = (id: string, name: string, at = "50% 50%"): Picture => ({
  id,
  name,
  src: `/postcard/pics/${id}.webp`,
  thumb: `/postcard/pics/thumb/${id}.webp`,
  at,
});

export const PICTURES: Picture[] = [
  pic("cottages", "Cottages", "58% 50%"),
  pic("sky-car", "Santa’s car"),
  pic("windows", "Lit windows", "50% 40%"),
  pic("big-window", "Big window", "32% 50%"),
  pic("forest-star", "Forest star"),
  pic("mountain", "Mountain town", "50% 55%"),
  pic("rink", "Skating rink", "50% 55%"),
  pic("night-train", "Night train"),
  pic("sleeper", "Sleeper car"),
  pic("bridge", "Park bridge"),
  pic("flatiron", "Flatiron", "50% 45%"),
  pic("cabin", "Cabin", "45% 50%"),
  pic("red-train", "Red train"),
  pic("viaduct", "Viaduct", "55% 50%"),
  pic("ducks", "Ducks", "45% 50%"),
  pic("sleigh", "Sleigh", "40% 45%"),
  pic("hare", "Hare", "45% 50%"),
];

/* The pictures the desk offers for the front, in this order. The rest
   stay in PICTURES so that a link made with one still opens on it. */
export const PICKED = ["mountain", "hare", "ducks", "viaduct", "red-train", "bridge", "sleeper"]
  .map((id) => PICTURES.findIndex((p) => p.id === id))
  .filter((i) => i >= 0);

/** Whether a picture can be shown as dots: any with a photo. */
export const canDither = (p: Picture) => !!p.src;

/** Day 18's Christmas stamps, a few of them ready to put on, each one
   printed "Merry Christmas" rather than its picture's own caption. */
const xmas = (name: string, m: number, k: number, b: number, seed: number) => ({
  name,
  stamp: { m, k, b, seed, words: XMAS_WORDS, mark: false } satisfies XmasStamp,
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
  /* and the rest of day 17's skeins, in the workshop */
  garnet: { name: "Garnet", color: floss("815") },
  rose: { name: "Light rose", color: floss("3326") },
  chartreuse: { name: "Chartreuse", color: floss("704") },
  sky: { name: "Sky blue", color: floss("3761") },
  brown: { name: "Coffee brown", color: floss("801") },
  black: { name: "Black", color: floss("310") },
  white: { name: "Snow white", color: floss("B5200") },
} as const;
export type Thread = keyof typeof THREADS;
/** Where the back is cross-stitched: a patch of aida, a border round the edge, or both. */
export type StitchMode = "patch" | "border" | "both";
/** The four on the front of the panel, and on the colour dials. */
export const threadIds: Thread[] = ["red", "green", "gold", "blue"];
/** Every skein, in the order of day 17's box. */
export const allThreads: Thread[] = ["red", "garnet", "rose", "gold", "green", "chartreuse", "blue", "sky", "brown", "black", "white"];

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
  {
    id: "gift",
    name: "Gift",
    rows: chart([
      "...........",
      "...yy.yy...",
      "....yyy....",
      ".rrrryrrrr.",
      ".rrrryrrrr.",
      ".yyyyyyyyy.",
      ".rrrryrrrr.",
      ".rrrryrrrr.",
      ".rrrryrrrr.",
      ".rrrryrrrr.",
      "...........",
    ]),
  },
  {
    id: "bell",
    name: "Bell",
    rows: chart([
      "...ggrgg...",
      ".....y.....",
      "....yyy....",
      "...yyyyy...",
      "...yyyyy...",
      "...yyyyy...",
      "..yyyyyyy..",
      "..yyyyyyy..",
      ".yyyyyyyyy.",
      "yyyyyyyyyyy",
      ".....r.....",
    ]),
  },
  {
    id: "mitten",
    name: "Mitten",
    rows: chart([
      "...........",
      "...xxxx....",
      "..xxxxxx...",
      "..xxxxxx.x.",
      "..xxxxxxxxx",
      "..xxxxxxxx.",
      "..xxxxxxx..",
      "..xxxxxx...",
      "..yyyyyy...",
      "..yyyyyy...",
      "...........",
    ]),
  },
];

export const CHART_CODE: Record<string, Thread> = { r: "red", g: "green", y: "gold", b: "blue" };

/** A chart as stitches, in the order a hand would sew them: row by row. */
export function stitchesOf(rows: string[], current: Thread): [number, Thread][] {
  const out: [number, Thread][] = [];
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === ".") return;
      out.push([r * CLOTH + c, ch === "x" ? current : CHART_CODE[ch]]);
    }),
  );
  return out;
}
