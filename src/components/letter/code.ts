/**
 * A letter, packed into the link that carries it.
 *
 * There is no server behind this yet. The whole letter rides in the
 * fragment of the URL — after the `#`, which a browser never sends
 * anywhere — so nothing is stored and nothing is logged. Everything the
 * sender picked travels as settings, not pictures: the stamp is four
 * numbers, the stitch is a pattern and a thread, the back is either a
 * pattern and a seed or a small block of ASCII.
 *
 * The opening day and the expiry ride along too, and the page holds to
 * them. Because the letter is in the link, that is a promise the page
 * keeps rather than a lock: short links backed by storage would make it
 * a real one.
 *
 * Format: one version character, then base64url. "2" is deflated JSON,
 * "3" is plain JSON for a browser without CompressionStream.
 */

import { borders, inks, motifs } from "@/components/postage/art";
import type { StampSettings } from "@/components/postage/defaults";
import { STICKERS, type StickerId } from "./stickers";

export const WAXES = {
  cranberry: { name: "Cranberry", base: "#9a1d2b", light: "#c94a4f", dark: "#5c0d17" },
  pine: { name: "Pine", base: "#1f5038", light: "#3f7d5c", dark: "#0e2c1e" },
  gold: { name: "Gold", base: "#b1832c", light: "#e0b75a", dark: "#6e4c12" },
  midnight: { name: "Midnight", base: "#25335e", light: "#4a5d94", dark: "#111a36" },
} as const;

export type Wax = keyof typeof WAXES;
export const waxIds = Object.keys(WAXES) as Wax[];

export const MOTIFS = ["holly", "star", "snowflake", "initial"] as const;
export type Motif = (typeof MOTIFS)[number];

/* ------------------------------------------------------------ type */

export const FACES = {
  editorial: { name: "Editorial", css: 'var(--font-display)', scale: 1.08 },
  montreal: { name: "Montreal", css: "var(--font-text)", scale: 1 },
  bit: { name: "Bit", css: "var(--font-bit)", scale: 1.4 },
  typewriter: { name: "Typewriter", css: '"Courier New", Courier, ui-monospace, monospace', scale: 0.95 },
} as const;
export type Face = keyof typeof FACES;
export const faceIds = Object.keys(FACES) as Face[];

/* The colour the letter is written in. */
export const INKS = {
  ink: { name: "Ink", color: "#2b2520" },
  blue: { name: "Blue", color: "#23398f" },
  red: { name: "Red", color: "#8f1d27" },
  green: { name: "Green", color: "#24523a" },
} as const;
export type InkId = keyof typeof INKS;
export const inkIds = Object.keys(INKS) as InkId[];

export const TYPE_SIZE = { min: 0.8, max: 1.5 };

/* ---------------------------------------------------------- stitch */

/* A placeholder for day 8: the patterns are simple, the shape of the
   settings is what the real stitching will fill in. */
export const STITCHES = {
  none: "None",
  running: "Running",
  cross: "Cross",
  zigzag: "Zigzag",
  blanket: "Blanket",
} as const;
export type StitchId = keyof typeof STITCHES;
export const stitchIds = Object.keys(STITCHES) as StitchId[];

export const THREADS = {
  red: { name: "Red", color: "#b3262f" },
  green: { name: "Green", color: "#2f6b45" },
  gold: { name: "Gold", color: "#b88a2c" },
  blue: { name: "Blue", color: "#2b44b4" },
} as const;
export type Thread = keyof typeof THREADS;
export const threadIds = Object.keys(THREADS) as Thread[];

/* ------------------------------------------------------------ back */

export const BACKS = {
  pine: "Pine tree",
  snow: "Snowfall",
  heart: "Heart",
  picture: "Your picture",
} as const;
export type BackKind = keyof typeof BACKS;
export const backIds = Object.keys(BACKS) as BackKind[];

export const ART = { cols: 36, rows: 18 };

export const LIMITS = { to: 40, from: 40, body: 420, art: (ART.cols + 1) * ART.rows, pieces: 40, points: 160 };

/**
 * Something put on the letter. x and y are where its middle is, as a
 * share of the sheet's width and height; r is its turn in degrees and s
 * its size against the default. A stitch is a line drawn on the sheet,
 * its points in the same shares.
 */
export type Placed = { x: number; y: number; r: number; s: number };
export type Piece =
  | ({ t: "stamp"; stamp: StampSettings } & Placed)
  | ({ t: "sticker"; id: StickerId; c: Thread } & Placed)
  | { t: "stitch"; p: StitchId; c: Thread; pts: [number, number][] };

export type Letter = {
  to: string;
  body: string;
  from: string;
  face: Face;
  /** Type size against the default, and the colour it is written in. */
  scale: number;
  ink: InkId;
  /** The border sewn round the sheet. */
  stitch: { p: StitchId; c: Thread };
  /** Stamps, stickers and stitches, in the order they were put down. */
  pieces: Piece[];
  /** `art` is only filled for a picture: the patterns are drawn from the seed. */
  back: { kind: BackKind; seed: number; art: string };
  wax: Wax;
  motif: Motif;
  /* The pour: how much wax went down, 0.5 to 1, and the seed for the
     shape of its edge, so the seal that arrives is the one pressed. */
  size: number;
  seed: number;
  /** The day it can be opened, YYYY-MM-DD, or "" for straight away. */
  opens: string;
  /** The last day the link works, YYYY-MM-DD. */
  expires: string;
};

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromB64 = (s: string) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(
    await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer(),
  );

