"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { library } from "@/data/library";
import { arrange } from "./shelf-order";
import styles from "./library.module.css";

/**
 * The shelf.
 *
 * Books stand as spines of their own height and thickness, tight against
 * each other, with whatever is being read now standing cover-out in the
 * middle and its two neighbours tipped into the gap it leaves. One book at
 * a time opens into its cover with its details beside it. The open book is
 * the only thing that changes width; everything to its right is pushed
 * along by it, which is what makes the row read as a shelf being handled
 * rather than as a carousel advancing.
 *
 * Exactly one box changes size: the open slot's width. Everything else is
 * ordinary flow, pushed along by it. Sharing the movement out across the
 * siblings — each shrinking by its own fraction — is what makes an
 * accordion shiver, because the fractions round independently; one width
 * and one transition cannot disagree with itself.
 */
export default function Shelf() {
  const [open, setOpen] = useState<number | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const bookRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /* Standing order, not reading order: the data stays the plain record of
     what was read when, and the arrangement is worked out from it. */
  const shelf = useMemo(() => arrange(library), []);

  /* Whichever book opened should be in view, and the book on the far side
     of it should still be reachable — so it is brought to the near edge
     rather than centred, which on a phone would push its details off. */
  useEffect(() => {
    if (open === null) return;
    const el = bookRefs.current[open];
    const rail = railRef.current;
    if (!el || !rail) return;
    /* Let the track finish growing before measuring where it ended up. */
    const id = window.setTimeout(() => {
      el.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }, 260);
    return () => window.clearTimeout(id);
  }, [open]);

  /* Left and right mean the next book along the shelf, which is not the
     next row in the data — the arrangement deals them either side of the
     one being read. */
  const move = useCallback(
    (fromPos: number, dir: 1 | -1) => {
      const to = Math.max(0, Math.min(shelf.length - 1, fromPos + dir));
      bookRefs.current[shelf[to].index]?.focus();
    },
    [shelf],
  );

  return (
    <div className={styles.shelfWrap}>
      <div
        ref={railRef}
        className={styles.rail}
        role="list"
        aria-label="The shelf"
      >
        {shelf.map((stand, pos) => {
          const { book, index: i } = stand;
          const isOpen = open === i;
          /* Cover-out at rest, and still cover-out when opened — the book
             being read does not have a spine state to go back to. */
          const isFace = stand.face;
          return (
            <div
              role="listitem"
              key={book.slug}
              className={styles.slot}
              data-open={isOpen ? "true" : "false"}
              data-face={isFace ? "true" : undefined}
              data-lean={stand.lean ?? undefined}
              style={{
                /* Prefixed, and deliberately. Calling these --ground and
                   --ink shadowed the page's own --ink token for everything
                   inside the slot, so the details panel beside the cover
                   drew its type in the book's cover colour and all but
                   vanished against the paper. */
                ["--book-ground" as string]: book.ground,
                ["--book-ink" as string]: book.ink,
                ["--book-scale" as string]: String(stand.scale),
                ["--book-w" as string]: String(stand.width),
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  bookRefs.current[i] = el;
                }}
                className={styles.book}
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    move(pos, 1);
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    move(pos, -1);
                  } else if (e.key === "Escape" && isOpen) {
                    setOpen(null);
                  }
                }}
              >
                {/*
                  Two faces, one box. The spine is what a closed book shows
                  and the cover is what an open one does; they cross over
                  as the track grows, so nothing pops into place at the end
                  of the movement.
                */}
                <span className={styles.spine} aria-hidden={isOpen || isFace}>
                  <span className={styles.spineType}>
                    <span className={styles.spineTitle}>{book.title}</span>
                    <span className={styles.spineAuthor}>{book.author}</span>
                  </span>
                </span>

                <span className={styles.face} aria-hidden={!isOpen && !isFace}>
                  {book.cover ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      className={styles.faceArt}
                      src={book.cover.src}
                      width={book.cover.w}
                      height={book.cover.h}
                      alt=""
                      draggable={false}
                    />
                  ) : (
                    <span className={styles.faceDrawn}>
                      <span className={`${styles.faceYear} bit`}>
                        {book.year}
                      </span>
                      <span className={styles.faceTitle}>{book.title}</span>
                      <span className={styles.faceAuthor}>{book.author}</span>
                      <span className={`${styles.facePublisher} bit`}>
                        {book.publisher}
                      </span>
                    </span>
                  )}
                </span>

                <span className="visually-hidden">
                  {isOpen ? "Close" : "Open"} {book.title} by {book.author}
                </span>
              </button>

              {/* The details. Beside the cover where there is room for a
                  column, and under the shelf where there is not. */}
              <div className={styles.detail} aria-hidden={!isOpen}>
                <div className={styles.detailInner}>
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
        })}
      </div>

      {/*
        The same details again, under the shelf, for a screen with no room
        for a column beside the cover. Only one of the two is ever shown —
        CSS decides which — so this is a second place to read it, never a
        second copy of it on the page.
      */}
      <div className={styles.sheet} data-open={open !== null ? "true" : "false"}>
        {open !== null ? (
          <div className={styles.sheetInner}>
            <p className={styles.detailTitle}>{library[open].title}</p>
            <p className={styles.detailAuthor}>{library[open].author}</p>
            <p className={styles.detailNote}>{library[open].note}</p>
            <dl className={styles.specs}>
              {[
                ["Published", library[open].year],
                ["Publisher", library[open].publisher],
                ["Format", library[open].format],
                ["Extent", library[open].pages],
              ].map(([k, v]) => (
                <div className={styles.spec} key={k}>
                  <dt className={`${styles.specKey} bit`}>{k}</dt>
                  <dd className={styles.specValue}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className={`${styles.sheetHint} bit`}>
            Tap a spine to open it
          </p>
        )}
      </div>
    </div>
  );
}
