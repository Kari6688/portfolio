import type { Font, Glyph } from "./font";

/**
 * A second face: a serif drawn into squares.
 *
 * Not drawn by hand like the sampler capitals. The letters are set in
 * the device's own serif at a size where each pixel is one square, and
 * a square is filled where the letter covers most of it, which is how
 * the old screen faces were cut from print ones: Times at nine points
 * turned into a few hundred decisions about which pixels stay. It has a
 * lower case and descenders, so it is taller than the sampler: eighteen
 * squares, the baseline four up from the bottom.
 */

export const SERIF_ROWS = 18;
const BASE = 14;
const SIZE = 18;
const FACE = 'Georgia, "Times New Roman", Times, serif';

const CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?':;-+/&*()\"@#%$";

let made: Font | null = null;

function cut(ctx: CanvasRenderingContext2D, ch: string): Glyph {
  const W = SIZE * 2;
  ctx.clearRect(0, 0, W, SERIF_ROWS);
  ctx.fillStyle = "#000";
  ctx.fillText(ch, 2, BASE);
  const data = ctx.getImageData(0, 0, W, SERIF_ROWS).data;
  const rows: string[] = [];
  for (let y = 0; y < SERIF_ROWS; y++) {
    let row = "";
    for (let x = 0; x < W; x++) row += data[(y * W + x) * 4 + 3] > 96 ? "#" : ".";
    rows.push(row);
  }
  /* Trim the empty columns either side; the face's own spacing is the
     one square between letters. */
  let l = W;
  let r = -1;
  for (const row of rows)
    for (let x = 0; x < W; x++)
      if (row[x] === "#") {
        l = Math.min(l, x);
        r = Math.max(r, x);
      }
  if (r < 0) return rows.map(() => "...");
  return rows.map((row) => row.slice(l, r + 1));
}

/** The serif, cut once per visit; on the client only. */
export function serif(heart: Glyph): Font {
  if (made) return made;
  const c = document.createElement("canvas");
  c.width = SIZE * 2;
  c.height = SERIF_ROWS;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `${SIZE}px ${FACE}`;
  ctx.textBaseline = "alphabetic";
  const font: Font = {};
  for (const ch of CHARS) font[ch] = cut(ctx, ch);
  font[" "] = Array.from({ length: SERIF_ROWS }, () => "....");
  /* The sampler's heart, sat on the baseline: a serif has none of its
     own that would not come out as an emoji. */
  const pad = ".".repeat(heart[0].length);
  const top = BASE - heart.length;
  font["♥"] = Array.from({ length: SERIF_ROWS }, (_, y) =>
    y >= top && y < BASE ? heart[y - top] : pad,
  );
  made = font;
  return font;
}
