"use client";

import { useEffect, useRef } from "react";
import { brandPieces } from "@/data/brand";
import styles from "./brand.module.css";

/**
 * One piece, opened. The artwork takes the larger half and the copy sits
 * beside it; arrows and the left/right keys walk the set without closing.
 *
 * Focus moves in on open and back to whatever opened it on close, and the
 * page behind is locked so a wheel gesture over the scrim does not scroll
 * something the reader cannot see.
 */
export default function Lightbox({
  index,
  onClose,
  onStep,
}: {
  index: number;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}) {
  const piece = brandPieces[index];
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    returnTo.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      returnTo.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onStep]);

  return (
    <div
      className={styles.scrim}
      onPointerDown={(e) => {
        // Only a press that starts on the scrim itself dismisses.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        tabIndex={-1}
      >
        <div
          className={`${styles.panelArt} ph`}
          style={{ ["--ratio" as string]: `${piece.w} / ${piece.h}` }}
          role="img"
          aria-label={piece.label}
        />

        <div className={styles.panelCopy}>
          <p className={`${styles.panelCount} bit`}>
            {String(index + 1).padStart(2, "0")} / {String(brandPieces.length).padStart(2, "0")}
          </p>

          <h2 className={styles.panelTitle} id="lightbox-title">
            {piece.label}
          </h2>
          {piece.note ? (
            <p className={`${styles.panelNote} bit`}>{piece.note}</p>
          ) : null}

          <p className={styles.panelBlurb}>{piece.blurb}</p>

          <div className={styles.panelNav}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => onStep(-1)}
              aria-label="Previous piece"
            >
              ←
            </button>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => onStep(1)}
              aria-label="Next piece"
            >
              →
            </button>
          </div>
        </div>

        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
