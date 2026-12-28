/**
 * Karima's handwriting as a typeface, with the grain of the pencil in it.
 *
 *   node scripts/handwriting/build.mjs [--proof dir]
 *
 * Reads sheet.png, cuts the letters out as letters.mjs says, and writes the
 * font (public/fonts/KarimaHand.woff2) and the path of the pencil through
 * each letter (src/components/handwriting/hand.json).
 *
 * A font has no greys, so pressure becomes grain: the pencil is laid over a
 * paper tooth and only what reaches it is kept. Pressed hard it is solid,
 * lightly it breaks up, as it did on the page.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import wawoff2 from "wawoff2";
import { LETTERS, MARKS } from "./letters.mjs";
import { contours, simplify, strokes } from "./trace.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
/** Font units to a pixel of the sheet, and how far each is enlarged to trace. */
const UNIT = 17;
const UP = 5;
/** How far a letter runs under the next, in sheet pixels, so strokes meet. */
const LAP = 2;
const PAD = 3;
const X_HEIGHT = 20;

/* Typed one way, written another. */
const SAME = { "'": "\u2018\u2019", '"': "\u201c\u201d", "-": "\u2013\u2014" };

/** Smooth noise, 0 to 1, the same every time it is built. */
function tooth(x, y) {
  const at = (i, j) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (u, v) => {
    const i = Math.floor(u), j = Math.floor(v);
    const s = (t) => t * t * (3 - 2 * t);
    const a = s(u - i), b = s(v - j);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  return 0.65 * noise(x / 1.5, y / 1.5) + 0.35 * noise(x / 4 + 50, y / 4 + 50);
}

const inside = (x, y, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

/** One cut piece, enlarged, as darkness from 0 to 1. */
async function cut(poly) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const x0 = Math.min(...xs) - PAD, y0 = Math.min(...ys) - PAD;
  const w = Math.max(...xs) + PAD - x0, h = Math.max(...ys) + PAD - y0;
  const { data } = await sharp(path.join(here, "sheet.png"))
    .greyscale()
    .extend({ left: 8, top: 8, right: 8, bottom: 8, background: "#fff" })
    .toColourspace("b-w").raw().toBuffer({ resolveWithObject: true }).then(({ data: d, info }) =>
      sharp(d, { raw: { width: info.width, height: info.height, channels: info.channels } })
        .extract({ left: x0 + 8, top: y0 + 8, width: w, height: h })
        .resize(w * UP, h * UP, { kernel: "cubic", fit: "fill" })
        .extractChannel(0).raw().toBuffer({ resolveWithObject: true }));
  const W = w * UP, H = h * UP;
  const dark = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (inside(x0 + (x + 0.5) / UP, y0 + (y + 0.5) / UP, poly)) dark[y * W + x] = 1 - data[y * W + x] / 255;
  /* The start of a stroke is often barely there. Each part is brought most
     of the way up to a firm one, so it breaks into grain and still reads. */
  const near = 3 * UP;
  const rows = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let i = Math.max(0, x - near); i <= Math.min(W - 1, x + near); i += 3)
        rows[y * W + x] = Math.max(rows[y * W + x], dark[y * W + i]);
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let top = 0;
      let n = 0;
      let sum = 0;
      for (let j = Math.max(0, y - near); j <= Math.min(H - 1, y + near); j += 3) {
        sum += rows[j * W + x];
        n++;
      }
      top = sum / n;
      const d = dark[y * W + x];
      out[y * W + x] = d < 0.04 ? 0 : d * Math.min(5, Math.pow(0.85 / Math.max(0.05, top), 0.85));
    }
  dark.set(out);
  return { dark, W, H, x0, y0 };
}

