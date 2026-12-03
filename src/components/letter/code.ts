/**
 * A letter, packed into the link that carries it.
 *
 * There is no server behind this. The whole letter rides in the fragment
 * of the URL — after the `#`, which a browser never sends anywhere — so
 * nothing is stored, nothing is logged, and nothing has to be moderated
 * or deleted later. The cost is a length limit, which a letter that fits
 * on one sheet was always going to have anyway.
 *
 * Format: one version character, then base64url. "1" is deflated JSON,
 * "0" is plain JSON for a browser without CompressionStream.
 */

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

export const LIMITS = { to: 40, from: 40, body: 420 };

export type Letter = {
  to: string;
  body: string;
  from: string;
  wax: Wax;
  motif: Motif;
  /* The pour: how much wax went down, 0.5 to 1, and the seed for the
     shape of its edge. Sent with the letter so the seal that arrives is
     the one that was pressed, not a fresh one drawn on arrival. */
  size: number;
  seed: number;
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
  const json = JSON.stringify([l.to, l.body, l.from, l.wax, l.motif, +l.size.toFixed(2), l.seed]);
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === "undefined") return "0" + toB64(raw);
  return "1" + toB64(await pipe(raw, new CompressionStream("deflate-raw")));
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

/** Null for anything that is not a letter, rather than a half-read one. */
export async function decode(code: string): Promise<Letter | null> {
  try {
    const v = code[0];
    let bytes = fromB64(code.slice(1));
    if (v === "1") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (v !== "0") return null;
    const a = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(a)) return null;
    const body = clip(a[1], LIMITS.body);
    if (!body.trim()) return null;
    return {
      to: clip(a[0], LIMITS.to),
      body,
      from: clip(a[2], LIMITS.from),
      wax: a[3] in WAXES ? a[3] : "cranberry",
      motif: MOTIFS.includes(a[4]) ? a[4] : "holly",
      size: Math.min(1, Math.max(0.5, Number(a[5]) || 0.8)),
      seed: Number(a[6]) || 1,
    };
  } catch {
    return null;
  }
}
