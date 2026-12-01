/**
 * Turns the city maps for /coffee into ascii art.
 *
 *   node scripts/build-city-ascii.mjs            # every city
 *   node scripts/build-city-ascii.mjs montreal   # just one
 *
 * Each city is first drawn by build-city-maps.mjs in its `signal` style —
 * water black, land a dim grey, the bigger roads white, faint rings off
 * the shore — and that picture is handed to ascii.rest's `drawing()`,
 * which shades it into characters. Bright becomes dense, so the roads
 * come out as @ and #, the land as dots and colons, and the water as
 * nothing at all but the rings.
 *
 * Writes src/data/coffee-ascii.json: per city, its rows of characters,
 * cropped to exactly the area the map covers so a pin placed by
 * percentage lands on the same street it would on the picture.
 *
 * Needs the same network as build-city-maps.mjs the first time a city is
 * drawn (its tiles are cached after that).
 */
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { drawing } from "ascii.rest/kit";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIGNAL = path.join(ROOT, "scripts", ".map-cache", "signal");
const OUT = path.join(ROOT, "src", "data", "coffee-ascii.json");

/* Columns across. Enough for the main roads to read as lines, few enough
   that each character is still a mark rather than a texture. */
const COLS = 96;
/* Light to dense; the space first, so open water stays empty. */
const RAMP = " .:-=+*#%@";

const cities = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["montreal", "toronto", "newyork"];

async function toAscii(rgba, width, height) {
  return drawing(rgba, width, height, {
    width: COLS,
    style: "shade",
    color: false,
    background: "keep",
    ramp: RAMP,
  }).art;
}

/*
  drawing() puts a margin round what it draws. To crop it off exactly,
  draw a plain white sheet the same size the same way: everything that
  comes out as a character is the picture's area, and its bounds are the
  crop.
*/
async function pictureBounds(width, height) {
  const white = new Uint8ClampedArray(width * height * 4).fill(255);
  const art = await toAscii(white, width, height);
  let top = Infinity, bottom = -1, left = Infinity, right = -1;
  art.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== " ") {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  });
  return { top, bottom, left, right };
}

const existing = existsSync(OUT) ? JSON.parse(await readFile(OUT, "utf8")) : {};

for (const key of cities) {
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build-city-maps.mjs"), key], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, MAP_STYLE: "signal", MAP_OUT: SIGNAL },
  });

  const { data, info } = await sharp(path.join(SIGNAL, `${key}-signal.webp`))
    .flatten({ background: "#000000" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const art = await toAscii(new Uint8ClampedArray(data), info.width, info.height);
  const b = await pictureBounds(info.width, info.height);
  const rows = art
    .slice(b.top, b.bottom + 1)
    .map((row) => row.padEnd(b.right + 1).slice(b.left, b.right + 1).replace(/\s+$/, ""));

  existing[key] = { cols: b.right - b.left + 1, rows: rows.length, art: rows.join("\n") };
  console.log(`${key}: ${existing[key].cols}×${existing[key].rows} characters`);
}

await writeFile(OUT, JSON.stringify(existing, null, 2) + "\n");
console.log(`→ ${path.relative(ROOT, OUT)}`);
