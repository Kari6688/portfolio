/**
 * Karima Hand: Karima's own KarimaInk, gone over in pencil.
 *
 *   node scripts/handwriting/build.mjs [--proof dir]
 *
 * KarimaInk.woff2 has the letters and the way they join: every small letter
 * comes in low on the left and leaves for the next at the same height, each
 * has a second shape so two together differ, and the last of a word gets a
 * tail. All of that is kept, its spacing and its rules included. What changes
 * is the surface: each outline is drawn again with a light, even grain.
 *
 * Writes the font (public/fonts/KarimaHand.woff2) and the path of the pencil
 * through each letter (src/components/handwriting/hand.json).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";
import sharp from "sharp";
import wawoff2 from "wawoff2";
import { contours, simplify, strokes } from "./trace.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
/** Units to the em. Smaller than KarimaInk's 2048, which sets it 1.3 larger. */
const EM = 1575;
/** The box a line sits in, in ems. useInk.ts counts on these. */
const ASCENT = 0.9;
const DESCENT = 0.45;
/** Tails are long in KarimaInk; this much of them fits a line of text. */
const TAIL = 0.75;
/** Font units to a pixel when a letter is redrawn. */
const PX = 5;
const PAD = 4;
/** How much of the paper shows through, and how much the edge frays. */
const GRAIN = 0.38;
/** Half a hairline, in pixels, and how far wider strokes come in toward it. */
const HAIR = 4;
const SLIM = 0.5;
/** Where a letter takes over from the one before it, in font units. */
const JOIN = [0, 172];
/** Where the second shapes and the endings can be typed directly. */
const FORMS = 0xe000;

/** Even noise, 0 to 1, with no patches in it, the same every time. */
function tooth(x, y) {
  const at = (i, j) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const u = x / 1.7, v = y / 1.7;
  const i = Math.floor(u), j = Math.floor(v);
  const a = u - i, b = v - j;
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

const area = (l) => Math.abs(l.reduce((s, p, i) => {
  const q = l[(i + 1) % l.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;

/** How far in from the edge each pixel of a shape is. */
function depth(ink, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = ink[i] > 127 ? 1e6 : 0;
  const near = (i, j, far) => { if (d[j] + far < d[i]) d[i] = d[j] + far; };
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      near(i, i - 1, 1); near(i, i - w, 1); near(i, i - w - 1, 1.414); near(i, i - w + 1, 1.414);
    }
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      near(i, i + 1, 1); near(i, i + w, 1); near(i, i + w + 1, 1.414); near(i, i + w - 1, 1.414);
    }
  return d;
}

/** The deepest point within `r`, which is half the width of the stroke there. */
function widest(d, w, h, r) {
  let from = d;
  for (const step of [1, w]) {
    const to = new Float32Array(w * h);
    for (let i = 0; i < to.length; i++)
      for (let k = -r; k <= r; k++) to[i] = Math.max(to[i], from[i + k * step] ?? 0);
    from = to;
  }
  return from;
}

/** One letter, redrawn: its loops, and the lines a pencil would take. */
async function pencil(glyph, joins) {
  const cmds = glyph.path.commands;
  if (!cmds.length) return null;
  const drop = (y) => (y < 0 ? y * TAIL : y);
  const d = cmds.map((c) => {
    if (c.type === "Z") return "Z";
    const pt = (x, y) => `${x} ${-drop(y)}`;
    return c.type + [c.x1 !== undefined && pt(c.x1, c.y1), c.x2 !== undefined && pt(c.x2, c.y2), pt(c.x, c.y)].filter(Boolean).join(" ");
  }).join("");
  const box = glyph.getBoundingBox();
  const x0 = Math.floor(box.x1 / PX) - PAD, y0 = Math.floor(-box.y2 / PX) - PAD;
  const w = Math.ceil(box.x2 / PX) + PAD - x0, h = Math.ceil(-drop(box.y1) / PX) + PAD - y0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x0 * PX} ${y0 * PX} ${w * PX} ${h * PX}"><rect x="-9999" y="-9999" width="29999" height="29999" fill="#000"/><path d="${d}" fill="#fff"/></svg>`;
  const ink = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer();
  const deep = depth(ink, w, h);
  const wide = widest(deep, w, h, 9);
  const px = new Uint8Array(w * h);
  for (let i = 0; i < px.length; i++) {
    const x = i % w, y = (i - x) / w;
    /* A brush's thick strokes brought in toward a pencil's one width. The
       hairlines that do the joining are left as they are. */
    const edge = deep[i] - Math.max(0, wide[i] - HAIR) * SLIM;
    /* Full in the middle of a stroke, half at its edge: the same noise
       pricks a few holes in the one and roughens the other. */
    const v = Math.max(-0.5, Math.min(0.5, (edge - 0.5) * 0.45)) + 0.12 - Math.max(0, tooth(x + x0 + 999, y + y0 + 999) - (1 - GRAIN)) * 5;
    px[i] = Math.max(0, Math.min(255, 127 + v * 220));
  }
  const place = ([x, y]) => [Math.round((x + 0.5 + x0) * PX), Math.round(-(y + 0.5 + y0) * PX)];
  const loops = contours({ px, w, h }, 127).filter((l) => area(l) > 1.6).map((l) => simplify(l, 0.32).map(place)).filter((l) => l.length > 2);
  const spot = (p) => p && [p[0] / PX - x0 - 0.5, -p[1] / PX - y0 - 0.5];
  const bone = strokes({ px: ink, w, h }, 127, joins && joins.map(spot));
  return { loops, pen: bone.pen * PX, lines: bone.lines.map((l) => simplifyLine(l).map(place)) };
}

/** An open line with only the points it needs. */
function simplifyLine(l) {
  const out = [l[0]];
  let from = 0;
  for (let to = 2; to < l.length; to++) {
    const a = l[from], b = l[to];
    const d = [b[0] - a[0], b[1] - a[1]];
    const n = d[0] ** 2 + d[1] ** 2 || 1;
    /* From the piece between them, not the line through them: a stroke
       that goes back the way it came turns at its end. */
    const far = l.slice(from + 1, to).some((p) => {
      const v = [p[0] - a[0], p[1] - a[1]];
      const k = Math.max(0, Math.min(1, (v[0] * d[0] + v[1] * d[1]) / n));
      return Math.hypot(v[0] - k * d[0], v[1] - k * d[1]) > 1.5;
    });
    if (far) {
      out.push(l[to - 1]);
      from = to - 1;
    }
  }
  out.push(l[l.length - 1]);
  return out;
}

/* -------------------------------------------------- the font, as a file */

const four = (n) => (n + 3) & ~3;

function readTables(buf) {
  const out = {};
  for (let i = 0; i < buf.readUInt16BE(4); i++) {
    const o = 12 + i * 16;
    out[buf.toString("latin1", o, o + 4)] = Buffer.from(buf.subarray(buf.readUInt32BE(o + 8), buf.readUInt32BE(o + 8) + buf.readUInt32BE(o + 12)));
  }
  return out;
}

function writeTables(tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  const e = Math.floor(Math.log2(n));
  const sum = (b) => {
    let s = 0;
    for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0))) >>> 0;
    return s;
  };
  const out = Buffer.alloc(12 + 16 * n + tags.reduce((s, t) => s + four(tables[t].length), 0));
  out.writeUInt32BE(0x00010000, 0);
  [n, 16 << e, e, 16 * n - (16 << e)].forEach((v, i) => out.writeUInt16BE(v, 4 + i * 2));
  tables.head.writeUInt32BE(0, 8);
  let at = 12 + 16 * n;
  let head = 0;
  tags.forEach((t, i) => {
    const o = 12 + 16 * i;
    out.write(t, o, "latin1");
    [sum(tables[t]), at, tables[t].length].forEach((v, k) => out.writeUInt32BE(v, o + 4 + k * 4));
    if (t === "head") head = at;
    tables[t].copy(out, at);
    at += four(tables[t].length);
  });
  out.writeUInt32BE((0xb1b0afba - sum(out)) >>> 0, head + 8);
  return out;
}

