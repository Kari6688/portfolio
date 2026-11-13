"use client";

import { useEffect, useState } from "react";
import styles from "./internal.module.css";

type Item = { id: string; nav: string };

/**
 * The sticky rail, as the case studies have it: the way out at the head,
 * the sections under it, and the one you are reading marked.
 *
 * It differs in one thing. The sections here are <details>, so a row can
 * point at something that is currently shut — scrolling to a collapsed
 * summary lands you on a heading with nothing under it. Clicking a row
 * opens its section first, then goes, which is what the row looks like
 * it promises.
 *
 * The active row is the last section whose top has passed the reading
 * line, which holds steady while a long section scrolls by where an
 * intersection ratio flickers.
 */
export default function InternalNav({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  /*
    Shut on a phone, where the rail is not a rail.

    There is no margin to stand a list of sections in at that size, so it
    rejoins the column — and four rows of contents between the top bar
    and the first word of the page is a table of contents nobody asked
    for. Closed, it is one line saying where you are, which opens into
    the list and shuts again behind whichever row you pick.
  */
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.32;
      let current = items[0]?.id ?? "";
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= line) current = item.id;
      }
      setActive(current);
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
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  const here = items.find((item) => item.id === active)?.nav ?? "Sections";

  return (
    <nav className={styles.railNav} aria-label="Sections">
      {/* Drawn only where the list is folded away; the stylesheet keeps
          it off the rail at the sizes that have one. */}
      <button
        type="button"
        className={styles.railToggle}
        aria-expanded={open}
        aria-controls="internal-sections"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.railToggleText}>{here}</span>
        <span className={styles.railCaret} aria-hidden="true" />
      </button>

      <div
        className={styles.railList}
        id="internal-sections"
        data-open={open ? "true" : "false"}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setOpen(false);
              go(item.id);
            }}
            className={`${styles.railItem} ${
              active === item.id ? styles.railItemActive : ""
            }`}
            aria-current={active === item.id ? "true" : undefined}
          >
            <span className={styles.railDot} aria-hidden="true" />
            {item.nav}
          </button>
        ))}
      </div>
    </nav>
  );
}