const q = (n: number) => Math.round(n * 1000);
const uq = (v: unknown) => Math.min(1.2, Math.max(-0.2, (Number(v) || 0) / 1000));

function packPiece(p: Piece): (string | number)[] {
  if (p.t === "stitch") return ["x", p.p, p.c, ...p.pts.flatMap(([x, y]) => [q(x), q(y)])];
  const place = [q(p.x), q(p.y), Math.round(p.r), Math.round(p.s * 100)];
  if (p.t === "stamp") return ["s", p.stamp.b, p.stamp.m, p.stamp.k, p.stamp.seed, ...place];
  return ["k", p.id, p.c, ...place];
}

function unpackPiece(a: unknown): Piece | null {
  if (!Array.isArray(a)) return null;
  const place = (o: number): Placed => ({
    x: uq(a[o]),
    y: uq(a[o + 1]),
    r: (Number(a[o + 2]) || 0) % 360,
    s: Math.min(3, Math.max(0.3, (Number(a[o + 3]) || 100) / 100)),
  });
  if (a[0] === "s")
    return {
      t: "stamp",
      stamp: { b: index(a[1], borders.length), m: index(a[2], motifs.length), k: index(a[3], inks.length), seed: Number(a[4]) || 1 },
      ...place(5),
    };
  if (a[0] === "k") return { t: "sticker", id: pick(a[1], STICKERS, "star"), c: pick(a[2], threadIds, "red"), ...place(3) };
  if (a[0] === "x") {
    const pts: [number, number][] = [];
    for (let i = 3; i + 1 < a.length && pts.length < LIMITS.points; i += 2) pts.push([uq(a[i]), uq(a[i + 1])]);
    return pts.length > 1 ? { t: "stitch", p: pick(a[1], stitchIds, "running"), c: pick(a[2], threadIds, "red"), pts } : null;
  }
  return null;
}

/** The first stamp on the letter, which is the one the envelope carries. */
export const envelopeStamp = (l: Letter): StampSettings | null =>
  (l.pieces.find((p) => p.t === "stamp") as { stamp: StampSettings } | undefined)?.stamp ?? null;

export async function encode(l: Letter): Promise<string> {
  const json = JSON.stringify({
    t: l.to,
    b: l.body,
    f: l.from,
    y: [l.face, Math.round(l.scale * 100), l.ink],
    x: [l.stitch.p, l.stitch.c],
    p: l.pieces.map(packPiece),
    k: [l.back.kind, l.back.seed, l.back.kind === "picture" ? l.back.art : ""],
    w: [l.wax, l.motif, +l.size.toFixed(2), l.seed],
    o: l.opens,
    e: l.expires,
  });
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === "undefined") return "3" + toB64(raw);
  return "2" + toB64(await pipe(raw, new CompressionStream("deflate-raw")));
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const pick = <T extends string>(v: unknown, ids: readonly T[], fallback: T): T =>
  ids.includes(v as T) ? (v as T) : fallback;
const index = (v: unknown, n: number) => {
  const i = Math.floor(Number(v));
  return i >= 0 && i < n ? i : 0;
};
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

/** Null for anything that is not a letter, rather than a half-read one. */
export async function decode(code: string): Promise<Letter | null> {
  try {
    const v = code[0];
    let bytes = fromB64(code.slice(1));
    if (v === "2") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (v !== "3") return null;
    const a = JSON.parse(new TextDecoder().decode(bytes));
    if (!a || typeof a !== "object") return null;
    const body = clip(a.b, LIMITS.body);
    if (!body.trim()) return null;
    const s = Array.isArray(a.s) ? a.s : [];
    const y = Array.isArray(a.y) ? a.y : [a.y];
    const x = Array.isArray(a.x) ? a.x : [];
    const k = Array.isArray(a.k) ? a.k : [];
    const w = Array.isArray(a.w) ? a.w : [];
    return {
      to: clip(a.t, LIMITS.to),
      body,
      from: clip(a.f, LIMITS.from),
      face: pick(y[0], faceIds, "editorial"),
      scale: Math.min(TYPE_SIZE.max, Math.max(TYPE_SIZE.min, (Number(y[1]) || 100) / 100)),
      ink: pick(y[2], inkIds, "ink"),
      pieces: Array.isArray(a.p)
        ? (a.p.slice(0, LIMITS.pieces).map(unpackPiece).filter(Boolean) as Piece[])
        : s.length
          ? /* the first links carried one stamp, for the envelope */
            [
              {
                t: "stamp",
                stamp: { b: index(s[0], borders.length), m: index(s[1], motifs.length), k: index(s[2], inks.length), seed: Number(s[3]) || 1 },
                x: 0.86,
                y: 0.2,
                r: 3,
                s: 1,
              },
            ]
          : [],
      stitch: { p: pick(x[0], stitchIds, "none"), c: pick(x[1], threadIds, "red") },
      back: { kind: pick(k[0], backIds, "pine"), seed: Number(k[1]) || 1, art: clip(k[2], LIMITS.art) },
      wax: pick(w[0], waxIds, "cranberry"),
      motif: pick(w[1], MOTIFS, "holly"),
      size: Math.min(1, Math.max(0.5, Number(w[2]) || 0.8)),
      seed: Number(w[3]) || 1,
      opens: day(a.o),
      expires: day(a.e),
    };
  } catch {
    return null;
  }
}
