"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../advent.module.css";

const TARGET = 27.8;
const RUN = 1100;

/* The site's own out-curve, so the number lands the way everything else
   on the page does. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Day 2 — a number that arrives.
 *
 * Three rules, and the third is the one usually missed.
 *
 * It runs when it is on screen, not when it mounts, so a figure three
 * sections down has not already finished counting by the time you reach
 * it. It runs once: a number that re-counts every time it scrolls past
 * is a fidget, not an emphasis. And it does not run at all for anyone
 * who has asked for less motion — they get the figure, immediately,
 * which is what everyone is there for anyway.
 *
 * The digits are tabular, so the width does not jitter as it climbs.
 */
export default function ArrivingNumber() {
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || ran.current) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      ran.current = true;
      setShown(TARGET);
      setDone(true);
      return;
    }

    let frame = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || ran.current) return;
        ran.current = true;
        io.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / RUN);
          setShown(TARGET * easeOut(t));
          if (t < 1) frame = requestAnimationFrame(step);
          else setDone(true);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={styles.demo} ref={ref}>
      {/* The figure a screen reader gets is the real one, from the first
          paint — the count is decoration and is hidden from it. */}
      <p className={styles.bigNum} aria-hidden="true">
        +{shown.toFixed(1)}
        <span className={styles.bigNumUnit}>%</span>
      </p>
      <p className="visually-hidden">Trial signup, up 27.8 per cent.</p>
      <p className={styles.bigNumLabel}>Trial signup</p>
      <p className={`${styles.demoNote} bit`}>
        {done ? "Counted once, on arrival" : "Counting"}
      </p>
    </div>
  );
}