/** A glyph of straight lines only, which is all a grain needs. */
function glyf(loops) {
  const pts = loops.flat();
  const b = Buffer.alloc(four(12 + loops.length * 2 + pts.length * 5));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const least = (a) => a.reduce((m, v) => Math.min(m, v), Infinity);
  const most = (a) => a.reduce((m, v) => Math.max(m, v), -Infinity);
  const box = [least(xs), least(ys), most(xs), most(ys)];
  [loops.length, ...box].forEach((v, i) => b.writeInt16BE(v, i * 2));
  let end = -1;
  loops.forEach((l, i) => b.writeUInt16BE((end += l.length), 10 + i * 2));
  let at = 12 + loops.length * 2;
  pts.forEach(() => b.writeUInt8(1, at++));
  for (const a of [xs, ys]) {
    let was = 0;
    for (const v of a) {
      b.writeInt16BE(v - was, at);
      was = v;
      at += 2;
    }
  }
  return { b, box, n: pts.length };
}

/** The character map with the extra shapes put in at FORMS. */
function cmap(map) {
  const codes = Object.keys(map).map(Number).sort((a, b) => a - b);
  const b = Buffer.alloc(12 + 16 + codes.length * 12);
  [0, 1, 3, 10].forEach((v, i) => b.writeUInt16BE(v, i * 2));
  b.writeUInt32BE(12, 8);
  b.writeUInt16BE(12, 12);
  b.writeUInt32BE(b.length - 12, 16);
  b.writeUInt32BE(codes.length, 24);
  codes.forEach((c, i) => [c, c, map[c]].forEach((v, k) => b.writeUInt32BE(v, 28 + i * 12 + k * 4)));
  return b;
}

