"use client";

import { useEffect, useState } from "react";

/**
 * A cover that moves.
 *
 * The still is what renders on the server and what stays for anyone who
 * has asked for less motion — the video is only swapped in after mount,
 * once we know motion is welcome, so a reduced-motion visitor never
 * downloads it. It also means the card has something to show before
 * hydration rather than an empty frame.
 *
 * No poster: the clip fades in from an empty frame and back out to one, so
 * it loops without a seam, and at the turn the card's own ground is what
 * shows through. A poster holding the settled composition would flash
 * against that.
 */
export default function CoverVideo({
  src,
  webm,
  still,
  alt,
  className,
}: {
  src: string;
  webm?: string;
  still: string;
  alt: string;
  className?: string;
}) {
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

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
    <video
      className={className}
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
  );
}
