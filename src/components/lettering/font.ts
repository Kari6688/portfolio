/**
 * The face both versions are set in: seven squares tall, as wide as
 * each letter needs, drawn square by square so it reads the same as
 * pixels on a screen and as crosses on a piece of aida.
 *
 * Capitals only, the way a sampler is lettered. Lower case is set as
 * capitals rather than dropped, and anything the face has no letter
 * for is left out rather than guessed at.
 */

/** Rows: "#" is a whole square, "/" and "\\" half of one (a single
    leg, either way), "." is cloth. */
export type Glyph = string[];
export type Font = Record<string, Glyph>;

export const ROWS = 7;
/** Squares between letters, and between lines. */
export const TRACK = 1;
export const LEAD = 3;

const g = (s: string): Glyph => s.trim().split(/\s+/);

export const base: Font = {
  A: g(".###. #...# #...# ##### #...# #...# #...#"),
  B: g("####. #...# #...# ####. #...# #...# ####."),
  C: g(".###. #...# #.... #.... #.... #...# .###."),
  D: g("####. #...# #...# #...# #...# #...# ####."),
  E: g("##### #.... #.... ####. #.... #.... #####"),
  F: g("##### #.... #.... ####. #.... #.... #...."),
  G: g(".###. #...# #.... #.### #...# #...# .###."),
  H: g("#...# #...# #...# ##### #...# #...# #...#"),
  I: g("### .#. .#. .#. .#. .#. ###"),
  J: g("..### ...#. ...#. ...#. #..#. #..#. .##.."),
  K: g("#...# #..#. #.#.. ##... #.#.. #..#. #...#"),
  L: g("#.... #.... #.... #.... #.... #.... #####"),
  M: g("#...# ##.## #.#.# #.#.# #...# #...# #...#"),
  N: g("#...# ##..# #.#.# #..## #...# #...# #...#"),
  O: g(".###. #...# #...# #...# #...# #...# .###."),
  P: g("####. #...# #...# ####. #.... #.... #...."),
  Q: g(".###. #...# #...# #...# #.#.# #..#. .##.#"),
  R: g("####. #...# #...# ####. #.#.. #..#. #...#"),
  S: g(".#### #.... #.... .###. ....# ....# ####."),
  T: g("##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#.."),
  U: g("#...# #...# #...# #...# #...# #...# .###."),
  V: g("#...# #...# #...# #...# #...# .#.#. ..#.."),
  W: g("#...# #...# #...# #.#.# #.#.# #.#.# .#.#."),
  X: g("#...# #...# .#.#. ..#.. .#.#. #...# #...#"),
  Y: g("#...# #...# .#.#. ..#.. ..#.. ..#.. ..#.."),
  Z: g("##### ....# ...#. ..#.. .#... #.... #####"),
  "0": g(".###. #...# #..## #.#.# ##..# #...# .###."),
  "1": g(".#. ##. .#. .#. .#. .#. ###"),
  "2": g(".###. #...# ....# ...#. ..#.. .#... #####"),
  "3": g("####. ....# ....# .###. ....# ....# ####."),
  "4": g("...#. ..##. .#.#. #..#. ##### ...#. ...#."),
  "5": g("##### #.... ####. ....# ....# #...# .###."),
  "6": g(".###. #.... #.... ####. #...# #...# .###."),
  "7": g("##### ....# ...#. ..#.. .#... .#... .#..."),
  "8": g(".###. #...# #...# .###. #...# #...# .###."),
  "9": g(".###. #...# #...# .#### ....# ....# .###."),
  " ": g(".. .. .. .. .. .. .."),
  ".": g(". . . . . . #"),
  ",": g(".. .. .. .. .. .# #."),
  "!": g("# # # # # . #"),
  "?": g(".###. #...# ....# ...#. ..#.. ..... ..#.."),
  "'": g("# # . . . . ."),
  ":": g(". . # . . # ."),
  "-": g(".... .... .... #### .... .... ...."),
  "+": g("..... ..#.. ..#.. ##### ..#.. ..#.. ....."),
  "/": g("....# ...#. ...#. ..#.. .#... .#... #...."),
  "&": g(".##.. #..#. #.#.. .#... #.#.# #..#. .##.#"),
  "♥": g(".##.##. ####### ####### .#####. ..###.. ...#... ......."),
  "*": g("..... #.#.# .###. ##### .###. #.#.# ....."),
};

/** What a typed character is set as, or null if the face has none. */
export function setAs(ch: string, font: Font): string | null {
  const up = ch.toUpperCase();
  return font[up] ? up : null;
}

/** "<3" is a heart: there is no key for one on most keyboards. */
export const normalise = (text: string) => text.replace(/<3/g, "♥");

export type Placed = {
  /** Which character of the text this is, which is what it is keyed on. */
  index: number;
  ch: string;
  /** Top-left, in squares, from the top-left of the block. */
  x: number;
  y: number;
  w: number;
};

export type Laid = { glyphs: Placed[]; cols: number; rows: number; broke: boolean };

/**
 * Words to lines no wider than `max` squares, each line centred.
 *
 * Breaks at spaces, and inside a word only when the word on its own is
 * wider than a line.
 */
export function lay(text: string, font: Font, max: number): Laid {
  type Item = { index: number; ch: string; w: number };
  const words: Item[][] = [[]];
  [...text].forEach((c, index) => {
    if (c === " " || c === "\n") {
      if (words[words.length - 1].length) words.push([]);
      return;
    }
    const ch = setAs(c, font);
    if (!ch) return;
    words[words.length - 1].push({ index, ch, w: font[ch][0].length });
  });
  const width = (items: Item[]) =>
    items.reduce((a, it, i) => a + it.w + (i ? TRACK : 0), 0);
  const space = font[" "][0].length + TRACK * 2;

  const lines: Item[][][] = [[]];
  let broke = false;
  for (const word of words) {
    if (!word.length) continue;
    let rest = word;
    while (rest.length) {
      const line = lines[lines.length - 1];
      const used = line.reduce((a, w, i) => a + width(w) + (i ? space : 0), 0);
      const need = width(rest) + (line.length ? space : 0);
      if (used + need <= max) {
        line.push(rest);
        rest = [];
      } else if (line.length) {
        lines.push([]);
      } else {
        /* A word wider than a line: as much of it as fits, then on. */
        broke = true;
        let n = 1;
        while (n < rest.length && width(rest.slice(0, n + 1)) <= max) n++;
        line.push(rest.slice(0, n));
        rest = rest.slice(n);
        if (rest.length) lines.push([]);
      }
    }
  }
  const used = lines.filter((l) => l.length);
  const widths = used.map((l) => l.reduce((a, w, i) => a + width(w) + (i ? space : 0), 0));
  const cols = Math.max(0, ...widths);
  const glyphs: Placed[] = [];
  used.forEach((line, li) => {
    let x = Math.floor((cols - widths[li]) / 2);
    const y = li * (ROWS + LEAD);
    line.forEach((word, wi) => {
      if (wi) x += space;
      word.forEach((it, ii) => {
        if (ii) x += TRACK;
        glyphs.push({ index: it.index, ch: it.ch, x, y, w: it.w });
        x += it.w;
      });
    });
  });
  const rows = used.length ? used.length * ROWS + (used.length - 1) * LEAD : 0;
  return { glyphs, cols, rows, broke };
}
