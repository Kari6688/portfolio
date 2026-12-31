/**
 * A postcard, packed into the link that carries it.
 *
 * Like the letter, there is no server: the whole card rides after the
 * `#` of the link, which a browser never sends anywhere, so nothing is
 * stored and nothing is logged. Everything travels as settings — which
 * picture, the stamp's code from day 18, where it sits, the message,
 * the name, the greeting on the front and its thread, and the cloth as
 * one character a square. A link made before the greeting has none.
 * Then how the back is stitched (a patch, a border or both, and the
 * border's thread) and how the envelope is decorated, as five small
 * numbers. A link made before those opens as a patch in a plain cream
 * airmail envelope.
 *
 * A photo of your own does not travel: it is far too big for a link,
 * so a card made on one goes out on the first of the pictures instead.
 *
 * Format: one version character, then base64url. "2" is deflated JSON,
 * "3" is plain JSON for a browser without CompressionStream.
 */

import { decodeXmas, encodeXmas, type XmasStamp } from "@/components/postage/christmas";
import type { Stitches } from "./CrossStitch";
import { GREET_AT, GREET_ROT, LETTERING_DEFAULT, type Lettering } from "./Greeting";
import { cleanDeco, type Deco, packDeco } from "./envelope";
import { CLOTH, PICTURES, type StitchMode, type Thread } from "./kit";

export type Postcard = {
  /** Index into PICTURES. */
  pic: number;
  stamp: XmasStamp;
  /** False when the stamp was put back on the sheet: a card with none. */
  stamped: boolean;
  /** Where the stamp sits, in percent of the card. */
  at: { x: number; y: number };
  /** How big it is against its usual size, and how it is turned, in degrees. */
  stampScale: number;
  stampRot: number;
  message: string;
  to: string;
  /** Stitched across the front, in day 16's letters; may be empty. */
  greeting: string;
  greetThread: Thread;
  /** Where the greeting sits, in percent of the card; moved by hand. */
  greetAt: { x: number; y: number };
  greetScale: number;
  greetRot: number;
  /** How the greeting is set: day 16's face, style, material and weight. */
  greetLook: Lettering;
  stitches: Stitches;
  stitchMode: StitchMode;
  borderThread: Thread;
  /** The front shown as dots, which move under a finger. */
  dither: boolean;
  /** Null for a link made before envelopes were decorated. */
  deco: Deco | null;
  /** More stamps stuck down beside the first, under it; may be empty. */
  more: PlacedStamp[];
};

/** A stamp on the card past the first: its design, where it is, its size and turn. */
export type PlacedStamp = { stamp: XmasStamp; at: { x: number; y: number }; scale: number; rot: number };

/** How many stamps a card can carry, the first one included. */
export const STAMPS_MAX = 8;

export const LIMITS = { message: 180, to: 28, greeting: 24 };

/* One character a thread; the first four are as they always were. */
const CODE: Record<Thread, string> = {
  red: "r",
  green: "g",
  gold: "y",
  blue: "b",
  garnet: "n",
  rose: "o",
  chartreuse: "c",
  sky: "s",
  brown: "u",
  black: "k",
  white: "w",
};
const THREAD: Record<string, Thread> = Object.fromEntries(Object.entries(CODE).map(([t, c]) => [c, t as Thread]));
const MODE: Record<string, StitchMode> = { p: "patch", b: "border", 2: "both" };
const MODE_CODE: Record<StitchMode, string> = { patch: "p", border: "b", both: "2" };

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64 = (s: string) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

/** How a stamp leans when no one has turned it. */
export const STAMP_ROT = 2.5;
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

const SHAPES = ["square", "dot", "blob"] as const;
/* face, italic, bold, pixel, shape, weight in hundredths; none at the default */
const packLookRaw = (l: Lettering) => [l.face === "serif" ? 1 : 0, +l.italic, +l.bold, +l.pixel, SHAPES.indexOf(l.shape), Math.round(l.weight * 100)];
const packLook = (l: Lettering) => {
  const a = packLookRaw(l);
  const d = packLookRaw(LETTERING_DEFAULT);
  return a.every((v, i) => v === d[i]) ? undefined : a;
};
const unpackLook = (v: unknown): Lettering => {
  if (!Array.isArray(v)) return LETTERING_DEFAULT;
  return {
    face: v[0] === 1 ? "serif" : "sampler",
    italic: v[1] === 1,
    bold: v[2] === 1,
    pixel: v[3] === 1,
    shape: SHAPES[Number(v[4])] ?? "square",
    weight: Math.min(1, Math.max(0.1, Number(v[5]) / 100 || LETTERING_DEFAULT.weight)),
  };
};

