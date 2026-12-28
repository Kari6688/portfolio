import { isPaper, paperOf, type PaperId } from "./papers";

/**
 * A note between two widgets, and how it is packed into a link.
 *
 * Between two people with a room (src/lib/friend/store.ts) a note is kept
 * on the server, photo and all. Everyone else's has no server. The whole note rides after the `#` of the link,
 * which a browser never sends anywhere, so nothing is stored or logged.
 * That is also why a photo is turned into 80 by 80 black or white
 * squares: at 800 bytes, it fits in a link with everything else.
 *
 * Format: one version character, then base64url. "2" is deflated JSON,
 * "3" is plain JSON for a browser without CompressionStream.
 */

export type Point = [number, number];
/** Points are whole numbers from 0 to SIDE. */
export type Stroke = Point[];

/**
 * A picture is a photo where there is one to show, and PIC by PIC squares
 * of one bit each (1 is dark) where it has to fit in a link.
 */
export type Picture = { src?: string; bits?: Uint8Array };

export type Note = { paper: PaperId; strokes: Stroke[]; words: string; picture: Picture | null };

export type Letter = { note: Note; from: string; to: string; zone: string };

export const SIDE = 200;
export const PIC = 80;
export const LIMITS = { words: 60, name: 16, strokes: 120, points: 1500 };

export const blank = (paper: PaperId = "white"): Note => ({ paper, strokes: [], words: "", picture: null });
export const isBlank = (n: Note) => !n.strokes.length && !n.words.trim() && !n.picture;

export const pointCount = (n: Note) => n.strokes.reduce((sum, s) => sum + s.length, 0);

/** A turn sharper than this is a corner, and stays one: the cosine of 55 degrees. */
const CORNER = 0.57;

/** A stroke as a path: a curve through its points, but not round a corner. */
export function strokePath(p: Point[]): string {
  if (!p.length) return "";
  if (p.length === 1) return `M${p[0][0]} ${p[0][1]}h0.01`;
  /* The way the pen was going at each point; still at a corner and an end. */
  const going = p.map((at, i): Point => {
    if (!i || i === p.length - 1) return [0, 0];
    const [ax, ay] = [at[0] - p[i - 1][0], at[1] - p[i - 1][1]];
    const [bx, by] = [p[i + 1][0] - at[0], p[i + 1][1] - at[1]];
    const [a, b] = [Math.hypot(ax, ay) || 1, Math.hypot(bx, by) || 1];
    if ((ax * bx + ay * by) / (a * b) < CORNER) return [0, 0];
    const [x, y] = [ax / a + bx / b, ay / a + by / b];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  });
  const n = (v: number) => Math.round(v * 10) / 10;
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length; i++) {
    const [a, b, u, v] = [p[i - 1], p[i], going[i - 1], going[i]];
    const third = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
    d += `C${n(a[0] + u[0] * third)} ${n(a[1] + u[1] * third)} ${n(b[0] - v[0] * third)} ${n(b[1] - v[1] * third)} ${b[0]} ${b[1]}`;
  }
  return d;
}

/** Drops the points that a straight line already passes (Douglas-Peucker). */
export function simplify(p: Point[], slack = 0.8): Point[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  let far = 0;
  let at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [ex, ey] = [p[i][0] - a[0], p[i][1] - a[1]];
    const off = len ? Math.abs(ex * dy - ey * dx) / len : Math.hypot(ex, ey);
    if (off > far) [far, at] = [off, i];
  }
  if (far <= slack) return [a, b];
  return [...simplify(p.slice(0, at + 1), slack), ...simplify(p.slice(at), slack).slice(1)];
}

/**
 * The picture's squares as one path, joined along each row.
 *
 * `dark` picks which squares are drawn. On light paper the ink is the
 * shadows; on dark paper it has to be the lights, or the photo comes out
 * as its own negative.
 */
export function picturePath(bits: Uint8Array, dark: boolean): string {
  let d = "";
  for (let y = 0; y < PIC; y++) {
    for (let x = 0; x < PIC; x++) {
      const start = x;
      while (x < PIC && bitAt(bits, y * PIC + x) === dark) x++;
      if (x > start) d += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  }
  return d;
}

const bitAt = (bits: Uint8Array, i: number) => ((bits[i >> 3] >> (i & 7)) & 1) === 1;

/** The photo at the size it is sent: its middle square, 900px, as a JPEG. */
const SENT = 900;

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

/** A photo, cut to its middle square: to show and send, and as squares for a link. */
export async function readPhoto(file: File): Promise<Picture> {
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url);
    const cut = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(SENT, cut);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - cut) / 2, (img.naturalHeight - cut) / 2, cut, cut, 0, 0, canvas.width, canvas.height);
    return { src: canvas.toDataURL("image/jpeg", 0.8), bits: dither(img) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The photo and the doodle on it as one JPEG in base64, or null for words alone. */
export async function flatten(n: Note): Promise<string | null> {
  if (!n.picture?.src && !n.strokes.length) return null;
  const { ground, ink } = paperOf(n.paper);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SENT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, SENT, SENT);
  if (n.picture?.src) ctx.drawImage(await load(n.picture.src), 0, 0, SENT, SENT);
  ctx.scale(SENT / SIDE, SENT / SIDE);
  ctx.strokeStyle = n.picture ? ground : ink;
  ctx.lineWidth = 5;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const s of n.strokes) ctx.stroke(new Path2D(strokePath(s)));
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

