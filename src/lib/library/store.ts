import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { unstable_cache } from "next/cache";
import { library } from "@/data/library";
import { command, storeReady } from "@/lib/redis";
import { fetchImage } from "@/lib/objects/cutout";
import { order, type Cover, type Recommendation, type WallBook } from "./types";

/**
 * The library: the books written in src/data/library.ts, and over them
 * whatever Karima has added or changed in the app, kept in the small
 * Redis (src/lib/redis.ts).
 *
 * Books and recommendations are a hash each, one field to a book, so two
 * saves at once cannot undo one another. Without the store the page shows
 * the written books alone.
 */
const BOOKS = "library:books:v1";
const RECS = "library:recs:v1";
const coverKey = (id: string) => `library:cover:v1:${id}`;

/** Cache tag on the list that /about shows. */
export const TAG = "library";

const MOST_RECS = 500;
const RECS_AN_HOUR = 10;

/* The file is in the order they were read, so the last one is the newest. */
const written: WallBook[] = library
  .map((b) => ({
    slug: b.slug,
    title: b.title,
    author: b.author,
    shelf: b.status === "reading" ? ("reading" as const) : ("read" as const),
    note: b.note,
    cover: b.cover,
    ground: b.ground,
    ink: b.ink,
  }))
  .reverse();

const parse = <T>(raw: unknown): T[] =>
  (Array.isArray(raw) ? raw : []).flatMap((v) => {
    try {
      return [JSON.parse(String(v)) as T];
    } catch {
      return [];
    }
  });

async function everything(): Promise<WallBook[]> {
  const kept = storeReady()
    ? parse<WallBook>(await command(["HVALS", BOOKS]))
    : [];
  const bySlug = new Map(kept.map((b) => [b.slug, b]));
  return [
    ...written.map((b) => ({ ...b, ...bySlug.get(b.slug) })),
    ...kept.filter((b) => !written.some((w) => w.slug === b.slug)),
  ]
    .filter((b) => !b.removed)
    .sort(order);
}

/** Every book, her list included. Only for a signed-in Karima. */
export async function allBooks(): Promise<WallBook[]> {
  try {
    return await everything();
  } catch {
    return [...written].sort(order);
  }
}

/** What a visitor may see: no to-be-read, and not who recommended what. */
export async function publicBooks(): Promise<WallBook[]> {
  return (await allBooks())
    .filter((b) => b.shelf !== "tbr")
    .map((b) => ({ ...b, from: undefined, added: undefined }));
}

/** Which are on the shelf, for /about, without asking on every visit. */
export const shelfSlugs = unstable_cache(
  async () => (await publicBooks()).map((b) => b.slug),
  ["library-slugs"],
  { tags: [TAG], revalidate: 3600 },
);

export async function readBook(slug: string): Promise<WallBook | null> {
  const raw = await command(["HGET", BOOKS, slug]);
  return parse<WallBook>([raw]).find(Boolean) ?? null;
}

export async function saveBook(book: WallBook) {
  await command(["HSET", BOOKS, book.slug, JSON.stringify(book)]);
}

/** A book written in the file cannot be deleted from it, so it is marked. */
export async function removeBook(slug: string) {
  if (written.some((b) => b.slug === slug)) {
    await command(["HSET", BOOKS, slug, JSON.stringify({ slug, removed: true })]);
    return true;
  }
  return Number(await command(["HDEL", BOOKS, slug])) > 0;
}

export function newSlug(title: string) {
  const words = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${words || "book"}-${randomUUID().slice(0, 4)}`;
}

/* ------------------------------------------------- recommendations */

export async function recommendations(): Promise<Recommendation[]> {
  if (!storeReady()) return [];
  try {
    return parse<Recommendation>(await command(["HVALS", RECS])).sort((a, b) =>
      b.at.localeCompare(a.at),
    );
  } catch {
    return [];
  }
}

/** A person can send a few; a script cannot fill the place up. */
export async function tooMany(ip: string) {
  const who = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  const rate = `library:rate:${who}`;
  const count = Number(await command(["INCR", rate]));
  if (count === 1) await command(["EXPIRE", rate, "3600"]);
  return (
    count > RECS_AN_HOUR || Number(await command(["HLEN", RECS])) >= MOST_RECS
  );
}

export async function keepRecommendation(title: string, from: string) {
  const id = randomUUID().replace(/-/g, "").slice(0, 12);
  const rec: Recommendation = { id, title, from, at: new Date().toISOString() };
  await command(["HSET", RECS, id, JSON.stringify(rec)]);
}

export const isRecId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{12}$/.test(v);

export async function removeRecommendation(id: string) {
  await command(["HDEL", RECS, id]);
}

/* ---------------------------------------------------------- covers */

export const isCoverPath = (s: string) =>
  /^\/api\/library\/cover\/[a-f0-9]{24}$/.test(s);

/**
 * Keeps a copy of a cover, small, so the page does not lean on the site it
 * was found on. Takes a link or the picture itself.
 */
export async function keepCover(from: string | Buffer): Promise<Cover | null> {
  const input = typeof from === "string" ? await fetchImage(from) : from;
  if (!input) return null;
  const { data, info } = await sharp(input, { limitInputPixels: 40e6 })
    .rotate()
    .resize(640, 1000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  /* What a missing cover comes back as: a single pixel. */
  if (info.width < 40 || info.height < 40) return null;
  const id = createHash("sha256").update(data).digest("hex").slice(0, 24);
  await command(["SET", coverKey(id), data.toString("base64")]);
  return { src: `/api/library/cover/${id}`, w: info.width, h: info.height };
}

export async function readCover(id: string): Promise<Buffer | null> {
  if (!storeReady() || !/^[a-f0-9]{24}$/.test(id)) return null;
  const v = await command(["GET", coverKey(id)]);
  return typeof v === "string" ? Buffer.from(v, "base64") : null;
}
