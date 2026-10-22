"use client";

import Link from "next/link";
import { library } from "@/data/library";
import styles from "./about.module.css";

/**
 * The library, as a pile of books you can push around.
 *
 * Each book is drawn from the colours in the library data — no artwork
 * waits on a photograph — and the pile bounces under the pointer, one
 * book after another from the top down.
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
        {books.map((book, i) => (
          <span
            key={book.slug}
            className={styles.book}
            style={{
              background: book.ground,
              color: book.ink,
              ["--i" as string]: String(i),
              ["--w" as string]: `${94 - (i % 3) * 6}%`,
            }}
          >
            <span className={`${styles.bookTitle} bit`}>{book.title}</span>
          </span>
        ))}
      </span>
      <span className={`${styles.stackLabel} bit`}>
        <span>Library</span>
        <span>{library.length} books</span>
      </span>
    </Link>
  );
}
