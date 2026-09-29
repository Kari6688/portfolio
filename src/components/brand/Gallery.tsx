"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { brandRun } from "@/data/brand";
import Detail from "./Detail";
import styles from "./brand.module.css";

/**
 * How much of the remaining distance the glide closes in one 60Hz frame.
 * Applied against real elapsed time rather than per callback, so the run
 * takes the same length of time to settle on a 120Hz display as on a 60Hz
 * one — and does not crawl when the page is only managing 20.
 */
const EASE = 0.2;
/** A tab that was backgrounded comes back with a huge gap; clamp it so the
 *  first frame after is a frame, not a jump. */
const MAX_FRAME_MS = 64;
/** Past this, a pointer press was a drag and the click it ends with is not
 *  a click on the piece under it. */
const DRAG_SLOP = 6;
/**
 * How many times the run is repeated. Three is the minimum that lets the
 * middle copy always be the one on screen: you scroll into a neighbour and
 * are put back on the middle one at the identical pixel, so there is never
 * a seam and never an end. It only works while one copy is wider than the
 * window, which twelve pieces comfortably are; below that the run simply
 * stops looping rather than stuttering.
 */
const COPIES = 3;

/**
 * The work, as a run you scroll sideways, for ever.
 *
 * The loop is three copies of the set and a wrap. The scroll position is
 * kept inside the middle copy's span; cross either edge of it and the
 * position jumps by exactly one copy's width, which lands on pixels
 * identical to the ones already on screen. Nothing animates at the wrap
 * and nothing is re-rendered — the reader cannot tell it happened, and
 * native scrolling, drag, touch and the keyboard all keep working because
 * the container is still an ordinary scroll container.
 *
 * The wheel is the reason there is any other code here at all. A scroll container
 * moves instantly on every wheel event, which for a trackpad is fine and
 * for a mouse wheel is a series of 100px jumps — so the vertical axis is
 * taken over and fed to a glide that eases toward wherever the last delta
 * asked for. Drag and touch are left alone: a finger should track exactly,
 * and easing something that is already following the pointer only adds lag.
 */
