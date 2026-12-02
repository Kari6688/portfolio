import type { Book } from "@/data/library";

/**
 * How a book stands on the shelf.
 *
 * A real shelf is not a row of identical bars: a 400-page hardback is
 * three times the spine of a 120-page paperback and no two are the same
 * height. Both come out of the book's own row rather than being
 * hand-placed — the page count gives the thickness and the slug gives the
 * height — so adding a book to the data is the whole job of adding it to
 * the shelf, photograph or no photograph.
 *
 * A book with a photographed spine takes its width from the photograph
 * instead: a picture of a spine already knows how thick that book is, and
 * guessing over the top of it would set the image at the wrong shape.
 */
export type Stand = {
  book: Book;
  /** Its index in the data, which the selection is keyed on. */
  index: number;
  /** Height as a share of the shelf's clear height. */
  tall: number;
  /** Drawn-spine width, in rem. Ignored where there is a photograph. */
  thick: number;
  /** Older and hardbound titles are set in the serif. */
  serif: boolean;
  /** Standing cover-out. */
  face: boolean;
  /** Goes on the next plank down, whatever room is left on this one. */
  breaks: boolean;
};

/* A stable number from the slug, so a book is always the same shape. */
function seed(slug: string) {
  let n = 0;
  for (let i = 0; i < slug.length; i += 1) n = (n * 31 + slug.charCodeAt(i)) >>> 0;
  return n;
}

export function stands(library: Book[]): Stand[] {
  return library.map((book, index) => {
    const pages = parseInt(book.pages, 10) || 200;
    const s = seed(book.slug);
    return {
      book,
      index,
      /* Not sorted by thickness — a shelf whose heights climbed with the
         page counts would read as a chart. The jitter is off the slug, so
         it is arbitrary and never changes. */
      tall: 0.78 + ((s % 9) / 9) * 0.22,
      thick: Math.min(1.75, Math.max(0.6, pages / 230)),
      serif: Number(book.year) < 2000 || book.format === "Hardback" || s % 3 === 0,
      /* Cover-out if the row says so, and by default for whatever is
         being read: a book off the shelf and in a bag is the one you
         would have left facing out. */
      face: book.face ?? book.status === "reading",
      breaks: book.startsShelf === true && index > 0,
    };
  });
}

/** Which book the page opens on: whatever is being read, else the first. */
export const opening = (library: Book[]) =>
  Math.max(0, library.findIndex((b) => b.status === "reading"));
