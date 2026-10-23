import type { Book } from "@/data/library";

/**
 * What a book looks like edge-on.
 *
 * A pile of books is never a stack of identical bars: a 400-page hardback
 * is three times the spine of a 120-page paperback, no two jackets are
 * the same width, and none of them land squarely on the one below. All
 * three come out of the book's own row rather than being hand-set — the
 * page count gives the thickness, and the slug gives the rest, so a book
 * always looks the same and a new one needs nothing but its data.
 */
export type Spine = {
  /** Thickness, in px, from the page count. */
  h: number;
  /** Width of the spine as a percentage of the pile. */
  w: number;
  /** How far it sits off centre, in px. */
  off: number;
  /** Older and hardbound titles are set in the serif. */
  serif: boolean;
};

/* A stable number from the slug: the same book is always the same shape. */
function seed(slug: string) {
  let n = 0;
  for (let i = 0; i < slug.length; i += 1) n = (n * 31 + slug.charCodeAt(i)) >>> 0;
  return n;
}

export function spine(book: Book, scale = 1): Spine {
  const pages = parseInt(book.pages, 10) || 200;
  const s = seed(book.slug);
  /* 120 pages → a hair over 1.5mm of spine at this scale; 480 → nearly
     three times that. Clamped so one outlier cannot run the pile. */
  const h = Math.round(Math.min(26, Math.max(11, 9 + pages / 22)) * scale);
  const w = 72 + (s % 26);
  const off = ((s >> 5) % 17) - 8;
  const serif = Number(book.year) < 2000 || book.format === "Hardback" || s % 3 === 0;
  return { h, w, off, serif };
}
