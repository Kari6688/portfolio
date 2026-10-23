"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import styles from "./about.module.css";

export type ScatterItem = {
  id: string;
  /** Where it lies at rest, as a percentage of the band. */
  x: number;
  y: number;
  /** Tilt, in degrees — nothing in a pile is square to the page. */
  tilt: number;
  /** Width in rem at the laptop size; the band scales it from there. */
  w: number;
  node: ReactNode;
};

const SLOP = 6;
/* How long each picture stays on top of the deck. */
const FLIP_MS = 3400;
/* Below this the pile has nowhere to scatter and becomes a deck. */
const DECK_AT = "(max-width: 860px)";

/**
 * A pile you can push around.
 *
 * Each card lies where it was dropped, tilted, and comes to the top of
 * the pile while it is being moved. The drag is written straight to the
 * element's transform rather than through state — a card being dragged
 * is the one thing on the page that cannot wait for a render.
 *
 * Below the band's breakpoint it becomes a deck instead: the same cards
 * squared up on one another and flipping through on their own, a few
 * seconds apiece. There is no room to scatter anything on a phone, a
 * drag there fights the page for the same gesture, and a row you scroll
 * sideways leaves most of the pictures off the edge of the screen.
 */
export default function Scatter({ items }: { items: ScatterItem[] }) {
  const pos = useRef(new Map<string, { x: number; y: number }>());
  const [deck, setDeck] = useState(false);
  /* Which card is on top, then the one behind it, and so on. */
  const [order, setOrder] = useState(() => items.map((i) => i.id));

  useEffect(() => {
    const mq = window.matchMedia(DECK_AT);
    const sync = () => setDeck(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!deck) return;
    /* Someone who has asked for less motion gets the deck standing
       still; the cards are all still reachable, the top one is just the
       top one. */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tick = window.setInterval(
      () => setOrder((o) => [...o.slice(1), o[0]]),
      FLIP_MS,
    );
    return () => window.clearInterval(tick);
  }, [deck]);
  const top = useRef(1);
  const drag = useRef<{
    id: string;
    el: HTMLElement;
    fromX: number;
    fromY: number;
    startX: number;
    startY: number;
    moved: number;
    captured: boolean;
  } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
    const el = e.currentTarget;
    const at = pos.current.get(id) ?? { x: 0, y: 0 };
    /*
      No pointer capture yet. Capturing on the press retargets the
      compatibility click to the capture target, so a card with a link
      inside it stops opening — the press has to pass the slop first.
    */
    drag.current = {
      id,
      el,
      fromX: at.x,
      fromY: at.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: 0,
      captured: false,
    };
    top.current += 1;
    el.style.zIndex = String(top.current);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (!d.captured) {
      if (d.moved <= SLOP) return;
      d.el.setPointerCapture(e.pointerId);
      d.el.dataset.dragging = "true";
      d.captured = true;
    }
    const x = d.fromX + dx;
    const y = d.fromY + dy;
    pos.current.set(d.id, { x, y });
    d.el.style.setProperty("--dx", `${x}px`);
    d.el.style.setProperty("--dy", `${y}px`);
  };

  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    /* A press that went nowhere is a click on whatever is inside; a drag
       is not, so swallow it. */
    if (d.captured) {
      const swallow = (ev: Event) => ev.stopPropagation();
      d.el.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => d.el.removeEventListener("click", swallow, true), 0);
    }
    if (d.captured) d.el.releasePointerCapture?.(e.pointerId);
    delete d.el.dataset.dragging;
    drag.current = null;
  };

  return (
    <div className={`${styles.band} ${deck ? styles.bandDeck : ""}`}>
      {items.map((item) => {
        /* In the deck, depth is everything: it sets the scale, the lift
           and what is still visible. The cards keep their place in the
           DOM and only their depth changes, so the browser eases them
           between slots instead of re-mounting a new top card. */
        const depth = deck ? Math.max(0, order.indexOf(item.id)) : 0;
        return (
          <div
            key={item.id}
            className={styles.item}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: `${item.w}rem`,
              ["--tilt" as string]: `${item.tilt}deg`,
              ["--d" as string]: String(depth),
              zIndex: deck ? items.length - depth : undefined,
            }}
            /* Past the third card there is nothing to see; the attribute
               is what the stylesheet fades out. */
            data-deep={deck && depth > 2 ? "" : undefined}
            onPointerDown={deck ? undefined : (e) => onPointerDown(e, item.id)}
            onPointerMove={deck ? undefined : onPointerMove}
            onPointerUp={deck ? undefined : end}
            onPointerCancel={deck ? undefined : end}
          >
            {item.node}
          </div>
        );
      })}
    </div>
  );
}