export async function encode(p: Postcard): Promise<string> {
  let cloth = "";
  for (let i = 0; i < CLOTH * CLOTH; i++) {
    const s = p.stitches.get(i);
    cloth += s ? CODE[s.t] : ".";
  }
  const json = JSON.stringify({
    p: PICTURES[p.pic] ? p.pic : 0,
    s: encodeXmas({ ...p.stamp, mark: false }),
    a: [Math.round(p.at.x * 10) / 10, Math.round(p.at.y * 10) / 10],
    m: p.message.slice(0, LIMITS.message),
    t: p.to.slice(0, LIMITS.to),
    g: p.greeting.slice(0, LIMITS.greeting),
    h: CODE[p.greetThread],
    n: p.stamped ? undefined : 1,
    q: [Math.round(p.greetAt.x * 10) / 10, Math.round(p.greetAt.y * 10) / 10],
    ss: p.stampScale === 1 ? undefined : r2(p.stampScale),
    sr: p.stampRot === STAMP_ROT ? undefined : r1(p.stampRot),
    gs: p.greetScale === 1 ? undefined : r2(p.greetScale),
    gr: p.greetRot === GREET_ROT ? undefined : r1(p.greetRot),
    l: packLook(p.greetLook),
    c: p.stitchMode === "border" ? "" : cloth.replace(/\.+$/, ""),
    x: MODE_CODE[p.stitchMode],
    d: p.dither ? 1 : undefined,
    k: CODE[p.borderThread],
    e: p.deco ? packDeco(p.deco) : undefined,
    xs: p.more.length
      ? p.more.slice(0, STAMPS_MAX - 1).map((o) => [
          encodeXmas({ ...o.stamp, mark: false }),
          Math.round(o.at.x * 10) / 10,
          Math.round(o.at.y * 10) / 10,
          r2(o.scale),
          r1(o.rot),
        ])
      : undefined,
  });
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === "undefined") return "3" + toB64(raw);
  return "2" + toB64(await pipe(raw, new CompressionStream("deflate-raw")));
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const num = (v: unknown, lo: number, hi: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

/** Null for anything that is not a postcard, rather than a half-read one. */
export async function decode(code: string): Promise<Postcard | null> {
  try {
    const v = code[0];
    let bytes = fromB64(code.slice(1));
    if (v === "2") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (v !== "3") return null;
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || typeof o !== "object") return null;
    const stamp = decodeXmas(typeof o.s === "string" ? o.s : null, true);
    if (!stamp) return null;
    const a = Array.isArray(o.a) ? o.a : [];
    const stitches: Stitches = new Map();
    const cloth = clip(o.c, CLOTH * CLOTH);
    [...cloth].forEach((ch, i) => {
      const t = THREAD[ch];
      if (t) stitches.set(i, { t, delay: 0 });
    });
    const pic = Math.floor(Number(o.p));
    return {
      pic: pic >= 0 && pic < PICTURES.length ? pic : 0,
      stamp,
      at: { x: num(a[0], -20, 96, 70), y: num(a[1], -20, 96, 4) },
      stampScale: num(o.ss, 0.5, 2, 1),
      stampRot: num(o.sr, -180, 180, STAMP_ROT),
      greetScale: num(o.gs, 0.5, 2, 1),
      greetRot: num(o.gr, -180, 180, GREET_ROT),
      greetLook: unpackLook(o.l),
      message: clip(o.m, LIMITS.message),
      to: clip(o.t, LIMITS.to),
      greeting: clip(o.g, LIMITS.greeting),
      greetThread: (typeof o.h === "string" && THREAD[o.h]) || "red",
      stamped: o.n !== 1,
      greetAt: {
        x: num(Array.isArray(o.q) ? o.q[0] : undefined, 0, 100, GREET_AT.x),
        y: num(Array.isArray(o.q) ? o.q[1] : undefined, 0, 100, GREET_AT.y),
      },
      stitches,
      stitchMode: (typeof o.x === "string" && MODE[o.x]) || "patch",
      dither: o.d === 1,
      borderThread: (typeof o.k === "string" && THREAD[o.k]) || "green",
      deco: Array.isArray(o.e) ? cleanDeco(o.e) : null,
      more: Array.isArray(o.xs)
        ? o.xs.slice(0, STAMPS_MAX - 1).flatMap((x: unknown) => {
            if (!Array.isArray(x)) return [];
            const st = decodeXmas(typeof x[0] === "string" ? x[0] : null, true);
            if (!st) return [];
            return [{ stamp: st, at: { x: num(x[1], -20, 96, 70), y: num(x[2], -20, 96, 4) }, scale: num(x[3], 0.5, 2, 1), rot: num(x[4], -180, 180, STAMP_ROT) }];
          })
        : [],
    };
  } catch {
    return null;
  }
}

/** The link for a card: its own page, with the card after the `#`.
 *  `path` is the desk it was made at, which is where it opens. */
export async function linkFor(p: Postcard, path = "/postcard") {
  return `${window.location.origin}${path}/open#${await encode(p)}`;
}
