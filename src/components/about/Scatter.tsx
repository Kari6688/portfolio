"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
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

/**
 * A pile you can push around.
 *
 * Each card lies where it was dropped, tilted, and comes to the top of
 * the pile while it is being moved. The drag is written straight to the
 * element's transform rather than through state — a card being dragged
 * is the one thing on the page that cannot wait for a render.
 *
 * Below the band's breakpoint the pile becomes a row you scroll: there
 * is no room to scatter anything on a phone, and dragging there fights
 * the page for the same gesture.
 */
export default function Scatter({ items }: { items: ScatterItem[] }) {
  const pos = useRef(new Map<string, { x: number; y: number }>());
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
    <div className={styles.band}>
      {items.map((item) => (
        <div
          key={item.id}
          className={styles.item}
          style={{
            left: `${item.x}%`,
            top: `${item.y}%`,
            width: `${item.w}rem`,
            ["--tilt" as string]: `${item.tilt}deg`,
          }}
          onPointerDown={(e) => onPointerDown(e, item.id)}
          onPointerMove={onPointerMove}
          onPointerUp={end}
          onPointerCancel={end}
        >
          {item.node}
        </div>
      ))}
    </div>
  );
}
