import Link from "next/link";
import { library } from "@/data/library";
import { spine } from "@/components/library/spine";
import styles from "./home.module.css";

/**
 * The shelf, in the margin under the menu.
 *
 * It was a card in the grid before, which cost the work a slot and gave
 * the books a square they had to fill. Standing in the margin they can be
 * what they are: a few upright and leaning on each other, the rest lying
 * flat beside them, on a line that doubles as the rule under the menu.
 *
 * The lean is the point and it is not decoration. A shelf with room to
 * spare is a shelf whose books tip — so the ones at the left stand square
 * and each one after leans a little further into its neighbour, the way a
 * row does when nothing is holding up the end of it. The last three have
 * given up and lie flat, which is where the lean was always heading.
 *
 * Every book is drawn from its own row in the library data: no artwork,
 * so the shelf grows the moment a book is read.
 */
export default function LibraryShelf() {
  /* Newest first. Five stand, three lie flat — the arrangement in the
     design, and about what the margin's width will hold. */
  const books = library.slice(-8).reverse();
  const standing = books.slice(0, 5);
  const lying = books.slice(5, 8);

  return (
    <Link
      href="/library"
      className={styles.shelf}
      aria-label={`Library — ${library.length} books`}
    >
      <span className={styles.shelfRow} aria-hidden="true">
        <span className={styles.shelfStanding}>
          {standing.map((book, i) => {
            const s = spine(book, 1);
            return (
              <span
                key={book.slug}
                className={styles.shelfBook}
                style={{
                  background: book.ground,
                  /* Its own thickness and height, and a lean that grows
                     along the row: 0, 1, 2… degrees from the left. */
                  ["--w" as string]: `${Math.round(s.w * 0.34)}px`,
                  ["--h" as string]: `${Math.round(60 + s.h * 0.34)}px`,
                  ["--lean" as string]: `${i * 2.4}deg`,
                }}
              />
            );
          })}
        </span>

        <span className={styles.shelfLying}>
          {lying.map((book, i) => (
            <span
              key={book.slug}
              className={styles.shelfFlat}
              style={{
                background: book.ground,
                ["--w" as string]: `${58 + i * 10}px`,
                ["--h" as string]: `${8 + (i % 2) * 4}px`,
              }}
            />
          ))}
        </span>
      </span>

      {/* The rule the design puts under the books is the shelf they are
          standing on, so it belongs to this and not to the margin. */}
      <span className={styles.shelfLine} aria-hidden="true" />
    </Link>
  );
}