const area = (l) => Math.abs(l.reduce((s, p, i) => {
  const q = l[(i + 1) % l.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;

async function letter(def) {
  const parts = [{ at: def.at, move: [0, 0] }, ...(def.also ? [def.also] : [])];
  const k = def.size ?? 1;
  const loops = [];
  const lines = [];
  const pens = [];
  for (const part of parts) {
    const p = await cut(part.at);
    const place = ([x, y]) => [
      (p.x0 + (x + 0.5) / UP + part.move[0]) * k,
      (def.base - (p.y0 + (y + 0.5) / UP + part.move[1])) * k,
    ];
    const grain = new Uint8Array(p.W * p.H);
    const whole = new Uint8Array(p.W * p.H);
    p.dark.forEach((d, i) => {
      const x = i % p.W, y = (i - x) / p.W;
      whole[i] = d > 0.2 ? 255 : 0;
      /* The tooth never reaches full height, so a firm stroke closes over. */
      const t = 0.14 + 0.86 * tooth(x + p.x0 * UP, y + p.y0 * UP);
      grain[i] = Math.max(0, Math.min(255, 127 + (d - t) * 420));
    });
    loops.push(...contours({ px: grain, w: p.W, h: p.H }, 127).filter((l) => area(l) > 2.2).map((l) => simplify(l, 0.45).map(place)));
    const s = strokes({ px: whole, w: p.W, h: p.H }, 127);
    pens.push((s.pen / UP) * k);
    lines.push(...s.lines.map((l) => l.map(place)));
  }
  return { loops, lines, pen: pens[0] };
}

/** Where a letter begins and ends, by its body and not its tail or cap. */
function sides(ch, g, def) {
  const all = g.loops.flat();
  const band = (lo, hi) => all.filter(([, y]) => y >= lo && y <= hi).map(([x]) => x);
  const cap = ch >= "A" && ch <= "Z";
  const mark = !/[a-z]/i.test(ch);
  const body = mark ? all.map(([x]) => x) : band(0, cap ? 45 : X_HEIGHT * 0.9);
  const left = Math.min(...body) - (def.l ?? (cap ? 1 : 0));
  let right = Math.max(...body);
  if (cap) right = Math.max(Math.max(...band(-1, X_HEIGHT)), Math.max(...all.map(([x]) => x)) - 9);
  return { left, adv: right - left + (def.r ?? (mark ? 0 : cap ? 0 : -LAP)) };
}

async function main() {
  const p = process.argv.indexOf("--proof");
  const proof = p > 0 ? process.argv[p + 1] : null;
  const glyph = (name, unicodes, adv, shape = new opentype.Path()) =>
    new opentype.Glyph({ name, ...(unicodes.length ? { unicode: unicodes[0], unicodes } : {}), advanceWidth: Math.round(adv), path: shape });
  const list = [glyph("space", [32, 160], 13 * UNIT)];
  const page = {};
  const all = Object.entries({ ...LETTERS, ...MARKS });
  const cutOut = await Promise.all(all.map(([, def]) => letter(def)));
  let points = 0;
  const shapeOf = (g, left, dx = 0, into = new opentype.Path()) => {
    for (const l of g.loops) {
      l.forEach(([x, y], i) => into[i ? "lineTo" : "moveTo"](Math.round((x - left) * UNIT + dx), Math.round(y * UNIT)));
      into.close();
      points += l.length;
    }
    return into;
  };
  all.forEach(([ch, def], i) => {
    const g = cutOut[i];
    const { left, adv } = sides(ch, g, def);
    const codes = [ch, ...(SAME[ch] ?? "")].map((c) => c.codePointAt(0));
    list.push(glyph(`u${codes[0].toString(16).padStart(4, "0")}`, codes, adv * UNIT, shapeOf(g, left)));
    if (ch === ".") {
      const three = new opentype.Path();
      [0, 1, 2].forEach((n) => shapeOf(g, left, n * adv * UNIT, three));
      list.push(glyph("ellipsis", [0x2026], adv * 3 * UNIT, three));
    }
    page[ch] = {
      w: Math.round(adv * UNIT),
      pen: Math.round(g.pen * UNIT),
      lines: g.lines.map((l) => l.map(([x, y]) => [Math.round((x - left) * UNIT), Math.round(-y * UNIT)])),
    };
  });
  const font = new opentype.Font({
    familyName: "Karima Hand", styleName: "Regular", unitsPerEm: 1000, ascender: 900, descender: -450,
    glyphs: [glyph(".notdef", [], 400), ...list],
  });
  const otf = Buffer.from(font.toArrayBuffer());
  const woff2 = Buffer.from(await wawoff2.compress(otf));
  await fs.writeFile(path.join(root, "public/fonts/KarimaHand.woff2"), woff2);
  await fs.writeFile(path.join(root, "src/components/handwriting/hand.json"), JSON.stringify(page) + "\n");
  if (proof) await fs.writeFile(path.join(proof, "KarimaHand.otf"), otf);
  console.log(`${all.length} characters, ${points} points, ${(woff2.length / 1024).toFixed(0)} KB.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