async function main() {
  const p = process.argv.indexOf("--proof");
  const src = Buffer.from(await wawoff2.decompress(await fs.readFile(path.join(here, "KarimaInk.woff2"))));
  const font = opentype.parse(src.buffer.slice(src.byteOffset, src.byteOffset + src.length));
  const t = readTables(src);
  const n = font.numGlyphs;

  /* Not carried over: whole words and print capitals, which are not used. */
  const glyphs = Array.from({ length: n }, (_, i) => font.glyphs.get(i));
  const skip = (g) => g.name.startsWith("hand.") || g.name.endsWith(".print");
  const named = new Map(glyphs.map((g, i) => [g.name, i]));
  const joins = (g) => named.has(`${g.name.split(".")[0]}.last`);
  const drawn = [];
  for (let i = 0; i < n; i += 24)
    drawn.push(...(await Promise.all(glyphs.slice(i, i + 24).map((g) => (skip(g) ? null : pencil(g, joins(g) && [JOIN, /\.(end|last)$/.test(g.name) ? null : [g.advanceWidth + 40, JOIN[1]]]))))));

  const loca = Buffer.alloc((n + 1) * 4);
  const parts = [];
  let at = 0;
  let points = 0;
  let mostPoints = 0;
  let mostLoops = 0;
  const all = [Infinity, Infinity, -Infinity, -Infinity];
  drawn.forEach((g, i) => {
    loca.writeUInt32BE(at, i * 4);
    if (!g?.loops.length) return;
    const { b, box, n: count } = glyf(g.loops);
    parts.push(b);
    at += b.length;
    points += count;
    mostPoints = Math.max(mostPoints, count);
    mostLoops = Math.max(mostLoops, g.loops.length);
    t.hmtx.writeInt16BE(box[0], i * 4 + 2);
    box.forEach((v, k) => (all[k] = k < 2 ? Math.min(all[k], v) : Math.max(all[k], v)));
  });
  loca.writeUInt32BE(at, n * 4);
  if (t.hhea.readUInt16BE(34) !== n) throw new Error("Expected a width for every glyph.");

  const map = {};
  glyphs.forEach((g, i) => (g.unicodes ?? []).forEach((c) => (map[c] = i)));
  const page = {};
  const add = (ch, i) => {
    const k = 1000 / EM;
    if (drawn[i])
      page[ch] = {
        w: Math.round(glyphs[i].advanceWidth * k),
        pen: Math.round(drawn[i].pen * k),
        lines: drawn[i].lines.map((l) => l.map(([x, y]) => [Math.round(x * k), Math.round(-y * k)])),
      };
  };
  for (const [c, i] of Object.entries(map)) add(String.fromCodePoint(c), i);
  /* a, then the other three shapes of it: see formsOf in useInk.ts. */
  const ends = [".alt", ".end", ".last"];
  const letters = [];
  glyphs.forEach((g) => {
    if (!g.unicode || !named.has(`${g.name}.last`)) return;
    ends.forEach((e, k) => {
      const code = FORMS + letters.length * 3 + k;
      const i = named.get(g.name + e);
      map[code] = i;
      add(String.fromCodePoint(code), i);
    });
    letters.push(String.fromCodePoint(g.unicode));
  });

  t.glyf = Buffer.concat(parts);
  t.loca = loca;
  t.cmap = cmap(map);
  t.head.writeUInt16BE(EM, 18);
  all.forEach((v, i) => t.head.writeInt16BE(v, 36 + i * 2));
  t.head.writeInt16BE(1, 50);
  t.maxp.writeUInt16BE(mostPoints, 6);
  t.maxp.writeUInt16BE(mostLoops, 8);
  const up = Math.round(ASCENT * EM), down = Math.round(DESCENT * EM);
  [up, -down, 0].forEach((v, i) => t.hhea.writeInt16BE(v, 4 + i * 2));
  [up, -down, 0].forEach((v, i) => t["OS/2"].writeInt16BE(v, 68 + i * 2));
  [up, down].forEach((v, i) => t["OS/2"].writeUInt16BE(v, 74 + i * 2));
  /* The two optional sets would find nothing to draw, so they do nothing. */
  const list = t.GSUB.readUInt16BE(8);
  for (const i of [0, 1]) t.GSUB.writeUInt16BE(0, list + t.GSUB.readUInt16BE(list + 2 + i * 2) + 4);
  for (const tag of ["fpgm", "prep", "cvt ", "gasp", "DSIG"]) delete t[tag];

  const ttf = writeTables(t);
  const woff2 = Buffer.from(await wawoff2.compress(ttf));
  await fs.writeFile(path.join(root, "public/fonts/KarimaHand.woff2"), woff2);
  await fs.writeFile(path.join(root, "src/components/handwriting/hand.json"), JSON.stringify({ letters: letters.join(""), glyphs: page }) + "\n");
  if (p > 0) await fs.writeFile(path.join(process.argv[p + 1], "KarimaHand.ttf"), ttf);
  console.log(`${drawn.filter(Boolean).length} glyphs, ${points} points, at most ${mostPoints}. ${(woff2.length / 1024).toFixed(0)} KB.`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
