import Link from "next/link";
import { library } from "@/data/library";
import { spine } from "@/components/library/spine";
import styles from "./home.module.css";

/**
 * The shelf, in the margin under the menu.
 *
 * It was a card in the grid before, which cost the work a slot and gave
 * the books a square they had to fill. In the margin they can be what
 * they are: a pile on the rule that closes the menu.
 *
 * The books are drawn the way they were on the old card — lying flat,
 * newest on top, each one seen edge-on with its title along the spine.
 * Thickness, width and whether a title is set in the serif all come from
 * the book's own row (see spine.ts), so the pile reads as books rather
 * than as a bar chart and a new one needs nothing but its data. At rest
 * the pile is square to the margin; under the pointer it fans, each book
 * a little further than the one below it, the way a pile does when you
 * push it with a thumb.
 */
export default function LibraryShelf() {
  /* Newest on top, and only as many as the margin will hold. */
  const books = library.slice(-8).reverse();

  return (
    <Link
      href="/library"
      className={styles.shelf}
      aria-label={`Library — ${library.length} books`}
    >
      <span className={styles.shelfStack} aria-hidden="true">
        {books.map((book, i) => {
          const s = spine(book, 0.95);
          return (
            <span
              key={book.slug}
              className={styles.shelfBook}
              style={{
                background: book.ground,
                color: book.ink,
                /* The fan runs from the top down. */
                ["--i" as string]: String(i),
                ["--h" as string]: `${s.h}px`,
                ["--w" as string]: `${s.w}%`,
                fontFamily: s.serif ? "var(--font-display)" : "var(--font-text)",
              }}
            >
              <span className={styles.shelfTitle}>{book.title}</span>
            </span>
          );
        })}
      </span>

      {/* The rule the design puts under the books is the shelf they are
          standing on, so it belongs to this and not to the margin. */}
      <span className={styles.shelfLine} aria-hidden="true" />

      <span className={`${styles.shelfCaption} bit`} aria-hidden="true">
        <span>Library</span>
        <span className={styles.shelfCount}>{library.length} books</span>
      </span>
    </Link>
  );
}
