"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { library } from "@/data/library";
import { arrange } from "./shelf-order";
import { pileOrder, toBack, toFront } from "./pile-order";
import styles from "./library.module.css";

/* How far a finger has to travel across the top cover before letting go
   deals it to the back rather than putting it down where it was. A
   quarter of the cover: far enough that a tap that slips is still a tap,
   near enough that the gesture never feels like work. */
const DEAL = 0.25;
/* Past this, the press was a drag and the click it is about to fire is
   the tail of that drag rather than a tap of its own. */
const SLOP = 10;

type Drag = { id: number; x: number; w: number; dx: number; moved: boolean };

/**
 * The books — a shelf on a desk, a pile on a phone.
 *
 * Both are the same six boxes and the same one piece of state; only the
 * geometry is in the stylesheet twice. On a wide screen they stand as
 * spines with whatever is being read cover-out in the middle, and one at
 * a time opens into its cover with the details beside it. On a narrow one
 * there is no room for a row of spines, so they lie in a pile instead:
 * the top cover whole, the rest showing the strip it leaves.
 *
 * The pile is the thing worth handling. Tap a strip and that book comes
 * out of the pile and goes on top; swipe the top cover sideways and it is
 * dealt under the rest. Sideways and not down, deliberately — the pile is
 * two thirds of a phone screen, and a downward gesture on a target that
 * size would be fighting the page scroll for every touch that starts on
 * it. Across, the browser keeps `pan-y` and the two never meet.
 *
 * Exactly one box changes size on the shelf: the open slot's width.
 * Everything else is ordinary flow, pushed along by it. Sharing the
 * movement out across the siblings — each shrinking by its own fraction —
 * is what makes an accordion shiver, because the fractions round
 * independently; one width and one transition cannot disagree with itself.
 */
