"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

type Heading = { id: string; text: string; el: HTMLElement };

const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

/**
 * A tick for each section down the right edge: the one you are reading
 * is longer and darker. Hover the ticks (or tap them on a phone) and they
 * open into an outline of section names, the current one marked with a
 * bar. Pick one to go there.
 */
export default function Ticks({ root }: { root: RefObject<HTMLElement | null> }) {
  const [heads, setHeads] = useState<Heading[]>([]);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);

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

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (heads.length < 2) return null;

  const go = (h: Heading) => {
    h.el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${h.id}`);
    setOpen(false);
  };

  return (
    <nav
      ref={nav}
      aria-label="Sections"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
      className="fixed top-1/2 right-0 z-20 -translate-y-1/2 lg:right-4"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label="Sections"
        onClick={() => setOpen((o) => !o)}
        className={`flex flex-col items-end py-2 pr-1.5 pl-3 transition-opacity duration-200 ${open ? "opacity-0" : "opacity-100"}`}
      >
        {heads.map((h, i) => (
          <span key={h.id} className="flex h-6 items-center">
            <span
              className={`block h-[2px] rounded-full transition-all duration-300 ease-out ${i === at ? "w-5 bg-foreground" : "w-3 bg-muted-foreground/40"}`}
            />
          </span>
        ))}
      </button>

      <div
        className={`absolute top-1/2 right-1.5 w-64 max-w-[calc(100vw-2rem)] origin-right -translate-y-1/2 rounded-2xl border border-border bg-card p-2 text-card-foreground shadow-lg transition-[opacity,transform] duration-200 ease-out ${open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
      >
        <p className="px-3 pt-1.5 pb-1 text-xs text-muted-foreground">On this page</p>
        <ul>
          {heads.map((h, i) => (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                tabIndex={open ? 0 : -1}
                aria-current={i === at ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  go(h);
                }}
                className={`relative flex items-center rounded-lg py-2 pr-3 pl-4 text-sm transition-colors hover:bg-muted ${i === at ? "font-medium text-foreground" : "text-muted-foreground"}`}
              >
                <span
                  aria-hidden
                  className={`absolute top-1/2 left-1.5 h-4 w-[3px] -translate-y-1/2 rounded-full bg-foreground transition-opacity ${i === at ? "opacity-100" : "opacity-0"}`}
                />
                <span className="truncate">{h.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
