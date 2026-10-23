import type { Book } from "@/data/library";

/**
 * What a book looks like edge-on.
 *
 * A pile of books is never a stack of identical bars: a 400-page hardback
 * is three times the spine of a 120-page paperback, and no two jackets
 * are the same width. Both come out of the book's own row rather than
 * being hand-set — the page count gives the thickness, the slug gives
 * the width — so a book always looks the same and a new one needs
 * nothing but its data. They sit squarely on each other: centred, with
 * the pile straight up the middle.
 */
export type Spine = {
  /** Thickness, in px, from the page count. */
  h: number;
  /** Width of the spine as a percentage of the pile. */
  w: number;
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
  /* A hand's width of variation, no more: the books are centred on one
     axis, so a wide spread of widths reads as a crooked pile rather
     than a varied one. */
  const w = 88 + (s % 11);
  const serif = Number(book.year) < 2000 || book.format === "Hardback" || s % 3 === 0;
  return { h, w, serif };
}
