"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import CoverVideo from "@/components/ui/CoverVideo";
import type { Media } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

type Side = { name: string; media: Media };
type Clip = { src: string; webm?: string; still: string };

/**
 * Two phones side by side: the screen that was, and the screen that
 * replaced it, playing.
 *
 * The toggle version of this block, `compare`, puts the two states in
 * the same place so the eye reads the change rather than the frames.
 * That is the right instrument when the two screens are the same shape.
 * This one is for when they are not: the page that replaced the landing
 * page is more than twice as tall, and most of what is new about it —
 * the price, the renewal, the ratings, the press — is below the fold.
 * A toggle showing the top of it would hide the argument.
 *
 * So the after runs, as a recording of someone scrolling it, and the
 * before holds still beside it. The before had nothing further down
 * worth seeing; that was the problem with it.
 *
 * On a phone it becomes the toggle after all. Side by side on a 350px
 * screen the two handsets are 120px each, which is a picture of a
 * comparison rather than one — and stacked, the before has scrolled off
 * the top by the time the after is on screen, so there is nothing to
 * compare either. One at a time in one place is the only arrangement
 * left that still shows a difference.
 */
export default function BeforeAfter({
  label,
  before,
  after,
  clip,
  caption,
}: {
  label?: string;
  before: Side;
  after: Side;
  /** The after, as a recording. Without it the after is a still too. */
  clip?: Clip;
  caption?: string;
}) {
  const [i, setI] = useState(0);
  const uid = useId();
  const names = [before.name, after.name];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    /* Either arrow goes to the other one: with two tabs there is nowhere
       else for left and right to lead. */
    const next = (i + 1) % 2;
    setI(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  /*
    The handset, which is Karima's own render rather than a drawing of
    one. It was a shell built out of gradients and radii before, and a
    rail that is really brushed metal with a camera in it is a thing to
    photograph, not to approximate in CSS.

    The screen sits under it and the frame is laid over the top, so the
    glass is a hole in a picture rather than a box with a border: the
    rounded corners, the island and the side buttons all come from the
    render, and the only numbers here are where the hole is — 4.38% in
    from the left, 1.55% down, 91.23% wide, 96.9% tall, measured off the
    file's own alpha.

    It is decoration and says nothing a screen reader needs, so only the
    screen inside carries a label.
  */
  const phone = (children: ReactNode) => (
    <span className={styles.baPhone}>
      <span className={styles.baScreen}>{children}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.baFrame}
        src="/img/rebates/phone-frame.webp"
        alt=""
        aria-hidden="true"
      />
    </span>
  );

  const still = (media: Media) =>
    media.src ? (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img className={styles.baShot} src={media.src} alt={media.label} />
    ) : (
      <span className={`${styles.baShot} ${styles.baPh} ph`}>{media.label}</span>
    );

  return (
    <figure className={styles.ba}>
      {/*
        The switch, drawn only where it is the control: above 640 both
        phones are on screen and a switch would be asking which of two
        things you can already see you would like to see.
      */}
      <div
        className={styles.baToggle}
        role="tablist"
        aria-label={label ?? "Before and after"}
        onKeyDown={onKeyDown}
        style={{ ["--i" as string]: String(i) }}
      >
        <span className={styles.toggleThumb} aria-hidden="true" />
        {names.map((name, j) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${uid}-tab-${j}`}
            aria-selected={i === j}
            tabIndex={i === j ? 0 : -1}
            className={`${styles.toggleBtn} bit`}
            onClick={() => setI(j)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className={styles.baPanel} data-side={i === 0 ? "before" : "after"}>
        <div className={`${styles.baCol} ${styles.baBefore}`}>
          <p className={`${styles.baName} bit`}>{before.name}</p>
          {phone(still(before.media))}
        </div>

        <div className={`${styles.baCol} ${styles.baAfter}`}>
          <p className={`${styles.baName} bit`}>{after.name}</p>
          {phone(
            clip ? (
              <CoverVideo
                className={styles.baShot}
                src={clip.src}
                webm={clip.webm}
                still={clip.still}
                alt={after.media.label}
              />
            ) : (
              still(after.media)
            ),
          )}
        </div>
      </div>

      {label || caption ? (
        <figcaption className={styles.baFoot}>
          {label ? <span className={`${styles.baLabel} bit`}>{label}</span> : null}
          {caption ? <span className={styles.baCaption}>{caption}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
