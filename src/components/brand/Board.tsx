"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { brandPieces } from "@/data/brand";
import Lightbox from "./Lightbox";
import styles from "./brand.module.css";

/** Past this, a pointer gesture is a drag and not a click. */
const DRAG_SLOP = 4;

type Offsets = Record<number, { dx: number; dy: number }>;

/**
 * The brand work as a board: one canvas larger than the window, panned by
 * dragging the space between the pieces, with every piece able to be picked
 * up and put down somewhere else. Clicking one opens it.
 *
 * Positions are kept as offsets from each piece's resting place rather than
 * as absolute coordinates, so the layout in the data stays the source of
 * truth and a piece can always be traced back to where it was designed.
 */
/*
  A margin, not a bleed. The arrangement was deliberately scaled 8% past
  the window to signal that it pans, but that was measured against the
  board's height alone, so any wide window cut the sides off instead — and
  the hint under the board already says it drags. It opens fully in view
  now and pans from there.
*/
const FIT = 0.94;
/* Below this the pieces stop being legible; pan instead of shrinking. */
const MIN_SCALE = 0.42;
/*
  The column the floating nav occupies at the left — its own 172px plus the
  gutter, plus air. The canvas is fitted into what is left beside it rather
  than into the whole window, so a piece can never open underneath the
  menu.
*/
const RAIL_INSET = 240;
/* Breathing room at the other three edges. */
const EDGE = 28;
/* What the identity and nav occupy across the top once they stack. */
const HEAD_RESERVE = 300;

