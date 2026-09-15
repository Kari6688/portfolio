"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./autoVideo.module.css";

type Props = {
  src: string;
  /** Shown before the first frame decodes, and instead of it under
      reduced motion — so the slot is never an empty box. */
  poster: string;
  /** Describes the footage. Omit on a card whose link is already labelled,
      and the video is marked decorative instead. */
  label?: string;
  /** cover fills the box and crops; contain keeps the whole frame. */
  fit?: "cover" | "contain";
  className?: string;
};

/**
 * A short silent loop standing in for a still. It carries no controls and
 * no sound, so it is artwork rather than media the reader has to operate.
 *
 * autoPlay is deliberately not in the markup: whether it should run is a
 * client-side question (the motion preference, and whether the slot is even
 * on screen), and an attribute would have the browser start it before
 * either could be consulted. Without it the poster simply stays put.
 */
export default function AutoVideo({
  src,
  poster,
  label,
  fit = "cover",
  className = "",
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reduced) {
      v.pause();
      v.currentTime = 0;
      return;
    }
    // Decoding a loop nobody is looking at is just heat.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: "128px" }
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <video
      ref={ref}
      className={`${styles.video} ${fit === "contain" ? styles.contain : ""} ${className}`}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