/** Atkinson, in black and white. */
function dither(img: HTMLImageElement): Uint8Array {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PIC;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no canvas");
  const cut = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, PIC, PIC);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.naturalWidth - cut) / 2, (img.naturalHeight - cut) / 2, cut, cut, 0, 0, PIC, PIC);
  const { data } = ctx.getImageData(0, 0, PIC, PIC);
  const grey = new Float32Array(PIC * PIC);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  /* Stretched between its own 2nd and 98th percentile, so a dim photo
     does not come out as a black square. */
  const sorted = Float32Array.from(grey).sort();
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const range = Math.max(24, sorted[Math.floor(sorted.length * 0.98)] - low);
  for (let i = 0; i < grey.length; i++) grey[i] = ((grey[i] - low) / range) * 255;

  const bits = new Uint8Array((PIC * PIC) / 8);
  for (let y = 0; y < PIC; y++) {
    for (let x = 0; x < PIC; x++) {
      const i = y * PIC + x;
      const dark = grey[i] < 128;
      if (dark) bits[i >> 3] |= 1 << (i & 7);
      const err = (grey[i] - (dark ? 0 : 255)) / 8;
      for (const [ox, oy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
        const nx = x + ox;
        if (nx >= 0 && nx < PIC && y + oy < PIC) grey[(y + oy) * PIC + nx] += err;
      }
    }
  }
  return bits;
}

/* ------------------------------------------------------------ the link */

const toText = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const toBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** More than any note comes to. Stops a made-up link unpacking without end. */
const MOST = 40_000;

async function through(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const reader = (new Blob([bytes as BlobPart]).stream().pipeThrough(stream) as ReadableStream<Uint8Array>).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MOST) {
      void reader.cancel();
      throw new Error("too long");
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}

export async function encode(l: Letter): Promise<string> {
  const json = JSON.stringify({
    f: l.from,
    t: l.to,
    z: l.zone,
    w: l.note.words.trim(),
    c: l.note.paper,
    s: l.note.strokes.map((s) => toText(Uint8Array.from(s.flat()))),
    p: l.note.picture?.bits ? toText(l.note.picture.bits) : 0,
  });
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream === "undefined") return `3${toText(bytes)}`;
  return `2${toText(await through(bytes, new CompressionStream("deflate-raw")))}`;
}

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export const isZone = (z: unknown): z is string => {
  if (typeof z !== "string" || !z) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: z });
    return true;
  } catch {
    return false;
  }
};

/** Null for anything that is not a whole note: a link is anyone's to write. */
export async function decode(code: string): Promise<Letter | null> {
  try {
    if (code.length > MOST) return null;
    const packed = toBytes(code.slice(1));
    const bytes =
      code[0] === "2" ? await through(packed, new DecompressionStream("deflate-raw")) : code[0] === "3" ? packed : null;
    if (!bytes) return null;
    const v = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    const strokes: Stroke[] = [];
    let room = LIMITS.points;
    for (const s of Array.isArray(v.s) ? v.s.slice(0, LIMITS.strokes) : []) {
      if (typeof s !== "string") continue;
      const flat = toBytes(s);
      const points: Point[] = [];
      for (let i = 0; i + 1 < flat.length && room > 0; i += 2, room--) {
        points.push([Math.min(SIDE, flat[i]), Math.min(SIDE, flat[i + 1])]);
      }
      if (points.length) strokes.push(points);
    }
    const bits = typeof v.p === "string" ? toBytes(v.p) : null;
    const note: Note = {
      paper: isPaper(v.c) ? v.c : "white",
      strokes,
      words: line(v.w, LIMITS.words),
      picture: bits?.length === (PIC * PIC) / 8 ? { bits } : null,
    };
    if (isBlank(note)) return null;
    return { note, from: line(v.f, LIMITS.name), to: line(v.t, LIMITS.name), zone: isZone(v.z) ? v.z : "Europe/London" };
  } catch {
    return null;
  }
}
