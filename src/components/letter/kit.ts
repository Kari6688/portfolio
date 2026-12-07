import { ART, type BackKind } from "./code";

/* ------------------------------------------------------------ dates */

/* Days are kept as YYYY-MM-DD and read in whoever's local time is
   looking, so "Christmas Day" opens on Christmas morning wherever the
   letter has got to. */

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fromYmd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const today = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};

/** The next time this month and day comes round, today counting. */
const next = (month: number, date: number) => {
  const t = today();
  const d = new Date(t.getFullYear(), month, date);
  return d < t ? new Date(t.getFullYear() + 1, month, date) : d;
};

export type When = "now" | "eve" | "christmas" | "boxing" | "newyear" | "custom";

export const WHEN: { id: When; label: string }[] = [
  { id: "now", label: "Straight away" },
  { id: "eve", label: "Christmas Eve" },
  { id: "christmas", label: "Christmas Day" },
  { id: "boxing", label: "After Christmas" },
  { id: "newyear", label: "New Year's Day" },
  { id: "custom", label: "Pick a day" },
];

export function opensOn(when: When, custom: string): string {
  switch (when) {
    case "eve":
      return ymd(next(11, 24));
    case "christmas":
      return ymd(next(11, 25));
    case "boxing":
      return ymd(next(11, 26));
    case "newyear":
      return ymd(next(0, 1));
    case "custom":
      return custom && fromYmd(custom) > today() ? custom : "";
    default:
      return "";
  }
}

/*
 * How long the link keeps working. Every choice runs past the holidays:
 * a letter written in early December for Christmas Day still opens on
 * the day and for weeks after, and "the holidays" means to the end of
 * January after whichever Christmas comes next, or a month after it
 * opens if that is later.
 */
export type Lasts = "holidays" | "months" | "year";

export const LASTS: { id: Lasts; label: string }[] = [
  { id: "holidays", label: "Through the holidays" },
  { id: "months", label: "Three months" },
  { id: "year", label: "A year" },
];

/** The link's last day, counted from the day it can first be opened. */
export function expiresOn(opens: string, lasts: Lasts) {
  const from = opens ? fromYmd(opens) : today();
  if (lasts === "year") return ymd(addDays(from, 365));
  if (lasts === "months") return ymd(addDays(from, 91));
  const t = today();
  const endOfJanuary = new Date(t.getFullYear() + (t.getMonth() === 0 ? 0 : 1), 0, 31);
  const month = addDays(from, 30);
  return ymd(month > endOfJanuary ? month : endOfJanuary);
}

/** The moment it opens: midnight at the start of the day. */
export const openAt = (opens: string) => (opens ? fromYmd(opens).getTime() : 0);
/** The moment it stops: midnight at the end of the last day. */
export const expireAt = (expires: string) =>
  expires ? addDays(fromYmd(expires), 1).getTime() : Infinity;

