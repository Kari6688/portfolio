"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import CoverVideo from "@/components/ui/CoverVideo";
import type { BeforeAfterSide as Side } from "@/data/case-studies/types";
import styles from "./casestudy.module.css";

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
  caption,
}: {
  label?: string;
  before: Side;
  after: Side;
  caption?: string;
}) {
  const [i, setI] = useState(0);
  const uid = useId();
  const names = [before.name, after.name];

  /*
    Nothing is fetched until the block is nearly on screen.

    Five of these on one page is four megabytes of H.264, and every one
    of them starts downloading the moment it mounts — a case study whose
    first screen is a hero image was spending the whole budget on
    recordings three sections further down. The still is in the markup
    from the server either way, so what this changes is when the clip
    behind it is asked for, not what is there to look at.

    400px of margin, which at a reading scroll is about a second of
    warning — enough for the first chunk to land before the block
    arrives, and not so much that it loads for someone who turns back.
  */
  const ref = useRef<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  const [held, setHeld] = useState(false);
  /* Only drawn where there is something to drive: a pair of stills has
     no transport, and under reduced motion there are no videos at all. */
  const [motion, setMotion] = useState(false);
  const plays = Boolean(before.clip || after.clip);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* Back to the top of both, and running. The clips are different
     lengths, so "restart" is the only way to see the two halves from
     the same moment — which is the comparison the block is making. */
  const restart = () => {
    const el = ref.current;
    if (el) {
      for (const v of el.querySelectorAll("video")) v.currentTime = 0;
    }
    setHeld(false);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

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

  /* Either half may play; a half with no clip is a still, and a half
     with neither is the slot waiting on its artwork. */
  const screen = (side: Side) =>
    side.clip ? (
      near ? (
        <CoverVideo
          className={styles.baShot}
          src={side.clip.src}
          webm={side.clip.webm}
          still={side.clip.still}
          alt={side.media.label}
          paused={held}
        />
      ) : (
        /* The same still CoverVideo would show, so the swap is seamless.
           Lazy, because this is the poster for a clip that is itself not
           being fetched yet — five of them at once is half a megabyte of
           JPEG for screens nobody has scrolled to. */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          className={styles.baShot}
          src={side.clip.still}
          alt={side.media.label}
          loading="lazy"
          decoding="async"
        />
      )
    ) : side.media.src ? (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        className={styles.baShot}
        src={side.media.src}
        alt={side.media.label}
        loading="lazy"
        decoding="async"
      />
    ) : (
      <span className={`${styles.baShot} ${styles.baPh} ph`}>
        {side.media.label}
      </span>
    );

  return (
    <figure className={styles.ba} ref={ref}>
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
        {/* Named inside its own ground, in ink. Outside and in grey it
            was a caption on the picture; in here it is the heading of
            the exhibit, which is what it actually is. */}
        {label ? <p className={`${styles.baLabel} bit`}>{label}</p> : null}

        <div className={styles.baGrid}>
          <div className={`${styles.baCol} ${styles.baBefore}`}>
            {phone(screen(before))}
            <p className={`${styles.baName} bit`}>{before.name}</p>
          </div>

          <div className={`${styles.baCol} ${styles.baAfter}`}>
            {phone(screen(after))}
            <p className={`${styles.baName} bit`}>{after.name}</p>
          </div>
        </div>

        {plays && motion ? (
          <div className={styles.baTransport}>
            <button
              type="button"
              className={styles.baBtn}
              onClick={() => setHeld((v) => !v)}
              aria-label={held ? "Play" : "Pause"}
            >
              {held ? (
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M5 3.2 12.4 8 5 12.8Z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <rect x="4.6" y="3.4" width="2.4" height="9.2" rx="0.6" fill="currentColor" />
                  <rect x="9" y="3.4" width="2.4" height="9.2" rx="0.6" fill="currentColor" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className={styles.baBtn}
              onClick={restart}
              aria-label="Restart"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M8 3.4a4.6 4.6 0 1 1-4.46 5.75"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path d="M8 1.2v4.4L4.6 3.4Z" fill="currentColor" />
              </svg>
            </button>
          </div>
        ) : null}
      </div>

      {caption ? (
        <figcaption className={styles.baFoot}>
          <span className={styles.baCaption}>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