export default function Gallery() {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  /* One copy's width, measured from the DOM: the distance between the first
     piece of one copy and the first piece of the next, which is the repeat
     period including the gap. Zero until measured, which disables the wrap. */
  const span = useRef(0);

  /*
    `held` is the press, `captured` is the drag. They are separate because
    capturing the pointer on press breaks the click: with capture active a
    browser fires the compatibility click at the capture target, so the
    press landed on a piece and the click arrived at the container instead
    — clicking a piece with a mouse did nothing at all. Capture is taken
    only once the pointer has moved past the slop, by which point the
    gesture is a drag and there is no click to lose.
  */
  const drag = useRef({ x: 0, from: 0, moved: 0, held: false, captured: false });
  /*
    `at` is the glide's own position, and it is the reason this is not two
    numbers instead of three. Reading the position back out of scrollLeft
    each frame does not work: the browser snaps that value, so once the
    remaining distance falls under a pixel the element stops moving, the
    remaining distance stops shrinking, and the run halts short of where
    the gesture asked while the frame loop runs on forever. Holding the
    position here and writing it out means the easing is arithmetic that
    always converges.
  */
  const glide = useRef({ to: 0, at: 0, last: 0, raf: 0 });

  /* One copy's width, and a landing on the middle one. Re-run on resize,
     because every piece is sized off the viewport. */
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const starts = el.querySelectorAll<HTMLElement>("[data-copy-start]");
    if (starts.length < 2) return;
    const w = starts[1].offsetLeft - starts[0].offsetLeft;
    /* A copy narrower than the window cannot hide its own seam, so the run
       stays a plain finite one rather than visibly jumping. */
    span.current = w > el.clientWidth ? w : 0;
    if (span.current && el.scrollLeft < span.current) {
      el.scrollLeft = span.current;
      glide.current.to = el.scrollLeft;
      glide.current.at = el.scrollLeft;
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    /* The object, once, rather than glide.current at each use. It is never
       reassigned — only mutated — so this is the same object the cleanup
       needs, and reading it here is what lets the cleanup cancel the frame
       that is actually pending. */
    const g = glide.current;

    const step = (now: number) => {
      const dt = Math.min(MAX_FRAME_MS, now - g.last);
      g.last = now;

      const d = g.to - g.at;
      if (Math.abs(d) < 0.5) {
        g.at = g.to;
        el.scrollLeft = g.to;
        g.raf = 0;
        return;
      }
      g.at += d * (1 - Math.pow(1 - EASE, dt / (1000 / 60)));
      el.scrollLeft = g.at;
      g.raf = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      /* A sideways gesture is already going where it should — the container
         scrolls it natively, at the pointer's own rate. */
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;

      const from = g.raf ? g.to : el.scrollLeft;
      const to = Math.max(0, Math.min(max, from + e.deltaY));
      /* Nowhere to go — only reachable when the run is short enough not to
         loop. Hand the gesture back so the page can have it. */
      if (to === from) return;

      e.preventDefault();
      g.to = to;
      if (!g.raf) {
        g.at = el.scrollLeft;
        g.last = performance.now();
        g.raf = requestAnimationFrame(step);
      }
    };

    /*
      The wrap. Everything that holds a scroll position has to move by the
      same amount, or it will drag the run straight back across the seam:
      the glide's target and its own position, and the anchor a drag in
      progress is measuring from. Writing scrollLeft here fires another
      scroll event, which simply finds nothing left to do.
    */
    const wrap = () => {
      const w = span.current;
      if (!w) return false;
      const shift =
        el.scrollLeft >= 2 * w ? -w : el.scrollLeft < w ? w : 0;
      if (!shift) return false;
      el.scrollLeft += shift;
      g.at += shift;
      g.to += shift;
      drag.current.from += shift;
      return true;
    };

    /* Anything that moved the run some other way — a drag, a flick, a tab
       to an off-screen piece — is now the truth the glide starts from. */
    const onScroll = () => {
      wrap();
      if (!g.raf) {
        g.to = el.scrollLeft;
        g.at = el.scrollLeft;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll, { passive: true });

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      if (g.raf) cancelAnimationFrame(g.raf);
      g.raf = 0;
    };
  }, [measure]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    /* Touch already has momentum scrolling that is better than anything
       done by hand here. */
    if (!el || e.pointerType === "touch" || e.button !== 0) return;
    if (glide.current.raf) {
      cancelAnimationFrame(glide.current.raf);
      glide.current.raf = 0;
    }
    drag.current = {
      x: e.clientX,
      from: el.scrollLeft,
      moved: 0,
      held: true,
      captured: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const d = drag.current;
    if (!el || !d.held) return;

    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (!d.captured) {
      if (d.moved <= DRAG_SLOP) return;
      el.setPointerCapture(e.pointerId);
      d.captured = true;
      setDragging(true);
    }
    el.scrollLeft = d.from - dx;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const d = drag.current;
    if (!el || !d.held) return;
    if (d.captured && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    d.held = false;
    d.captured = false;
    glide.current.to = el.scrollLeft;
    glide.current.at = el.scrollLeft;
    setDragging(false);
  };

  /* Steps through the whole run rather than through one project's set, so
     the panel walks the work in the order the page shows it. */
  const step = useCallback((dir: 1 | -1) => {
    setOpen((i) =>
      i === null ? i : (i + dir + brandRun.length) % brandRun.length,
    );
  }, []);

  return (
    <div className={styles.runWrap}>
      <div
        ref={ref}
        className={`${styles.run} ${dragging ? styles.runDragging : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        tabIndex={0}
        role="region"
        aria-label="Brand work"
      >
        {Array.from({ length: COPIES }, (_, copy) =>
          brandRun.map((item, i) => (
            <figure
              /* The first piece of each copy is what the span is measured
                 between — the distance from one to the next is the repeat
                 period, gap included. */
              data-copy-start={i === 0 ? "" : undefined}
              /* Only the middle copy is the list. The other two are the
                 same work again, so a screen reader hearing it three times
                 would be hearing a rendering trick, and a tab through them
                 would be walking the same twelve pieces over and over. */
              aria-hidden={copy === 1 ? undefined : "true"}
              key={`${copy}-${item.project.slug}-${item.slug}`}
              className={styles.piece}
              style={{
                ["--ratio" as string]: `${item.w} / ${item.h}`,
                /* Off the index within the set, not within the run, so the
                   three copies of a piece arrive together. */
                ["--d" as string]: `${140 + i * 70}ms`,
              }}
            >
              <button
                type="button"
                className={styles.pieceBtn}
                tabIndex={copy === 1 ? undefined : -1}
                onClick={() => {
                  /* The press that ended a drag is not a press on the piece
                     it happened to finish over. */
                  if (drag.current.moved > DRAG_SLOP) return;
                  setOpen(i);
                }}
                aria-label={`Open ${item.project.name} — ${item.caption}`}
              >
                {item.src ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    className={styles.pieceArt}
                    src={item.src}
                    width={item.w}
                    height={item.h}
                    alt={item.alt}
                    draggable={false}
                    loading={copy === 1 && i < 4 ? "eager" : "lazy"}
                  />
                ) : (
                  /* The export has not landed yet. The slot still holds the
                     right proportions, so the run's shape is the real one. */
                  <span className={`${styles.pieceArt} ${styles.pieceSlot} ph`}>
                    <span className={`${styles.pieceSlotLabel} bit`}>
                      {item.caption}
                    </span>
                  </span>
                )}
              </button>
              <figcaption className={`${styles.pieceMeta} bit`}>
                <span>{item.project.name}</span>
                <span>{item.caption}</span>
              </figcaption>
            </figure>
          )),
        )}
      </div>

      {/*
        Over the run, not in it, so the artwork passes under them. Both are
        always on: the run has no ends any more, so there is no moment when
        one of them would be fog over nothing.
      */}
      <div className={`${styles.fade} ${styles.fadeLeft}`} />
      <div className={`${styles.fade} ${styles.fadeRight}`} />

      <p className={`${styles.hint} bit`} aria-hidden="true">
        Drag or scroll →
      </p>

      {open !== null ? (
        <Detail index={open} onClose={() => setOpen(null)} onStep={step} />
      ) : null}
    </div>
  );
}
