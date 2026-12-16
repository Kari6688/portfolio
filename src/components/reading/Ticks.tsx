"use client";

import { useEffect, useState, type RefObject } from "react";

type Heading = { id: string; text: string; el: HTMLElement };

const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

/**
 * A tick for each section down the right edge: the one you are reading
 * is longer and darker. Tap one to go there. It is the piece's contents
 * at a glance, small enough to sit in the margin of a phone.
 */
export default function Ticks({ root }: { root: RefObject<HTMLElement | null> }) {
  const [heads, setHeads] = useState<Heading[]>([]);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const found = [...el.querySelectorAll<HTMLElement>("h2")].map((h) => {
      if (!h.id) h.id = slug(h.textContent ?? "");
      h.style.scrollMarginTop = "4rem";
      return { id: h.id, text: h.textContent ?? "", el: h };
    });
    setHeads(found);
  }, [root]);

  useEffect(() => {
    if (heads.length < 2) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const line = window.innerHeight * 0.35;
        let i = 0;
        heads.forEach((h, j) => {
          if (h.el.getBoundingClientRect().top <= line) i = j;
        });
        // At the very end, the last section, however short it is.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) i = heads.length - 1;
        setAt(i);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [heads]);

  if (heads.length < 2) return null;

  return (
    <nav
      aria-label="Sections"
      className="fixed top-1/2 right-0 z-10 flex -translate-y-1/2 flex-col items-end py-2 pr-1.5 lg:right-4"
    >
      {heads.map((h, i) => (
        <a
          key={h.id}
          href={`#${h.id}`}
          aria-label={h.text}
          aria-current={i === at ? "location" : undefined}
          title={h.text}
          onClick={(e) => {
            e.preventDefault();
            h.el.scrollIntoView({ behavior: "smooth", block: "start" });
            history.replaceState(null, "", `#${h.id}`);
          }}
          className="group flex h-6 items-center justify-end pl-3"
        >
          <span
            className={`block h-[2px] rounded-full transition-all duration-300 ease-out ${i === at ? "w-5 bg-foreground" : "w-3 bg-muted-foreground/40 group-hover:w-4 group-hover:bg-muted-foreground"}`}
          />
        </a>
      ))}
    </nav>
  );
}
