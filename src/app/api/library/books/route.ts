import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { give, line, say } from "@/lib/library/reply";
import {
  TAG,
  isCoverPath,
  isRecId,
  newSlug,
  readBook,
  removeBook,
  removeRecommendation,
  saveBook,
} from "@/lib/library/store";
import { shelves, type Cover, type Shelf, type WallBook } from "@/lib/library/types";
import { library } from "@/data/library";
import { isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";

/* Cloth colours for a book with no picture of its cover. */
const CLOTH: [string, string][] = [
  ["#2f3e34", "#efe9dc"],
  ["#d9cdb8", "#2b2620"],
  ["#7a2e2a", "#f3e6d8"],
  ["#27344d", "#e8e6df"],
  ["#c9d3cf", "#22302c"],
  ["#d98f5c", "#2a1a10"],
];

const isDate = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}(-\d\d(-\d\d)?)?$/.test(v)) return false;
  const [y, m = 1, d = 1] = v.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};

/** A cover this app kept, or the one the book already has. */
function coverOf(v: unknown, slug: string): Cover | undefined {
  const c = v as Partial<Cover> | null | undefined;
  if (typeof c?.src !== "string") return undefined;
  const own = library.find((b) => b.slug === slug)?.cover;
  if (own?.src === c.src) return own;
  const size = (n: unknown): n is number =>
    typeof n === "number" && n > 0 && n < 5000;
  return isCoverPath(c.src) && size(c.w) && size(c.h)
    ? { src: c.src, w: c.w, h: c.h }
    : undefined;
}

/**
 * POST adds a book, or with a `slug` changes one. `rec` is the
 * recommendation it came from, which is then done with. DELETE ?slug=
 * takes one off the shelf. Karima only.
 */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return say("Sign in first.", 401);
  if (!storeReady()) return say("There’s nowhere to save yet.", 503);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const title = line(b.title, 200);
  if (!title) return say("It needs a title.", 400);
  try {
    const given = typeof b.slug === "string" ? b.slug : null;
    const old = given ? await readBook(given) : null;
    const base = library.find((x) => x.slug === given);
    if (given && !old && !base) return say("That book isn’t here any more.", 404);
    const slug = given ?? newSlug(title);
    const shelf: Shelf = shelves.includes(b.shelf as Shelf) ? (b.shelf as Shelf) : "read";
    const cloth = CLOTH[title.length % CLOTH.length];
    const rating = Math.round(Number(b.rating));
    const review =
      typeof b.review === "string" ? b.review.replace(/\r\n/g, "\n").trim().slice(0, 8000) : "";
    const book: WallBook = {
      slug,
      title,
      author: line(b.author, 200),
      shelf,
      read: shelf === "read" && isDate(b.read) ? b.read : undefined,
      rating: rating >= 1 && rating <= 5 ? rating : undefined,
      favorite: b.favorite === true || undefined,
      review: review || undefined,
      /* Kept even when empty, or the file's own line would come back. */
      note: line(b.note, 600),
      cover: coverOf(b.cover, slug),
      ground: old?.ground ?? base?.ground ?? cloth[0],
      ink: old?.ink ?? base?.ink ?? cloth[1],
      from: line(b.from, 80) || undefined,
      added: old?.added ?? (base ? undefined : new Date().toISOString()),
    };
    await saveBook(book);
    if (isRecId(b.rec)) await removeRecommendation(b.rec);
    revalidateTag(TAG);
    return give(book);
  } catch {
    return say("Couldn’t save it. Try again.", 502);
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return say("Sign in first.", 401);
  if (!storeReady()) return say("There’s nowhere to save yet.", 503);
  const slug = req.nextUrl.searchParams.get("slug") ?? "";
  try {
    if (!(await removeBook(slug))) return say("That isn’t here any more.", 404);
    revalidateTag(TAG);
    return give({ ok: true });
  } catch {
    return say("Couldn’t delete it. Try again.", 502);
  }
}
