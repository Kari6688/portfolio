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

export const LIMITS = { to: 40, from: 40, body: 420, art: (ART.cols + 1) * ART.rows };

export type Letter = {
  to: string;
  body: string;
  from: string;
  face: Face;
  stamp: StampSettings;
  stitch: { p: StitchId; c: Thread };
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

export async function encode(l: Letter): Promise<string> {
  const json = JSON.stringify({
    t: l.to,
    b: l.body,
    f: l.from,
    y: l.face,
    s: [l.stamp.b, l.stamp.m, l.stamp.k, l.stamp.seed],
    x: [l.stitch.p, l.stitch.c],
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
    const x = Array.isArray(a.x) ? a.x : [];
    const k = Array.isArray(a.k) ? a.k : [];
    const w = Array.isArray(a.w) ? a.w : [];
    return {
      to: clip(a.t, LIMITS.to),
      body,
      from: clip(a.f, LIMITS.from),
      face: pick(a.y, faceIds, "editorial"),
      stamp: {
        b: index(s[0], borders.length),
        m: index(s[1], motifs.length),
        k: index(s[2], inks.length),
        seed: Number(s[3]) || 1,
      },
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
