"use client";

import { useId, useState, type KeyboardEvent } from "react";
import CoverVideo from "@/components/ui/CoverVideo";
import type { CompareSide } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

/**
 * Two states of one thing, with a switch between them.
 *
 * The copy and the artwork change together. Set side by side, a before
 * and an after are read as two pictures and the eye spends its time on
 * the frames; set in the same place, one after the other, there is
 * nothing to compare but the change itself.
 *
 * Only the chosen side is in the DOM. Stacking both would hold the box
 * open at the taller of the two, and here the after *is* the taller one
 * — that extra height is part of what changed.
 */
export default function Compare({
  label,
  sides,
  start = 0,
  caption,
}: {
  label?: string;
  sides: [CompareSide, CompareSide];
  start?: 0 | 1;
  caption?: string;
}) {
  const [i, setI] = useState<number>(start);
  const uid = useId();
  const side = sides[i];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    /* Either arrow goes to the other one: with two tabs there is nowhere
       else for left and right to lead. */
    const next = (i + 1) % 2;
    setI(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  return (
    <figure className={styles.compare}>
      <div className={styles.compareHead}>
        {label ? <p className={`${styles.compareLabel} bit`}>{label}</p> : null}
        <div
          className={styles.toggle}
          role="tablist"
          aria-label={label ?? "Before and after"}
          onKeyDown={onKeyDown}
          style={{ ["--i" as string]: String(i) }}
        >
          {/* The marker slides under the names rather than each of them
              lighting up in turn: one thing moving reads as one choice. */}
          <span className={styles.toggleThumb} aria-hidden="true" />
          {sides.map((s, j) => (
            <button
              key={s.name}
              type="button"
              role="tab"
              id={`${uid}-tab-${j}`}
              aria-selected={j === i}
              aria-controls={`${uid}-panel`}
              tabIndex={j === i ? 0 : -1}
              className={`${styles.toggleBtn} bit`}
              onClick={() => setI(j)}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      <div
        className={styles.compareBody}
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${i}`}
        /* Keyed on the side, so the panel fades in again each time
           rather than the new copy appearing in place. */
        key={i}
      >
        <div className={styles.compareMedia}>
          {side.clip ? (
            /* A recording of the thing working, rather than a frame of
               it. Keyed with the panel, so switching sides starts the
               other clip from its first frame instead of resuming it
               wherever the last one happened to be. */
            <CoverVideo
              className={`${styles.compareArt} ${styles.compareClip}`}
              src={side.clip.src}
              webm={side.clip.webm}
              still={side.clip.still}
              alt={side.media.label}
            />
          ) : side.media.src ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              className={styles.compareArt}
              data-fit={side.media.fit ?? "contain"}
              src={side.media.src}
              alt={side.media.label}
              loading="lazy"
            />
          ) : (
            <span
              className={`${styles.compareArt} ph`}
              role="img"
              aria-label={side.media.label}
              style={
                side.media.ratio
                  ? ({ ["--ratio" as string]: String(side.media.ratio) } as object)
                  : undefined
              }
            >
              <span className="ph-label bit">{side.media.label}</span>
            </span>
          )}
        </div>

        {side.title || side.body || side.points ? (
          <div className={styles.compareCopy}>
            {side.title ? <p className={styles.compareTitle}>{side.title}</p> : null}
            {side.body ? <p className={styles.compareText}>{side.body}</p> : null}
            {side.points ? (
              <ul className={styles.points}>
                {side.points.map((point) => (
                  <li className={styles.point} key={point}>
                    {point}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      {caption ? (
        <figcaption className={styles.figureCaption}>{caption}</figcaption>
      ) : null}
    </figure>
  );
}
