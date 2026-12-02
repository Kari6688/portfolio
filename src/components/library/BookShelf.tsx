"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { library } from "@/data/library";
import { opening, stands } from "./stand";
import styles from "./library.module.css";

/**
 * The shelf — planks, and the books standing on them.
 *
 * A real shelf rather than a row: the books fill a plank, and when they
 * run out of plank they carry on along the next one down. The planks are
 * not elements, because the number of them is not a fact anyone can write
 * down — it depends on how wide the window is and how thick the books
 * are. They are a repeating gradient behind the row of books, one plank
 * per row of the wrap, so the shelf a reader gets is always the shelf
 * their window has room for, with nothing left hanging.
 *
 * Every book is the same height — the height of one shelf — with its art
 * sitting on the bottom of it. That is the whole trick: identical heights
 * are what make the wrap break into even rows, and the art standing at
 * the foot of each box is what puts the books on the planks. A book's own
 * height is a fraction of the clear space, so the row is uneven the way a
 * shelf is uneven and the planks stay exactly where they are.
 *
 * A book can be asked to start a new shelf, which is a zero-height strip
 * the width of the row — the only way to hold a row short on purpose, for
 * two covers facing out on a plank of their own.
 *
 * One book is always open, so the details under the shelf are never an
 * empty box waiting to be explained.
 */
export default function BookShelf() {
  const [open, setOpen] = useState(() => opening(library));
  const shelf = useMemo(() => stands(library), []);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const book = library[open];

  /* Left and right walk the shelf, which on a wrapping shelf is also up
     and down: the end of a plank runs on to the start of the next. */
  const step = useCallback(
    (from: number, dir: 1 | -1) => {
      const to = Math.max(0, Math.min(shelf.length - 1, from + dir));
      refs.current[shelf[to].index]?.focus();
    },
    [shelf],
  );

  return (
    <div className={styles.shelfWrap}>
      <div className={styles.unit}>
        <div className={styles.rows} role="group" aria-label="The shelf">
          {shelf.map((stand, pos) => {
            const { book: b, index: i, face } = stand;
            const art = face ? b.cover : b.spine;
            return (
              <Fragmentish key={b.slug} breaks={stand.breaks}>
                <button
                  type="button"
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  className={styles.stand}
                  data-open={open === i ? "" : undefined}
                  data-face={face ? "" : undefined}
                  aria-pressed={open === i}
                  style={{
                    /* Prefixed: --ink is the page's own token, and a book
                       setting it here would repaint everything inside. */
                    ["--book-ground" as string]: b.ground,
                    ["--book-ink" as string]: b.ink,
                    ["--tall" as string]: String(stand.tall),
                    ["--thick" as string]: `${stand.thick}rem`,
                    ...(art ? { ["--ratio" as string]: String(art.w / art.h) } : null),
                  }}
                  onClick={() => setOpen(i)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      step(pos, 1);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      step(pos, -1);
                    }
                  }}
                >
                  {art ? (
                    /* eslint-disable-next-line @next/next/no-img-element -- a
                       photographed spine is a fixed asset at a fixed size and
                       the shelf sizes it by its own aspect. */
                    <img
                      className={styles.standArt}
                      src={art.src}
                      width={art.w}
                      height={art.h}
                      alt=""
                      draggable={false}
                    />
                  ) : face ? (
                    <span className={`${styles.standArt} ${styles.standCover}`}>
                      <span className={`${styles.standYear} bit`}>{b.year}</span>
                      <span className={styles.standName}>{b.title}</span>
                      <span className={styles.standBy}>{b.author}</span>
                    </span>
                  ) : (
                    <span
                      className={`${styles.standArt} ${styles.standSpine}`}
                      data-serif={stand.serif ? "" : undefined}
                    >
                      <span className={styles.standType}>
                        <span className={styles.standName}>{b.title}</span>
                        <span className={styles.standBy}>{b.author}</span>
                      </span>
                    </span>
                  )}

                  <span className="visually-hidden">
                    {b.title} by {b.author}
                  </span>
                </button>
              </Fragmentish>
            );
          })}
        </div>
      </div>

      {/* The book that is open, under the shelf it came off. Under and
          not beside: the shelf is as wide as the page and wraps, so there
          is no column next to it to put this in. */}
      <div className={styles.sheet}>
        <div className={styles.sheetInner} key={book.slug}>
          <p className={styles.detailTitle}>{book.title}</p>
          <p className={styles.detailAuthor}>{book.author}</p>
          <p className={styles.detailNote}>{book.note}</p>
          <dl className={styles.specs}>
            {[
              ["Published", book.year],
              ["Publisher", book.publisher],
              ["Format", book.format],
              ["Extent", book.pages],
            ].map(([k, v]) => (
              <div className={styles.spec} key={k}>
                <dt className={`${styles.specKey} bit`}>{k}</dt>
                <dd className={styles.specValue}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

/**
 * A book, with the strip that pushes it onto the next plank if it asked
 * for one. The strip is the full width of the row and no height at all,
 * so it ends the row it joins without adding anything to it.
 */
function Fragmentish({
  breaks,
  children,
}: {
  breaks: boolean;
  children: React.ReactNode;
}) {
  if (!breaks) return <>{children}</>;
  return (
    <>
      <span className={styles.plankBreak} aria-hidden="true" />
      {children}
    </>
  );
}
