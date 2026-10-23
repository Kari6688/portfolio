"use client";

import Link from "next/link";
import { library } from "@/data/library";
import { spine } from "@/components/library/spine";
import styles from "./about.module.css";

/**
 * The library, as a pile of books seen edge-on.
 *
 * Every spine is drawn from its own row — the page count sets the
 * thickness, the title sits on the jacket in the book's own colours, and
 * nothing lands squarely on the book below it. The pile bounces under
 * the pointer, one book after another from the top down.
 */
export default function BookStack() {
  const books = library.slice(-8).reverse();

  return (
    <Link
      href="/library"
      className={styles.stackCard}
      draggable={false}
      aria-label={`Library — ${library.length} books`}
    >
      <span className={styles.stack}>
        {books.map((book, i) => {
          const s = spine(book, 1.15);
          return (
            <span
              key={book.slug}
              className={styles.book}
              style={{
                background: book.ground,
                color: book.ink,
                ["--i" as string]: String(i),
                ["--h" as string]: `${s.h}px`,
                ["--w" as string]: `${s.w}%`,
                ["--off" as string]: `${s.off}px`,
                fontFamily: s.serif ? "var(--font-display)" : "var(--font-text)",
              }}
            >
              <span className={styles.bookTitle}>{book.title}</span>
            </span>
          );
        })}
      </span>
      <span className={`${styles.stackLabel} bit`}>
        <span>Library</span>
        <span>{library.length} books</span>
      </span>
    </Link>
  );
}