export default function Board() {
  const viewRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  /*
    The canvas is authored at a fixed size and scaled to the window, so the
    arrangement holds its shape everywhere instead of reflowing. Scaled to
    slightly more than the board's height: the arrangement spills past
    every edge, which is what makes it read as something to move around
    rather than a picture that happens to be laid out loosely.
  */
  const [scale, setScale] = useState(1);
  const [offsets, setOffsets] = useState<Offsets>({});
  const [held, setHeld] = useState<number | null>(null);
  const [panning, setPanning] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  /* Which piece the pointer is over. The label it names is rendered
     outside the canvas, so the piece cannot carry it itself. */
  const [hover, setHover] = useState<number | null>(null);

  /* The gesture in flight. A ref, not state: it is written on every
     pointermove and nothing renders off it. */
  const g = useRef<{
    kind: "pan" | "piece";
    index: number;
    startX: number;
    startY: number;
    fromX: number;
    fromY: number;
    moved: number;
  } | null>(null);

  const bounds = useMemo(() => {
    const xs = brandPieces.map((p) => p.x);
    const ys = brandPieces.map((p) => p.y);
    const rs = brandPieces.map((p) => p.x + p.w);
    const bs = brandPieces.map((p) => p.y + p.h);
    return {
      x: Math.min(...xs),
      y: Math.min(...ys),
      w: Math.max(...rs) - Math.min(...xs),
      h: Math.max(...bs) - Math.min(...ys),
    };
  }, []);

  /* Open on the middle of the board rather than its top left corner.
     Layout effect so the first paint is already centred — settling into
     place afterwards would read as the board sliding away from you. */
  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const fit = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      /*
        Contain-fit into the area beside the nav, not into the whole
        window. Fitting to the window and then nudging the result sideways
        could only ever trade one overlap for another — there is no slack
        to nudge into once the canvas already fills the width. Reserving
        the column first means the fit accounts for it.

        Fitting on the board's height alone, as this did originally,
        ignored the window's width entirely: at 1512x982 the canvas ran
        142px past each side and only 7 of 14 pieces opened fully in view.
      */
      /*
        Which way the nav is in the way depends on the window. On a phone
        it stacks across the top, so the canvas wants the full width and a
        reserve above it; everywhere else it is a column down the left, so
        the reserve is horizontal. Reserving the side on a phone was the
        worst of both — it cost a fifth of a 390px screen to clear a nav
        that was not beside the canvas at all.
      */
      const narrow = vw < 720;
      /*
        Scaled by the root font size: the nav is type, so its column is
        wider on a display where the type is bigger, and a reserve fixed in
        pixels would stop clearing it exactly when the type outgrows it.
      */
      const rootPx =
        parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const reserve = RAIL_INSET * (rootPx / 16);
      const rail = narrow ? 0 : Math.min(reserve, vw * 0.22);
      const head = narrow ? HEAD_RESERVE : 0;
      const availW = Math.max(240, vw - rail - EDGE);
      const availH = Math.max(240, vh - head - EDGE * 2);
      /* A phone is allowed to zoom further out: the arrangement matters
         more than the size of any one piece when the whole thing is the
         width of a hand. */
      const floor = narrow ? 0.3 : MIN_SCALE;
      const k = Math.max(
        floor,
        Math.min(1, Math.min(availW / bounds.w, availH / bounds.h) * FIT)
      );
      setScale(k);
      setPan({
        x: rail + (availW - bounds.w * k) / 2 - bounds.x * k,
        y: head + (availH - bounds.h * k) / 2 - bounds.y * k,
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bounds]);

  const onPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    kind: "pan" | "piece",
    index: number
  ) => {
    if (e.button !== 0 || open !== null) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const off = offsets[index] ?? { dx: 0, dy: 0 };
    g.current = {
      kind,
      index,
      startX: e.clientX,
      startY: e.clientY,
      fromX: kind === "pan" ? pan.x : off.dx,
      fromY: kind === "pan" ? pan.y : off.dy,
      moved: 0,
    };
    if (kind === "pan") setPanning(true);
    else setHeld(index);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = g.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    d.moved = Math.max(d.moved, Math.abs(dx), Math.abs(dy));
    if (d.kind === "pan") setPan({ x: d.fromX + dx, y: d.fromY + dy });
    else
      // The piece's offset is in canvas units, the pointer moves in screen
      // px — without dividing, a piece runs away from the cursor.
      setOffsets((o) => ({
        ...o,
        [d.index]: { dx: d.fromX + dx / scale, dy: d.fromY + dy / scale },
      }));
  };

  const endGesture = (e: React.PointerEvent<HTMLElement>) => {
    const d = g.current;
    g.current = null;
    setPanning(false);
    setHeld(null);
    if (!d) return;
    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    // A press that never travelled is a click on the piece underneath.
    if (d.kind === "piece" && d.moved < DRAG_SLOP) setOpen(d.index);
  };

  /* Trackpads pan the board rather than the page. */
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (open !== null) return;
      e.preventDefault();
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open]);

  const step = useCallback(
    (dir: 1 | -1) =>
      setOpen((i) =>
        i === null ? i : (i + dir + brandPieces.length) % brandPieces.length
      ),
    []
  );

  return (
    <div
      ref={viewRef}
      data-cursor="grab"
      className={`${styles.board} ${panning ? styles.boardPanning : ""}`}
      onPointerDown={(e) => onPointerDown(e, "pan", -1)}
      onPointerMove={onPointerMove}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
      role="group"
      aria-label="Brand work — drag to move around the board"
    >
      <div
        className={styles.canvas}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
        }}
      >
        {brandPieces.map((piece, i) => {
          const off = offsets[i] ?? { dx: 0, dy: 0 };
          return (
            <button
              type="button"
              key={piece.label}
              data-cursor="grab"
              className={`${styles.piece} ${held === i ? styles.pieceHeld : ""}`}
              style={{
                left: piece.x,
                top: piece.y,
                width: piece.w,
                height: piece.h,
                transform: `translate3d(${off.dx}px, ${off.dy}px, 0)`,
                ["--d" as string]: `${90 + i * 45}ms`,
              }}
              onPointerDown={(e) => {
                // The board is panned by the space between pieces, so a
                // press that starts on one must not also start a pan.
                e.stopPropagation();
                onPointerDown(e, "piece", i);
              }}
              onPointerMove={onPointerMove}
              onPointerUp={endGesture}
              onPointerCancel={endGesture}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
              onFocus={() => setHover(i)}
              onBlur={() => setHover((h) => (h === i ? null : h))}
              onClick={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpen(i);
                }
              }}
              aria-label={`${piece.label}${piece.note ? `, ${piece.note}` : ""}`}
            >
              <span className={`${styles.pieceArt} ph`} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/*
        The hovered piece's label, drawn outside the canvas so the board's
        zoom cannot shrink the type with it. Its screen box comes from the
        same pan, scale and drag offset the canvas is drawn with, so it
        tracks the piece through a drag without measuring anything.

        The button carries the same text in its aria-label, so this is
        decorative and can stay out of the accessibility tree.
      */}
      {hover !== null && brandPieces[hover]
        ? (() => {
            const piece = brandPieces[hover];
            const off = offsets[hover] ?? { dx: 0, dy: 0 };
            return (
              <p
                className={`${styles.pieceMeta} bit`}
                aria-hidden="true"
                style={{
                  left: pan.x + scale * (piece.x + off.dx),
                  top: pan.y + scale * (piece.y + off.dy + piece.h),
                  width: scale * piece.w,
                }}
              >
                <span>{piece.label}</span>
                {piece.note ? <span>{piece.note}</span> : null}
              </p>
            );
          })()
        : null}

      <p className={`${styles.hint} bit`} aria-hidden="true">
        Drag the board · click a piece
      </p>

      {open !== null ? (
        <Lightbox
          index={open}
          onClose={() => setOpen(null)}
          onStep={step}
        />
      ) : null}
    </div>
  );
}
