"use client";

import type { ReactNode } from "react";
import type { PhotoCard } from "../types";
import { usePhotoUrl } from "./usePhotoUrl";
import styles from "../knowledge.module.css";

/**
 * A photo card's face: the picture, then whatever words go with it.
 *
 * The frame holds the image's own shape from the start, so the card
 * does not jump when the picture arrives. A very tall picture is
 * cropped to the middle on the card; the full-size view shows all of it.
 *
 * A tap on the picture opens it big. The map decides what a tap is (it
 * has to tell one from the start of a drag), so the frame only says
 * where it is with `data-open`. Enter or space opens it from the keyboard.
 */
export default function PhotoBody({
  card,
  open,
  children,
}: {
  card: PhotoCard;
  open?: () => void;
  children?: ReactNode;
}) {
  const stored = usePhotoUrl(card.photoId);
  const src = card.src ?? stored;
  const label = card.caption || card.title || "Photo";
  return (
    <>
      <div
        className={styles.photoFrame}
        data-photo-frame
        data-open={open ? "" : undefined}
        role={open ? "button" : undefined}
        tabIndex={open ? 0 : undefined}
        aria-label={open ? `See full size: ${label}` : undefined}
        style={{ aspectRatio: `${card.w} / ${card.h}` }}
        onKeyDown={(e) => {
          if (open && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            open();
          }
        }}
      >
        {src && (
          // A blob URL or a file on the site, already the right size.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={open ? "" : label} draggable={false} className={styles.photo} />
        )}
      </div>
      {children}
    </>
  );
}
