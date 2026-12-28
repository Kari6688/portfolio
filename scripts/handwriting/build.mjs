/**
 * A typeface from a photo of handwriting.
 *
 *   node scripts/handwriting/build.mjs sheet.jpg [second-sheet.jpg] [--proof dir]
 *
 * The sheet is six rows, in the order in segment.mjs. A second one, if
 * there is one, gives every letter another shape, used for the second of a
 * double: the two l's in "hello" are then two l's somebody wrote.
 *
 * Writes the font (public/fonts/KarimaHand.woff2) and the same outlines
 * with the path of the pen (src/components/handwriting/hand.json). With
 * --proof, also a picture of how the sheet was read, to check by eye.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import wawoff2 from "wawoff2";
import { level, readGrey, threshold, toInk } from "./image.mjs";
import { characters } from "./segment.mjs";
import { contours, crop, curves, strokes } from "./trace.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EM = 1000;
const CAP = 680;
const SIDE = 38;
const SPACE = 270;
const HANGS = new Set([..."gjpqyQJ,;()@/&'\"-"]);
/* Typed one way, written another. */
const SAME = { "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-" };

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const r1 = (n) => Math.round(n * 10) / 10;

/** The line a row was written along: through the feet, ignoring strays. */
function baseline(row) {
  const feet = row.filter((c) => !HANGS.has(c.name)).map((c) => [(c.x0 + c.x1) / 2, c.y1]);
  if (feet.length < 3) return () => median(feet.map((f) => f[1]));
  const slopes = [];
  feet.forEach((a, i) => feet.slice(i + 1).forEach((b) => slopes.push((b[1] - a[1]) / (b[0] - a[0]))));
  const m = median(slopes);
  const k = median(feet.map(([x, y]) => y - m * x));
  return (x) => m * x + k;
}

async function sheet(file, proof, n) {
  const flat = await toInk(await readGrey(file));
  const ink = await level(flat, threshold(flat));
  const cut = threshold(ink);
  const { chars, notes } = characters(ink, cut);
  const caps = chars.filter((c) => c.row < 2 && !HANGS.has(c.name));
  const scale = CAP / median(caps.map((c) => c.y1 - c.y0 + 1));
  const glyphs = {};
  for (let r = 0; r <= Math.max(...chars.map((c) => c.row)); r++) {
    const row = chars.filter((c) => c.row === r);
    const base = baseline(row);
    for (const c of row) {
      const img = crop(ink, c, cut);
      const y0 = base((c.x0 + c.x1) / 2);
      const place = ([x, y]) => [(x + img.ox - c.x0) * scale + SIDE, (y0 - (y + img.oy)) * scale];
      const pen = strokes(img, cut);
      glyphs[c.name] = {
        adv: Math.round((c.x1 - c.x0 + 1) * scale + SIDE * 2),
        paths: contours(img, cut).map((l) => curves(l).map((q) => q.map(place))),
        pen: r1(pen.pen * scale),
        lines: pen.lines.map((l) => l.map(place)),
      };
    }
  }
  if (proof) {
    const boxes = chars.map((c) =>
      `<rect x="${c.x0}" y="${c.y0}" width="${c.x1 - c.x0}" height="${c.y1 - c.y0}" fill="none" stroke="#2600ff" stroke-width="3"/>` +
      `<text x="${c.x0}" y="${c.y0 - 8}" font-size="${ink.w / 60}" fill="#e0002a">${c.name.replace(/&/g, "&amp;")}</text>`);
    await fs.mkdir(proof, { recursive: true });
    await sharp(ink.px, { raw: { width: ink.w, height: ink.h, channels: 1 } })
      .negate().toColourspace("srgb")
      .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ink.w}" height="${ink.h}">${boxes.join("")}</svg>`) }])
      .png().toFile(path.join(proof, `sheet-${n}.png`));
  }
  notes.forEach((t) => console.log(`Sheet ${n}: ${t}`));
  return glyphs;
}

