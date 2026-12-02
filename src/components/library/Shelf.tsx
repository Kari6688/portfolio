"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDialKit } from "dialkit";
import { library } from "@/data/library";
import { arrange } from "./shelf-order";
import PhysicsStack from "./PhysicsStack";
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
    How the shelf opens on a desk and how the stack behaves on a phone,
    live, in a panel beside the Library one. Shown in development or
    behind ?dials; shut, these are the defaults.
  */
  const d = useDialKit(
    "Shelf & stack",
    {
      desk: {
        /* A book opening into its cover. */
        open: { type: "easing", duration: 0.62, ease: [0.16, 1, 0.3, 1] },
        /* The title, author and line coming in beside it. */
        reveal: { type: "easing", duration: 0.52, ease: [0.16, 1, 0.3, 1] },
        /* How long after the book starts opening, in ms. */
        delay: [180, 0, 800, 10],
        /* How far it slides in from, in rem. */
        slide: [0.75, 0, 3, 0.0625],
      },
      pull: {
        /* A tap on a phone draws the book out of the stack along this. */
        ease: { type: "easing", duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        /* How far, in px. */
        distance: [130, 20, 300, 5],
      },
      physics: {
        gravity: [1, 0.2, 3, 0.05],
        /* How much the books grip each other. */
        friction: [0.6, 0, 1, 0.01],
        bounce: [0.05, 0, 0.8, 0.01],
      },
      stack: {
        /* Put every book back on the pile. */
        restack: { type: "action" },
      },
    },
    {
      id: "library-stack",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("restack")) setRestack((n) => n + 1);
      },
    },
  );
  const [restack, setRestack] = useState(0);
  const timing = (c: unknown, fallback: number, curve: number[]) => {
    const e = c as { type?: string; duration?: number; ease?: number[] };
    return e?.type === "easing" && e.ease
      ? { ms: (e.duration ?? fallback) * 1000, ease: e.ease }
      : { ms: fallback * 1000, ease: curve };
  };
  const openT = timing(d.desk.open, 0.62, [0.16, 1, 0.3, 1]);
  const revealT = timing(d.desk.reveal, 0.52, [0.16, 1, 0.3, 1]);
  const pullT = timing(d.pull.ease, 0.6, [0.65, 0, 0.35, 1]);
  const tune = useMemo(
    () => ({
      gravity: d.physics.gravity,
      friction: d.physics.friction,
      bounce: d.physics.bounce,
      pullDistance: d.pull.distance,
      pullDuration: pullT.ms,
      pullEase: pullT.ease as [number, number, number, number],
    }),
    [
      d.physics.gravity,
      d.physics.friction,
      d.physics.bounce,
      d.pull.distance,
      pullT.ms,
      pullT.ease,
    ],
  );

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

  /* On the shelf a book has to be opened, and opening it again shuts it. */
  const pick = useCallback((i: number) => {
    setOpen((was) => (was === i ? null : i));
  }, []);

  return (
    <div
      className={styles.shelfWrap}
      style={{
        ["--open-dur" as string]: `${openT.ms}ms`,
        ["--open-ease" as string]: `cubic-bezier(${openT.ease.join(", ")})`,
        ["--reveal-dur" as string]: `${revealT.ms}ms`,
        ["--reveal-ease" as string]: `cubic-bezier(${revealT.ease.join(", ")})`,
        ["--reveal-delay" as string]: `${d.desk.delay}ms`,
        ["--reveal-x" as string]: `${d.desk.slide}rem`,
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
                data-spine={book.spine ? "photo" : undefined}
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
                }}
              >
                <button
                  type="button"
                  ref={(el) => {
                    bookRefs.current[i] = el;
                  }}
                  className={styles.book}
                  aria-expanded={isOpen}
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
                    {isOpen ? "Close" : "Open"}{" "}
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

      {/* On a phone, the books are a stack of bodies instead. Mounted only
          there, so a desk never runs the physics. */}
      {piled ? (
        <PhysicsStack
          shelf={shelf}
          selected={open ?? front}
          onSelect={setOpen}
          tune={tune}
          restack={restack}
          onTidy={() => setRestack((n) => n + 1)}
        />
      ) : null}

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
          Drag a book, or tap one to pull it out
        </p>
      </div>
    </div>
  );
}