export default function Shelf() {
  const [open, setOpen] = useState<number | null>(null);
  const [order, setOrder] = useState<number[]>(() => pileOrder(library));
  const [dx, setDx] = useState(0);
  /* Which layout is on screen. It governs what a tap means, not how
     anything is drawn — the stylesheet owns that — so it can be settled
     after hydration without the page laying out twice. */
  const [piled, setPiled] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);
  const bookRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragRef = useRef<Drag | null>(null);
  const swallowRef = useRef(false);

  /* Standing order, not reading order: the data stays the plain record of
     what was read when, and the arrangement is worked out from it. */
  const shelf = useMemo(() => arrange(library), []);
  const front = order[0];

  useEffect(() => {
    const q = window.matchMedia("(max-width: 820px)");
    const sync = () => setPiled(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);

  /* Whichever book opened should be in view, and the book on the far side
     of it should still be reachable — so it is brought to the near edge
     rather than centred, which on a phone would push its details off.
     A pile does not scroll sideways, so this is the shelf's alone. */
  useEffect(() => {
    if (open === null || piled) return;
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
  }, [open, piled]);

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

  /* On the pile the details under it always describe the top book, so
     picking one up and reading about it are the same action. On the shelf
     they are not: a book has to be opened. */
  const pick = useCallback(
    (i: number) => {
      if (!piled) {
        setOpen((was) => (was === i ? null : i));
        return;
      }
      const next = i === order[0] ? toBack(order, i) : toFront(order, i);
      setOrder(next);
      setOpen(next[0]);
    },
    [order, piled],
  );

  const onDown = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!piled || i !== front || e.button !== 0) return;
    const w = e.currentTarget.getBoundingClientRect().width;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: e.pointerId, x: e.clientX, w, dx: 0, moved: false };
  };

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.x;
    if (Math.abs(d.dx) > SLOP) d.moved = true;
    setDx(d.dx);
  };

  const onUp = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    setDx(0);
    /* A pointer that moved is a gesture, and the click the browser is
       about to synthesise from it is not a second decision. */
    if (d.moved) swallowRef.current = true;
    if (Math.abs(d.dx) > d.w * DEAL) {
      const next = toBack(order, i);
      setOrder(next);
      setOpen(next[0]);
    }
  };

  const onCancel = () => {
    if (dragRef.current?.moved) swallowRef.current = true;
    dragRef.current = null;
    setDx(0);
  };

  return (
    <div className={styles.shelfWrap}>
      <div
        ref={railRef}
        className={styles.rail}
        role="list"
        aria-label="The shelf"
        style={{ ["--pile-deep" as string]: String(library.length - 1) }}
      >
        {shelf.map((stand, pos) => {
          const { book, index: i } = stand;
          const isOpen = open === i;
          /* Cover-out at rest, and still cover-out when opened — the book
             being read does not have a spine state to go back to. */
          const isFace = stand.face;
          const depth = Math.max(0, order.indexOf(i));
          return (
            <div
              role="listitem"
              key={book.slug}
              className={styles.slot}
              data-open={isOpen ? "true" : "false"}
              data-face={isFace ? "true" : undefined}
              data-lean={stand.lean ?? undefined}
              data-front={depth === 0 ? "" : undefined}
              data-dragging={depth === 0 && dx !== 0 ? "" : undefined}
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
                /* Where it lies in the pile, which the shelf ignores. */
                ["--d" as string]: String(depth),
                ...(depth === 0 && dx !== 0
                  ? {
                      ["--dx" as string]: `${dx}px`,
                      /* A book slid off a pile pivots a little as it
                         goes; a plate that stays dead level reads as a
                         thing being dragged rather than a book. */
                      ["--dr" as string]: `${Math.max(-4, Math.min(4, dx * 0.02))}deg`,
                    }
                  : null),
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  bookRefs.current[i] = el;
                }}
                className={styles.book}
                /* There is nothing to expand in a pile; the button
                   picks a book up or puts it away. */
                aria-expanded={piled ? undefined : isOpen}
                onPointerDown={onDown(i)}
                onPointerMove={onMove}
                onPointerUp={onUp(i)}
                onPointerCancel={onCancel}
                onClick={() => {
                  if (swallowRef.current) {
                    swallowRef.current = false;
                    return;
                  }
                  pick(i);
                }}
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
                  of the movement. In the pile there is no spine to show.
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

                {/* The strip a buried book shows is the top of its own
                    cover, which on half of these is a photograph and says
                    nothing. The title is set across it so the pile can be
                    read as a list as well as looked at as a pile; it is
                    off the top book, whose whole cover is showing. */}
                <span className={styles.tab} aria-hidden="true">
                  <span className={styles.tabTitle}>{book.title}</span>
                </span>

                <span className="visually-hidden">
                  {piled
                    ? depth === 0
                      ? "Put away"
                      : "Bring up"
                    : isOpen
                      ? "Close"
                      : "Open"}{" "}
                  {book.title} by {book.author}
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
        The same details again, under the pile, for a screen with no room
        for a column beside the cover. Only one of the two is ever shown —
        CSS decides which — so this is a second place to read it, never a
        second copy of it on the page.

        It describes the top of the pile, from the first paint: a pile
        whose top book is lying there unexplained would be asking for a
        tap before it told anyone anything.
      */}
      <div className={styles.sheet}>
        <div className={styles.sheetInner} key={open ?? front}>
          <p className={styles.detailTitle}>{library[open ?? front].title}</p>
          <p className={styles.detailAuthor}>{library[open ?? front].author}</p>
          <p className={styles.detailNote}>{library[open ?? front].note}</p>
          <dl className={styles.specs}>
            {[
              ["Published", library[open ?? front].year],
              ["Publisher", library[open ?? front].publisher],
              ["Format", library[open ?? front].format],
              ["Extent", library[open ?? front].pages],
            ].map(([k, v]) => (
              <div className={styles.spec} key={k}>
                <dt className={`${styles.specKey} bit`}>{k}</dt>
                <dd className={styles.specValue}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className={`${styles.sheetHint} bit`}>
          Tap a cover to bring it up · swipe the top one away
        </p>
      </div>
    </div>
  );
}
