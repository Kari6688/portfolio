import type { Book } from "@/data/library";

/**
 * How the books stand.
 *
 * A real shelf is not a row of identical bars: a 272-page paperback is
 * half again the spine of a 136-page one, no two are the same height, and
 * the ones next to a gap lean into it. All of that comes out of the book's
 * own row rather than being hand-placed, so adding a book to the data is
 * the whole job of adding it to the shelf.
 */
export type Standing = {
  book: Book;
  /** Its index in the data, which is what the open/close state is keyed on. */
  index: number;
  /** Height as a fraction of the tallest book. */
  scale: number;
  /** Spine thickness as a multiple of the base spine width. */
  width: number;
  /** Standing cover-out in the middle: the one being read. */
  face: boolean;
  /** Tipped into the gap the face-on book leaves, or standing square. */
  lean: "left" | "right" | null;
};

/* A stable number from the slug, so a book is always the same shape. */
function seed(slug: string) {
  let n = 0;
  for (let i = 0; i < slug.length; i += 1) n = (n * 31 + slug.charCodeAt(i)) >>> 0;
  return n;
}

/**
 * The shelf, arranged.
 *
 * The book being read stands cover-out in the middle and the rest are
 * dealt either side of it, keeping the order they were read in. Its two
 * neighbours lean towards it — not decoration but the consequence of the
 * face-on book: it is the gap in the row, and a book beside a gap falls
 * into it.
 *
 * With nothing being read the shelf is just the row, upright.
 */
export function arrange(library: Book[]): Standing[] {
  const reading = library.findIndex((b) => b.status === "reading");

  const shape = (book: Book, index: number): Standing => {
    const pages = parseInt(book.pages, 10) || 200;
    const s = seed(book.slug);
    return {
      book,
      index,
      /* Not sorted by thickness — a shelf where the heights climbed with
         the page counts would read as a chart. The jitter is off the
         slug, so it is arbitrary but never changes. */
      scale: 0.76 + ((s % 9) / 9) * 0.24,
      width: Math.min(1.75, Math.max(0.72, pages / 185)),
      face: false,
      lean: null,
    };
  };

  const rest = library
    .map(shape)
    .filter((_, i) => i !== reading);

  if (reading === -1) return rest;

  const middle = Math.ceil(rest.length / 2);
  const face: Standing = {
    ...shape(library[reading], reading),
    scale: 1,
    face: true,
  };

  const left = rest.slice(0, middle);
  const right = rest.slice(middle);

  /* The books either side of the gap tip into it. */
  if (left.length) left[left.length - 1].lean = "right";
  if (right.length) right[0].lean = "left";

  return [...left, face, ...right];
}