const draw = (paths, dx = 0, into = new opentype.Path()) => {
  for (const loop of paths) {
    into.moveTo(Math.round(loop[0][0][0] + dx), Math.round(loop[0][0][1]));
    for (const [, a, b, c] of loop)
      into.curveTo(...[a, b, c].flatMap(([x, y]) => [Math.round(x + dx), Math.round(y)]));
    into.close();
  }
  return into;
};

/** For the page: y down, as SVG has it. */
const svg = (paths) =>
  paths.map((loop) => {
    const at = ([x, y]) => `${Math.round(x)} ${Math.round(-y)}`;
    return `M${at(loop[0][0])}${loop.map(([, a, b, c]) => `C${at(a)} ${at(b)} ${at(c)}`).join("")}Z`;
  }).join("");

async function main() {
  const args = process.argv.slice(2);
  const p = args.indexOf("--proof");
  const proof = p >= 0 ? args.splice(p, 2)[1] : null;
  if (!args.length) throw new Error("Which photo? node scripts/handwriting/build.mjs sheet.jpg [second.jpg]");
  const first = await sheet(args[0], proof, 1);
  const second = args[1] ? await sheet(args[1], proof, 2) : null;

  const make = (name, unicodes, adv, path) =>
    new opentype.Glyph({ name, ...(unicodes.length ? { unicode: unicodes[0], unicodes } : {}), advanceWidth: adv, path });
  const list = [make(".notdef", [], 500, new opentype.Path()), make("space", [32, 160], SPACE, new opentype.Path())];
  const index = {};
  for (const [ch, g] of Object.entries(first)) {
    const also = Object.entries(SAME).filter(([, to]) => to === ch).map(([from]) => from.codePointAt(0));
    index[ch] = list.length;
    list.push(make(`u${ch.codePointAt(0).toString(16).padStart(4, "0")}`, [ch.codePointAt(0), ...also], g.adv, draw(g.paths)));
  }
  const dot = first["."];
  const three = new opentype.Path();
  [0, 1, 2].forEach((i) => draw(dot.paths, dot.adv * i, three));
  list.push(make("ellipsis", [0x2026], dot.adv * 3, three));

  /* A double keeps the width of two singles, so nothing moves as it forms. */
  const doubles = [];
  if (second)
    for (const ch of Object.keys(first)) {
      if (!/[a-z0-9!.]/.test(ch)) continue;
      const a = first[ch];
      const b = second[ch];
      doubles.push({ ch, by: list.length });
      list.push(make(`${list[index[ch]].name}.double`, [], a.adv * 2, draw(b.paths, a.adv + (a.adv - b.adv) / 2, draw(a.paths))));
    }

  const font = new opentype.Font({
    familyName: "Karima Hand", styleName: "Regular", unitsPerEm: EM, ascender: 900, descender: -350, glyphs: list,
  });
  for (const { ch, by } of doubles) font.substitution.addLigature("liga", { sub: [index[ch], index[ch]], by });

  const otf = Buffer.from(font.toArrayBuffer());
  const woff2 = Buffer.from(await wawoff2.compress(otf));
  await fs.writeFile(path.join(root, "public/fonts/KarimaHand.woff2"), woff2);
  if (proof) await fs.writeFile(path.join(proof, "KarimaHand.otf"), otf);

  const page = {};
  for (const [ch, g] of Object.entries(first))
    page[ch] = {
      w: g.adv,
      d: svg(g.paths),
      pen: Math.round(g.pen),
      lines: g.lines.map((l) => l.map(([x, y]) => [Math.round(x), Math.round(-y)])),
    };
  await fs.writeFile(path.join(root, "src/components/handwriting/hand.json"), JSON.stringify(page) + "\n");
  console.log(`${Object.keys(first).length} characters, ${doubles.length} doubles, ${(woff2.length / 1024).toFixed(1)} KB.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
