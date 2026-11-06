"use client";

import { useEffect, type RefObject } from "react";

/**
 * The card leans towards the pointer, and its edge lights up where the
 * pointer is.
 *
 * Ported from the tilt-card component Karima supplied. The shape of it is
 * hers: two sets of numbers, one where the pointer actually is and one the
 * card has caught up to, eased towards each other a fraction every frame.
 * Nothing is animated by CSS — a transition would fight a value that is
 * being rewritten sixty times a second, and the easing has to be the same
 * on the way out as on the way in, which a transition cannot promise once
 * the pointer leaves mid-travel.
 *
 * Five custom properties come out of it and the stylesheet decides what
 * they mean: `--x`/`--y` are where the pointer is in the card, `--rx`/`--ry`
 * the lean, and `--hover` how far in the whole thing is, 0 to 1. The last
 * one carries the lift and the shadow too, so the card arrives and leaves
 * as one movement rather than as a transition racing a loop.
 *
 * The frame loop stops as soon as the numbers have settled, so a page of
 * six cards costs nothing until one of them is under the pointer.
 */
type Options = {
  /** Off for a card that is not a link: a slab of artwork that leans and
   *  lights up when you point at it has promised something it does not do. */
  enabled?: boolean;
  /** Degrees at full lean. A whole degree is already a lot on a card this
   *  wide — the corner travels about three pixels. */
  tilt?: number;
  /** 4–30. Higher is smoother and slower to follow. */
  ease?: number;
};

export default function useTilt(
  ref: RefObject<HTMLElement | null>,
  { enabled = true, tilt = 1, ease = 30 }: Options = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    /* No pointer to follow, so nothing to follow it with. The card keeps
       its own hover states; it just does not lean. */
    if (!window.matchMedia("(hover: hover)").matches) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* Where the pointer is (t), and where the card has got to (c). */
    const c = { px: 0.5, py: 0.5, h: 0 };
    const t = { px: 0.5, py: 0.5, h: 0 };
    const k = 1 / Math.max(ease / 4, 1);
    let raf = 0;

    const tick = () => {
      c.px += (t.px - c.px) * k;
      c.py += (t.py - c.py) * k;
      c.h += (t.h - c.h) * k;

      /* Reduced motion keeps the light and drops the movement — the edge
         still says where the pointer is, the card just stays flat. */
      const deg = reduced.matches ? 0 : tilt;
      const ry = (c.px - 0.5) * 2 * deg;
      const rx = (0.5 - c.py) * 2 * deg;

      el.style.setProperty("--x", `${(c.px * 100).toFixed(2)}%`);
      el.style.setProperty("--y", `${(c.py * 100).toFixed(2)}%`);
      el.style.setProperty("--rx", `${(rx * c.h).toFixed(3)}deg`);
      el.style.setProperty("--ry", `${(ry * c.h).toFixed(3)}deg`);
      el.style.setProperty("--hover", c.h.toFixed(3));

      const settled =
        Math.abs(t.px - c.px) + Math.abs(t.py - c.py) + Math.abs(t.h - c.h) <
        0.001;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return {
        x: Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1),
        y: Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1),
      };
    };

    const onEnter = (e: PointerEvent) => {
      /* Start the light where the pointer came in, rather than sweeping it
         across from the middle of a card nobody pointed at. */
      const p = pos(e);
      c.px = t.px = p.x;
      c.py = t.py = p.y;
      t.h = 1;
      kick();
    };

    const onMove = (e: PointerEvent) => {
      const p = pos(e);
      t.px = p.x;
      t.py = p.y;
      kick();
    };

    const onLeave = () => {
      t.h = 0;
      kick();
    };

    /* Arrived at by keyboard: there is no pointer to put the light under,
       so it sits on the top edge, which is the edge you came in over. */
    const onFocus = () => {
      t.px = 0.5;
      t.py = 0;
      t.h = 1;
      kick();
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("focus", onFocus);
    el.addEventListener("blur", onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("focus", onFocus);
      el.removeEventListener("blur", onLeave);
      for (const name of ["--x", "--y", "--rx", "--ry", "--hover"]) {
        el.style.removeProperty(name);
      }
    };
  }, [ref, enabled, tilt, ease]);
}
