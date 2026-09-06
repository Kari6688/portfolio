"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./casestudy.module.css";

type Item = { id: string; nav: string };

/**
 * Sticky rail from the Figma. The active row is the last section whose top
 * has passed the reading line, which keeps the highlight stable while a
 * long section scrolls by (an intersection-ratio approach flickers here).
 */
export default function SectionNav({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => Boolean(el));

    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.32;

      let current = sections[0]?.id ?? "";
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= line) current = section.id;
      }
      setActive(current);

      if (barRef.current) {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        barRef.current.style.transform = `scaleX(${p})`;
      }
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
  }, [items]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  return (
    <>
      <div className={styles.progress} ref={barRef} aria-hidden="true" />
      <nav className={styles.railNav} aria-label="Sections">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => go(item.id)}
            className={`${styles.railItem} ${
              active === item.id ? styles.railItemActive : ""
            }`}
            aria-current={active === item.id ? "true" : undefined}
          >
            <span className={styles.railDot} aria-hidden="true" />
            {item.nav}
          </button>
        ))}
      </nav>
    </>
  );
}
