"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";

const WIDE = "(min-width: 1000px)";
const KEY = "library:panel";
const VAR = "--library-panel";
const START = 420;
const LEAST = 320;
/* What the menu and the books are always left with beside it. */
const PAGE = 660;

const most = () => Math.max(LEAST, Math.min(820, document.documentElement.clientWidth - PAGE));
const fit = (w: number) => Math.round(Math.max(LEAST, Math.min(most(), w)));

function subscribe(changed: () => void) {
  const q = window.matchMedia(WIDE);
  q.addEventListener("change", changed);
  return () => q.removeEventListener("change", changed);
}

/** Room for a panel beside the books. Without it, a book opens from below. */
export const useWide = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);

/**
 * The panel's width, dragged by its edge and remembered in this browser.
 *
 * It is one variable on the document rather than state: the panel and the
 * page beside it both read it, and dragging moves them without a render.
 */
export function usePanel() {
  const width = useRef(START);
  const edge = useRef<HTMLDivElement | null>(null);

  const set = useCallback((w: number) => {
    width.current = fit(w);
    document.documentElement.style.setProperty(VAR, `${width.current}px`);
    edge.current?.setAttribute("aria-valuenow", String(width.current));
    edge.current?.setAttribute("aria-valuemax", String(most()));
  }, []);

  const keep = () => {
    try {
      localStorage.setItem(KEY, String(width.current));
    } catch {}
  };

  useEffect(() => {
    let wanted = START;
    const read = () => {
      try {
        wanted = Number(localStorage.getItem(KEY)) || START;
      } catch {}
      set(wanted);
    };
    read();
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("resize", read);
      document.documentElement.style.removeProperty(VAR);
    };
  }, [set]);

  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      edge.current = el;
      if (el) set(width.current);
    },
    [set],
  );

  return {
    ref,
    role: "separator" as const,
    tabIndex: 0,
    "aria-orientation": "vertical" as const,
    "aria-label": "Resize the panel",
    "aria-valuemin": LEAST,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) set(document.documentElement.clientWidth - e.clientX);
    },
    onLostPointerCapture: keep,
    onDoubleClick: () => {
      set(START);
      keep();
    },
    onKeyDown: (e: KeyboardEvent) => {
      const to = { ArrowLeft: width.current + 24, ArrowRight: width.current - 24, Home: LEAST, End: most() }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      set(to);
      keep();
    },
  };
}
