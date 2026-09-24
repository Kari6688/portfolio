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
 * The work, as a run you scroll sideways.
 *
 * The wheel is the reason there is any code here at all. A scroll container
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
  /* Which ends have something beyond them. The fades answer to this rather
     than being permanently on: a blur over an edge you have already reached
     is fog over nothing. */
  const [ends, setEnds] = useState({ left: false, right: false });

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

  const readEnds = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEnds({ left: el.scrollLeft > 1, right: el.scrollLeft < max - 1 });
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
      /* Already against that end: hand the gesture back so the page can
         have it, rather than swallowing a scroll that does nothing. */
      if (to === from) return;

      e.preventDefault();
      g.to = to;
      if (!g.raf) {
        g.at = el.scrollLeft;
        g.last = performance.now();
        g.raf = requestAnimationFrame(step);
      }
    };

    /* Anything that moved the run some other way — a drag, a flick, a tab
       to an off-screen piece — is now the truth the glide starts from. */
    const onScroll = () => {
      if (!g.raf) {
        g.to = el.scrollLeft;
        g.at = el.scrollLeft;
      }
      readEnds();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll, { passive: true });

    const ro = new ResizeObserver(readEnds);
    ro.observe(el);
    readEnds();

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      if (g.raf) cancelAnimationFrame(g.raf);
      g.raf = 0;
    };
  }, [readEnds]);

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
        {brandRun.map((item, i) => (
          <figure
            key={`${item.project.slug}-${item.slug}`}
            className={styles.piece}
            style={{
              ["--ratio" as string]: `${item.w} / ${item.h}`,
              ["--d" as string]: `${140 + i * 70}ms`,
            }}
          >
            <button
              type="button"
              className={styles.pieceBtn}
              data-cursor="callout"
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
                  loading={i < 4 ? "eager" : "lazy"}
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
        ))}
      </div>

      {/* Over the run, not in it, so the artwork passes under them. */}
      <div
        className={`${styles.fade} ${styles.fadeLeft}`}
        data-on={ends.left ? "true" : "false"}
      />
      <div
        className={`${styles.fade} ${styles.fadeRight}`}
        data-on={ends.right ? "true" : "false"}
      />

      <p className={`${styles.hint} bit`} aria-hidden="true">
        Drag or scroll →
      </p>

      {open !== null ? (
        <Detail index={open} onClose={() => setOpen(null)} onStep={step} />
      ) : null}
    </div>
  );
}
