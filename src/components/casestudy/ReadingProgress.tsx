"use client";

import { useEffect, useRef } from "react";
import styles from "./casestudy.module.css";

/**
 * Reading progress for the page.
 *
 * Rendered at the top level of the document rather than inside the section
 * rail: `position: sticky` on the rail creates a stacking context, which
 * traps a `position: fixed` child inside it and lets ordinary page content
 * paint over the bar. Kept out here, its z-index is measured against the
 * page and nothing can climb above it.
 */
export default function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={styles.progressTrack} aria-hidden="true">
      <div className={styles.progressBar} ref={ref} />
    </div>
  );
}
