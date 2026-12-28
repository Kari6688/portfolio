"use client";

import { useRef, type PointerEvent } from "react";
import { outline } from "./ink";
import type { Tool } from "./types";
import styles from "./margins.module.css";

/**
 * The sheet laid over the page while a pencil is out.
 *
 * One finger draws, so two scroll. Once a stylus has been used the hand
 * is only ever moving the page, and one finger scrolls as well.
 */
export default function InkSurface({
  tool,
  color,
  width,
  grain,
  left,
  right,
  onStroke,
  onRub,
  onTap,
}: {
  tool: Tool;
  color: string;
  width: number;
  grain?: string;
  /** How far past the text it reaches, either side. */
  left: number;
  right: number;
  /** In the text's own coordinates. */
  onStroke: (pts: number[]) => void;
  onRub: (x: number, y: number, first: boolean) => void;
  onTap: (x: number, y: number) => void;
}) {
  const path = useRef<SVGPathElement>(null);
  const pts = useRef<number[] | null>(null);
  const last = useRef({ t: 0, press: 0.5 });
  const touches = useRef(new Map<number, number>());
  const pan = useRef(false);
  const stylus = useRef(false);

  const at = (e: PointerEvent<Element> | globalThis.PointerEvent, r: DOMRect) =>
    [e.clientX - r.left - left, e.clientY - r.top - TOP] as const;

  const show = () => {
    const d = pts.current && tool === "pencil" ? outline(width, pts.current) : "";
    path.current?.setAttribute("d", d);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.pointerType === "pen") stylus.current = true;
    if (e.pointerType === "touch") {
      touches.current.set(e.pointerId, e.clientY);
      if (touches.current.size > 1 || stylus.current) {
        pan.current = true;
        pts.current = null;
        show();
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
    if (e.button !== 0 || pts.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e, e.currentTarget.getBoundingClientRect());
    last.current = { t: e.timeStamp, press: 0.5 };
    pts.current = [x, y, e.pointerType === "pen" ? e.pressure : 0.5];
    if (tool === "eraser") onRub(x, y, true);
    else show();
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && pan.current) {
      const was = touches.current.get(e.pointerId);
      if (was === undefined) return;
      touches.current.set(e.pointerId, e.clientY);
      scroller(e.currentTarget).scrollBy({
        top: (was - e.clientY) / touches.current.size,
        behavior: "instant",
      });
      return;
    }
    const p = pts.current;
    if (!p) return;
    const r = e.currentTarget.getBoundingClientRect();
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const one of all.length ? all : [e.nativeEvent]) {
      const [nx, ny] = at(one, r);
      const [px, py] = p.slice(-3);
      const far = Math.hypot(nx - px, ny - py);
      if (far < 1.8) continue;
      if (tool === "eraser") {
        /* A quick rub is a few points far apart: go along between them. */
        const steps = Math.ceil(far / 6);
        for (let i = 1; i <= steps; i++)
          onRub(px + ((nx - px) * i) / steps, py + ((ny - py) * i) / steps, false);
        p.push(nx, ny, 0);
        continue;
      }
      const speed = far / Math.max(1, one.timeStamp - last.current.t);
      const want = one.pointerType === "pen" ? one.pressure : 0.75 - Math.min(0.5, speed * 0.28);
      const press = last.current.press + (want - last.current.press) * 0.35;
      last.current = { t: one.timeStamp, press };
      /* A little behind the hand, which takes the shake out of it. */
      p.push(px + (nx - px) * 0.7, py + (ny - py) * 0.7, Math.round(press * 100) / 100);
    }
    show();
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    touches.current.delete(e.pointerId);
    if (pan.current) {
      if (!touches.current.size) pan.current = false;
      return;
    }
    const done = pts.current;
    pts.current = null;
    if (done && tool === "pencil" && e.type === "pointerup") onStroke(done);
    show();
  };

  return (
    <div
      className={styles.surface}
      data-tool={tool}
      style={{ left: -left, right: -right, top: -TOP, bottom: -TOP }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      /* A click and not a press: a phone only brings up its keyboard for one. */
      onClick={(e) => {
        e.stopPropagation();
        if (tool === "type")
          onTap(...at(e.nativeEvent as globalThis.PointerEvent, e.currentTarget.getBoundingClientRect()));
      }}
    >
      <svg aria-hidden="true">
        <g transform={`translate(${left} ${TOP})`} filter={grain}>
          <path ref={path} fill={color} />
        </g>
      </svg>
    </div>
  );
}

/** Over the first line and under the last there is room to write too. */
const TOP = 32;

function scroller(el: HTMLElement): Element {
  let up = el.parentElement;
  while (up && up !== document.body) {
    if (/(auto|scroll)/.test(getComputedStyle(up).overflowY)) return up;
    up = up.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}
