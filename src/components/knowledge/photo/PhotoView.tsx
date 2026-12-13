"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PhotoCard } from "../types";
import { usePhotoUrl } from "./usePhotoUrl";
import styles from "../knowledge.module.css";

/**
 * A photo full size, grown out of its card and put back into it.
 *
 * It starts where the picture is on the card and scales up to fill the
 * window, so it is plainly the same picture, bigger. Closing runs it
 * back. Escape, the close button, or a tap anywhere closes it, and focus
 * goes back to the card it came from.
 */
export default function PhotoView({ card, onClose }: { card: PhotoCard; onClose: () => void }) {
  const stored = usePhotoUrl(card.photoId);
  const src = card.src ?? stored;
  const imgRef = useRef<HTMLImageElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const closing = useRef(false);
  const openedAt = useRef(0);
  const [mounted, setMounted] = useState(false);

  const frame = () =>
    document.querySelector<HTMLElement>(`[data-id="${CSS.escape(card.id)}"] [data-photo-frame]`);

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** The transform that puts the big picture over the small one. */
  const fromCard = () => {
    const img = imgRef.current;
    const f = frame();
    if (!img || !f) return null;
    const a = f.getBoundingClientRect();
    const b = img.getBoundingClientRect();
    if (!b.width || !b.height) return null;
    // The card crops a tall picture, so match widths and centres.
    const s = a.width / b.width;
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${s})`;
  };

  useEffect(() => {
    setMounted(true);
    openedAt.current = performance.now();
    returnTo.current = document.activeElement as HTMLElement | null;
  }, []);

  useLayoutEffect(() => {
    if (!mounted) return;
    closeRef.current?.focus({ preventScroll: true });
    backRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  }, [mounted]);

  const grow = () => {
    const img = imgRef.current;
    if (!img) return;
    const t = reduced() ? null : fromCard();
    if (t) {
      img.animate([{ transform: t, borderRadius: "16px" }, { transform: "none", borderRadius: "4px" }], {
        duration: 420,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      });
    } else {
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    }
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const img = imgRef.current;
    const t = reduced() ? null : fromCard();
    const done = () => {
      const f = frame();
      (f ?? returnTo.current)?.focus({ preventScroll: true });
      onClose();
    };
    backRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" });
    if (img && t) {
      img
        .animate([{ transform: "none" }, { transform: t, borderRadius: "16px" }], {
          duration: 300,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          fill: "forwards",
        })
        .finished.then(done, done);
    } else {
      window.setTimeout(done, 200);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
      // One button inside: Tab stays on it.
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) return null;

  const words = [card.title, card.caption].filter(Boolean).join(" — ");

  return createPortal(
    <div
      className={styles.viewer}
      role="dialog"
      aria-modal="true"
      aria-label={words || "Photo"}
      onClick={() => {
        // On a touch screen the tap that opened it sends its click
        // after the viewer is already up; that one is not a close.
        if (performance.now() - openedAt.current > 400) close();
      }}
    >
      <div ref={backRef} className={styles.viewerBack} />
      <figure className={styles.viewerFigure}>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            className={styles.viewerImg}
            src={src}
            alt={words || "Photo"}
            style={{ aspectRatio: `${card.w} / ${card.h}` }}
            onLoad={grow}
          />
        )}
        {words && <figcaption className={styles.viewerCaption}>{words}</figcaption>}
      </figure>
      <button
        ref={closeRef}
        type="button"
        className={styles.viewerClose}
        aria-label="Close"
        onClick={(e) => {
          e.stopPropagation();
          close();
        }}
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
