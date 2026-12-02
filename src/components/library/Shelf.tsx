"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDialKit } from "dialkit";
import { library } from "@/data/library";
import { arrange } from "./shelf-order";
import styles from "./library.module.css";

/**
 * The books — a shelf on a desk, a stack on a phone.
 *
 * Both are the same boxes and the same one piece of state; only the
 * geometry is in the stylesheet twice. On a wide screen they stand as
 * spines with whatever is being read cover-out in the middle, and one at
 * a time opens into its cover with the details beside it. On a narrow one
 * there is no room for a row of spines, so they lie flat in a stack,
 * spines out. Tapping one pulls it out of the stack and puts its details
 * underneath; one is always out, so the stack never sits unexplained.
 *
 * Exactly one box changes size on the shelf: the open slot's width.
 * Everything else is ordinary flow, pushed along by it. Sharing the
 * movement out across the siblings — each shrinking by its own fraction —
 * is what makes an accordion shiver, because the fractions round
 * independently; one width and one transition cannot disagree with itself.
 */
export default function Shelf() {
  const [open, setOpen] = useState<number | null>(null);
  /* Which layout is on screen. It governs what a tap means, not how
     anything is drawn — the stylesheet owns that — so it can be settled
     after hydration without the page laying out twice. */
  const [piled, setPiled] = useState(false);
  /*
    The tumble's numbers, live, in their own panel beside the Library one.
    Shown in development or behind ?dials; shut, these are the defaults.
  */
  const t = useDialKit(
    "Tumble",
    {
      wobble: {
        /* How far the books above swing, as a multiple. */
        swing: [1, 0, 3, 0.05],
        /* How long one book takes to settle, in ms. */
        duration: [900, 300, 2000, 10],
        /* The beat between one book and the next up, in ms. */
        stagger: [45, 0, 200, 5],
      },
      topple: {
        /* Pulled from this many books down or deeper, the top one falls. */
        depth: [3, 1, 9, 1],
        /* How far it goes over, as a multiple. */
        distance: [1, 0.3, 2.5, 0.05],
        /* The whole fall and landing, in ms. */
        duration: [1400, 600, 3000, 10],
      },
      try: {
        /* Pull the bottom book, to watch it without a phone in hand. */
        pull: { type: "action" },
      },
    },
    {
      id: "library-tumble",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("pull")) pullRef.current?.();
      },
    },
  );
  const pullRef = useRef<(() => void) | null>(null);

  /* In the stack: the position of the book just pulled from under the
     others, while the ones above it are still settling. */
  const [tumble, setTumble] = useState<number | null>(null);
  const tumbleTimer = useRef<number | undefined>(undefined);
  const railRef = useRef<HTMLDivElement>(null);
  const bookRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /* Standing order, not reading order: the data stays the plain record of
     what was read when, and the arrangement is worked out from it. */
  const shelf = useMemo(() => arrange(library), []);
  /* What the stack's details describe before anything is picked: the
     book being read, or the first one. */
  const front = Math.max(0, library.findIndex((b) => b.status === "reading"));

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

  /* On the shelf a book has to be opened, and opening it again shuts it.
     In the stack, picking one pulls it out and puts its details under the
     stack; picking another swaps it for that one. */
  const pick = useCallback(
    (i: number) => {
      if (!piled) {
        setOpen((was) => (was === i ? null : i));
        return;
      }
      const shown = open ?? front;
      setOpen(i);
      /* Pulling a book from under others disturbs them. The ones above
         it wobble, and from three down the top of the stack goes over
         and has to be put back. */
      const at = shelf.findIndex((st) => st.index === i);
      if (i === shown || at <= 0) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      window.clearTimeout(tumbleTimer.current);
      setTumble(null);
      const falls = at >= t.topple.depth;
      requestAnimationFrame(() => {
        setTumble(at);
        tumbleTimer.current = window.setTimeout(
          () => setTumble(null),
          Math.max(
            t.wobble.duration + t.wobble.stagger * at,
            falls ? t.topple.duration : 0,
          ) + 200,
        );
      });
      navigator.vibrate?.(falls ? [10, 60, 18] : 8);
    },
    [piled, open, front, shelf, t],
  );

  useEffect(() => () => window.clearTimeout(tumbleTimer.current), []);

  /* The panel's pull: the bottom book, as if tapped. */
  useEffect(() => {
    pullRef.current = () => {
      /* The one above it, if the bottom one is already out. */
      const n = shelf.length;
      const bottom = shelf[n - 1].index;
      pick(bottom === (open ?? front) ? shelf[n - 2].index : bottom);
    };
  }, [pick, shelf, open, front]);

  return (
    <div
      className={styles.shelfWrap}
      style={{
        ["--tw-swing" as string]: String(t.wobble.swing),
        ["--tw-dur" as string]: `${t.wobble.duration}ms`,
        ["--tf-dist" as string]: String(t.topple.distance),
        ["--tf-dur" as string]: `${t.topple.duration}ms`,
      }}
    >
      {/* The rail scrolls; the unit around it carries the plank. */}
      <div className={styles.unit}>
        <div
          ref={railRef}
          className={styles.rail}
          role="list"
          aria-label="The shelf"
          style={{ ["--pile-deep" as string]: String(library.length - 1) }}
        >
          {shelf.map((stand, pos) => {
            const { book, index: i } = stand;
            /* In the stack one book is always out: the one whose details
               are showing under it. */
            const isOpen = piled ? (open ?? front) === i : open === i;
            /* Cover-out at rest, and still cover-out when opened — the book
             being read does not have a spine state to go back to. */
            const isFace = stand.face;
            /* Squared up by hand: a nudge either side, off its place. */
            const jit = ((pos * 7) % 5) - 2;
            /* How far above the pulled book this one lies, if it does. */
            const above = tumble !== null && pos < tumble ? tumble - pos : 0;
            const falls = above > 0 && tumble! >= t.topple.depth && pos === 0;
            return (
              <div
                role="listitem"
                key={book.slug}
                className={styles.slot}
                data-open={isOpen ? "true" : "false"}
                data-face={isFace ? "true" : undefined}
                data-lean={stand.lean ?? undefined}
                data-spine={book.spine ? "photo" : undefined}
                data-tumble={above ? (falls ? "fall" : "wobble") : undefined}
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
                  /* A photographed spine brings its own thickness. */
                  ...(book.spine
                    ? {
                        ["--spine-ratio" as string]: String(
                          book.spine.w / book.spine.h,
                        ),
                      }
                    : null),
                  /* Its nudge in the stack, which the shelf ignores. */
                  ["--jit" as string]: String(jit),
                  /* The further from the pull, the bigger the swing and
                     the later it starts: it travels up the stack. */
                  ...(above
                    ? {
                        ["--amp" as string]: String(Math.min(above, 5)),
                        ["--dir" as string]: String(pos % 2 ? 1 : -1),
                        ["--t-delay" as string]: `${above * t.wobble.stagger}ms`,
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
                  aria-expanded={piled ? undefined : isOpen}
                  aria-pressed={piled ? isOpen : undefined}
                  onClick={() => pick(i)}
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
                    {book.spine ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        className={styles.spineArt}
                        src={book.spine.src}
                        width={book.spine.w}
                        height={book.spine.h}
                        alt=""
                        draggable={false}
                      />
                    ) : (
                      <span className={styles.spineType}>
                        <span className={styles.spineTitle}>{book.title}</span>
                        <span className={styles.spineAuthor}>
                          {book.author}
                        </span>
                      </span>
                    )}
                  </span>

                  <span
                    className={styles.face}
                    aria-hidden={!isOpen && !isFace}
                  >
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
                    {piled ? "Show" : isOpen ? "Close" : "Open"}{" "}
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
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/*
        The same details again, under the stack, for a screen with no room
        for a column beside the cover. Only one of the two is ever shown —
        CSS decides which — so this is a second place to read it, never a
        second copy of it on the page.

        It describes the book being read from the first paint, so the
        stack is never lying there unexplained waiting for a tap.
      */}
      <div className={styles.sheet}>
        <div className={styles.sheetInner} key={open ?? front}>
          <p className={styles.detailTitle}>{library[open ?? front].title}</p>
          <p className={styles.detailAuthor}>{library[open ?? front].author}</p>
          <p className={styles.detailNote}>{library[open ?? front].note}</p>
        </div>
        <p className={`${styles.sheetHint} bit`}>
          Tap a spine to pull it out
        </p>
      </div>
    </div>
  );
}
