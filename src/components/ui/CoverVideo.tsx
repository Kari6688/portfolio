"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./coverVideo.module.css";

/** How long to let playback get going before falling back to the still. */
const START_GRACE_MS = 1200;

/**
 * A cover that moves.
 *
 * The still is what renders on the server and what stays for anyone who
 * has asked for less motion — the video is only swapped in after mount,
 * once we know motion is welcome, so a reduced-motion visitor never
 * downloads it. It also means the card has something to show before
 * hydration rather than an empty frame.
 *
 * `autoPlay` alone is not enough on a phone. iOS refuses to start any
 * video while Low Power Mode is on, and an in-app browser can be
 * configured to require a tap for all playback; in both cases the markup
 * is correct and the clip simply never runs. So the video is started by
 * hand as well, retried off the first gesture that comes along, and if it
 * still has not begun the still fades in over it — the composition, on the
 * same ground, rather than a card that reads as broken.
 *
 * No poster: the clip fades in from an empty frame and back out to one, so
 * it loops without a seam, and at the turn the card's own ground is what
 * shows through. A poster holding the settled composition would flash
 * against that — which is also why the still starts hidden and only
 * appears once playback is known to have failed.
 */
export default function CoverVideo({
  src,
  webm,
  still,
  alt,
  className,
  paused = false,
}: {
  src: string;
  webm?: string;
  still: string;
  alt: string;
  className?: string;
  /**
   * Held, by something outside this component — a stop button beside the
   * clip, say. It has to be a prop rather than a plain `v.pause()` from
   * outside, because the retries below treat a paused video as one that
   * never got going and start it again; a deliberate stop has to be
   * told apart from a refused one.
   */
  paused?: boolean;
}) {
  const [motion, setMotion] = useState(false);
  const [stalled, setStalled] = useState(false);
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!motion || !v) return;

    /* Stopped on purpose. Nothing to retry and nothing to wait for, so
       none of the machinery below is attached — and the still stays
       down, because the clip is not failing, it is holding. */
    if (paused) {
      v.pause();
      setStalled(false);
      return;
    }

    /*
      Set on the element, not just in the JSX. Muted is the whole basis on
      which a browser allows an unprompted video to run, and it is read off
      the property at the moment play() is called — an attribute React has
      not reflected yet is an attribute the autoplay policy does not see.
    */
    v.muted = true;
    v.playsInline = true;

    let live = true;
    const settle = (on: boolean) => {
      if (live) setStalled(on);
    };

    const attempt = () => {
      if (!live) return;
      const p = v.play();
      /* A rejection here is the definitive no — Low Power Mode and the
         "user action required" webview setting both land on it — so there
         is nothing to wait for and the still can come up at once. */
      if (p) p.catch(() => settle(true));
    };

    /*
      `timeupdate`, not `playing`. A `playing` event says the request was
      accepted; it fires even when the clip is stopped again in the same
      breath, which is what a browser that has decided not to run video
      actually does — so treating it as proof left the still suppressed in
      front of a frozen first frame. `timeupdate` only fires while frames
      are moving, which is the thing we are trying to establish.
    */
    const onMoving = () => settle(false);
    /* Stopped, whether it ever got going or not. `loop` means this is
       never the clip reaching its end. */
    const onStopped = () => settle(true);

    /*
      Any gesture is a chance to start. A tap is the one thing that lifts a
      user-action requirement, and coming back to the tab re-runs an
      attempt the browser may have dropped while it was hidden.
    */
    const retry = () => {
      if (v.paused) attempt();
    };

    /* Nothing rejected and nothing started: give the network a moment
       before deciding, so a slow first chunk is not read as a refusal. */
    const grace = window.setTimeout(() => {
      if (v.paused) settle(true);
    }, START_GRACE_MS);

    v.addEventListener("timeupdate", onMoving);
    v.addEventListener("pause", onStopped);
    window.addEventListener("touchend", retry, { passive: true });
    window.addEventListener("pointerdown", retry, { passive: true });
    document.addEventListener("visibilitychange", retry);
    attempt();

    return () => {
      live = false;
      window.clearTimeout(grace);
      v.removeEventListener("timeupdate", onMoving);
      v.removeEventListener("pause", onStopped);
      window.removeEventListener("touchend", retry);
      window.removeEventListener("pointerdown", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [motion, paused]);

  if (!motion) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img className={className} src={still} alt={alt} />;
  }

  /*
    H.264 first: for this clip it measured both smaller and sharper than
    VP9 — 404K at 0.995 SSIM against 620K at 0.985 — so every browser that
    can decode it should. The WebM is there for the ones that cannot, which
    is open-source Chromium builds and some Linux Firefox packages; a
    browser takes the first source it can play, so those fall through to it
    and everyone else never requests it.
  */
  return (
    <span className={`${styles.frame} ${className ?? ""}`}>
      <video
        ref={ref}
        className={styles.art}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label={alt}
      >
        <source src={src} type="video/mp4" />
        {webm ? <source src={webm} type="video/webm" /> : null}
      </video>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={`${styles.art} ${styles.still}`}
        data-shown={stalled ? "true" : "false"}
        src={still}
        alt=""
        aria-hidden="true"
      />
    </span>
  );
}
