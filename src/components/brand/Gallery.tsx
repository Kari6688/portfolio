"use client";

import { useEffect, useRef, useState } from "react";
import { brandPieces } from "@/data/brand";
import styles from "./brand.module.css";

/**
 * Bottom-aligned run of image placeholders that scrolls sideways. Drag,
 * wheel and keyboard all move it; the vertical wheel axis is mapped across
 * so a trackpad flick works without a horizontal gesture.
 */
export default function Gallery() {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ startX: 0, startScroll: 0, moved: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      // Only hijack the vertical axis while there is somewhere to go.
      const max = el.scrollWidth - el.clientWidth;
      // Clamp instead of bailing out: refusing any delta that overshot left
      // the last stretch of the run unreachable by wheel.
      const next = Math.max(0, Math.min(max, el.scrollLeft + e.deltaY));
      if (next === el.scrollLeft) return; // at an end — let the page have it
      e.preventDefault();
      el.scrollLeft = next;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    el.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startScroll: el.scrollLeft, moved: 0 };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !dragging) return;
    const dx = e.clientX - drag.current.startX;
    drag.current.moved = Math.max(drag.current.moved, Math.abs(dx));
    el.scrollLeft = drag.current.startScroll - dx;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !dragging) return;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    setDragging(false);
  };

  return (
    <div className={styles.galleryWrap}>
      <div className={`${styles.fade} ${styles.fadeLeft}`} />
      <div className={`${styles.fade} ${styles.fadeRight}`} />

      <div
        ref={ref}
        className={`${styles.gallery} ${dragging ? styles.galleryDragging : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        tabIndex={0}
        role="region"
        aria-label="Brand work"
      >
        {brandPieces.map((piece, i) => (
          <figure
            key={piece.label}
            className={`${styles.piece} ph`}
            style={{
              ["--h" as string]: piece.h,
              ["--d" as string]: `${120 + i * 55}ms`,
            }}
          >
            <figcaption className={`${styles.pieceMeta} bit`}>
              <span>{piece.label}</span>
              {piece.note ? <span>{piece.note}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>

      <p className={`${styles.hint} bit`} aria-hidden="true">
        Drag or scroll →
      </p>
    </div>
  );
}