export const longDay = (s: string) =>
  fromYmd(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const shortDay = (s: string) =>
  fromYmd(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();

export function untilParts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** "in 18 days", "tomorrow", "today". */
export function fromNow(s: string) {
  const n = Math.round((fromYmd(s).getTime() - today().getTime()) / 86400000);
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  return `in ${n} days`;
}

/* ------------------------------------------------------- ASCII backs */

const rng = (seed: number) => {
  let s = (Math.floor(seed) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

const blank = () => Array.from({ length: ART.rows }, () => Array<string>(ART.cols).fill(" "));
const put = (g: string[][], x: number, y: number, c: string) => {
  if (y >= 0 && y < ART.rows && x >= 0 && x < ART.cols) g[y][x] = c;
};
const text = (g: string[][]) => g.map((r) => r.join("")).join("\n");

function pine(seed: number) {
  const r = rng(seed);
  const g = blank();
  const cx = ART.cols / 2;
  for (let i = 0; i < 40; i++) put(g, Math.floor(r() * ART.cols), Math.floor(r() * ART.rows), r() < 0.5 ? "." : "'");
  put(g, cx - 1, 1, "\\");
  put(g, cx, 1, "|");
  put(g, cx + 1, 1, "/");
  put(g, cx - 1, 2, "-");
  put(g, cx, 2, "*");
  put(g, cx + 1, 2, "-");
  for (let y = 3; y < 15; y++) {
    const w = Math.floor((y - 2) * 1.15) - (y % 4 === 0 ? 1 : 0);
    for (let x = -w; x <= w; x++) {
      const edge = x === -w ? "/" : x === w ? "\\" : null;
      const c = edge ?? (r() < 0.14 ? "o" : r() < 0.08 ? "@" : r() < 0.5 ? "^" : "*");
      put(g, Math.round(cx + x), y, c);
    }
  }
  for (let y = 15; y < 17; y++) for (let x = -1; x <= 1; x++) put(g, cx + x, y, "#");
  for (let x = 0; x < ART.cols; x++) put(g, x, 17, r() < 0.7 ? "~" : "_");
  return text(g);
}

function snow(seed: number) {
  const r = rng(seed);
  const g = blank();
  const flakes = ["*", "+", ".", "'", "*", "o"];
  for (let i = 0; i < 110; i++) put(g, Math.floor(r() * ART.cols), Math.floor(r() * 15), flakes[Math.floor(r() * flakes.length)]);
  /* drifts along the bottom */
  for (let x = 0; x < ART.cols; x++) {
    const h = Math.round(1.5 + Math.sin(x / 4 + seed) * 1.2 + r() * 0.6);
    for (let y = ART.rows - h; y < ART.rows; y++) put(g, x, y, y === ART.rows - h ? "_" : "#");
  }
  return text(g);
}

function heart(seed: number) {
  const r = rng(seed);
  const g = blank();
  for (let y = 0; y < ART.rows; y++) {
    for (let x = 0; x < ART.cols; x++) {
      /* the heart curve, with cells twice as tall as they are wide */
      const u = (x - ART.cols / 2 + 0.5) / 11;
      const v = -(y - ART.rows / 2 + 1) / 6.2;
      const f = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
      if (f <= 0) put(g, x, y, f > -0.05 ? "o" : r() < 0.2 ? "x" : "o");
      else if (r() < 0.05) put(g, x, y, ".");
    }
  }
  return text(g);
}

export function backArt(kind: BackKind, seed: number, picture: string) {
  if (kind === "picture") return picture || heart(seed);
  if (kind === "snow") return snow(seed);
  if (kind === "heart") return heart(seed);
  return pine(seed);
}

/* Lightest to darkest, for ink on paper: a dark pixel gets a dense glyph. */
const RAMP = " .:-=+*#%@";

/**
 * A photo, turned into a block of type small enough to travel in the
 * link. The picture is cropped square, because a character cell is
 * about twice as tall as it is wide, then read one cell at a time and
 * stretched so its darkest and lightest cells use the whole ramp. The
 * photo itself never leaves the sender's browser.
 */
export async function pictureToAscii(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = ART.cols;
  c.height = ART.rows;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const side = Math.min(bmp.width, bmp.height);
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, ART.cols, ART.rows);
  const { data } = ctx.getImageData(0, 0, ART.cols, ART.rows);
  const lum: number[] = [];
  for (let i = 0; i < data.length; i += 4) lum.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
  const lo = Math.min(...lum);
  const hi = Math.max(...lum);
  const rows: string[] = [];
  for (let y = 0; y < ART.rows; y++) {
    let row = "";
    for (let x = 0; x < ART.cols; x++) {
      const t = hi > lo ? (lum[y * ART.cols + x] - lo) / (hi - lo) : 0.5;
      row += RAMP[Math.min(RAMP.length - 1, Math.floor((1 - t) * RAMP.length))];
    }
    rows.push(row);
  }
  return rows.join("\n");
}
