"use client";

import Link from "next/link";
import { useRef } from "react";
import Pill from "@/components/ui/Pill";
import CursorFollow from "@/components/ui/CursorFollow";
import useTilt from "./useTilt";
import { library } from "@/data/library";
import { spine } from "@/components/library/spine";
import styles from "./home.module.css";

/**
 * The library, as a stack of books.
 *
 * The slot it sits in used to be a grey square that said "view project".
 * A shelf is the one piece of this page that can show what it is without
 * any artwork at all: each book is drawn from the colours already in the
 * library data, so the stack grows when a book is added and never waits
 * on a photograph.
 *
 * The books lie flat, newest on top. At rest the stack is square to the
 * card; under the pointer it spreads, each book a little further than the
 * one below it, the way a pile does when you fan it with a thumb.
 */
export default function LibraryCard({ delay = 0 }: { delay?: number }) {
  const ref = useRef<HTMLAnchorElement | null>(null);

  /* It leans like the rest of them; the lit edge is off in the stylesheet,
     because this slot has no box for an edge to be. */
  useTilt(ref);
  /* Newest on top, and only as many as sit comfortably in the slot. */
  const books = library.slice(-8).reverse();

  return (
    <Link
      href="/library"
      className={`${styles.card} ${styles.small} ${styles.enter} ${styles.cardLink} ${styles.libraryCard}`}
      style={{ ["--d" as string]: `${delay}ms` }}
      aria-label={`Library — ${library.length} books`}
      ref={ref}
    >
      <span className={styles.cardInner}>
        <span className={styles.cardBody}>
          <span className={styles.stack} aria-hidden="true">
            {books.map((book, i) => {
              /* Thickness, width and the lie of each book come from its
                 own row — see spine.ts. */
              const s = spine(book, 1.25);
              return (
                <span
                  key={book.slug}
                  className={styles.book}
                  style={{
                    background: book.ground,
                    color: book.ink,
                    /* The fan on hover runs from the top down. */
                    ["--i" as string]: String(i),
                    ["--h" as string]: `${s.h}px`,
                    ["--w" as string]: `${s.w}%`,
                    fontFamily: s.serif ? "var(--font-display)" : "var(--font-text)",
                  }}
                >
                  <span className={styles.bookTitle}>{book.title}</span>
                </span>
              );
            })}
          </span>

          <span className={`${styles.cardCaption} bit`}>
            <span>Library</span>
            <span className={styles.cardMetric}>{library.length} books</span>
          </span>
        </span>

        <span className={`${styles.handle} ${styles.handleTL}`} />
        <span className={`${styles.handle} ${styles.handleTR}`} />
        <span className={`${styles.handle} ${styles.handleBL}`} />
        <span className={`${styles.handle} ${styles.handleBR}`} />
      </span>

      <CursorFollow containerRef={ref} className={styles.callout}>
        <Pill>Browse my library</Pill>
      </CursorFollow>
    </Link>
  );
}
