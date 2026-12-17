"use client";

import { useRef } from "react";
import styles from "./postcard.module.css";

/**
 * Transform guides round whatever is picked up on the front, the stamp
 * or the greeting: a dashed box, a handle on each corner to make it
 * bigger or smaller, and one on a stalk above it to turn it.
 *
 * They sit inside the thing they guide, so they turn with it; their
 * lines and handles are drawn at the same size whatever its scale.
 * Both work about its middle, which a turn does not move.
 */

export const SCALE = { min: 0.55, max: 1.7 };
const clampScale = (s: number) => Math.min(SCALE.max, Math.max(SCALE.min, s));

/* Within this many degrees of square, a turn settles on square. */
const SNAP = 3;
const snap = (r: number) => {
  const q = Math.round(r / 90) * 90;
  return Math.abs(r - q) < SNAP ? q : r;
};

type Grab = { cx: number; cy: number; d0: number; a0: number; s0: number; r0: number; kind: "scale" | "turn" };

export default function Guides({
  scale,
  rot,
  onChange,
  below,
}: {
  /** Near the top of the card the turning handle hangs below instead, clear of the edge. */
  below?: boolean;
  scale: number;
  /** Degrees. */
  rot: number;
  onChange: (scale: number, rot: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);

  const down = (kind: Grab["kind"]) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const host = ref.current?.parentElement;
    if (!host) return;
    /* a box turned about its middle keeps its middle */
    const r = host.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = {
      cx,
      cy,
      d0: Math.max(4, Math.hypot(e.clientX - cx, e.clientY - cy)),
      a0: Math.atan2(e.clientY - cy, e.clientX - cx),
      s0: scale,
      r0: rot,
      kind,
    };
  };
  const move = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    e.stopPropagation();
    if (g.kind === "scale") {
      const d = Math.hypot(e.clientX - g.cx, e.clientY - g.cy);
      onChange(clampScale(g.s0 * (d / g.d0)), rot);
    } else {
      const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
      let r = g.r0 + ((a - g.a0) * 180) / Math.PI;
      r = ((((r + 180) % 360) + 360) % 360) - 180;
      onChange(scale, snap(r));
    }
  };
  const up = (e: React.PointerEvent) => {
    if (!grab.current) return;
    e.stopPropagation();
    grab.current = null;
  };
  const handle = (kind: Grab["kind"]) => ({
    onPointerDown: down(kind),
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
  });

  return (
    <div ref={ref} className={styles.guides} style={{ ["--gs" as string]: scale }} data-below={below || undefined} aria-hidden="true">
      <span className={styles.guideBox} />
      {(["nw", "ne", "se", "sw"] as const).map((c) => (
        <span key={c} className={`${styles.guideHandle} ${styles.guideScale}`} data-c={c} {...handle("scale")} />
      ))}
      <span className={styles.guideStalk} />
      <span className={`${styles.guideHandle} ${styles.guideTurn}`} {...handle("turn")} />
    </div>
  );
}

/** Keys for the one that is picked up: + and − to size it, [ and ] to turn it. */
export function transformKey(e: React.KeyboardEvent, scale: number, rot: number, onChange: (s: number, r: number) => void) {
  const step = e.shiftKey ? 15 : 3;
  if (e.key === "+" || e.key === "=") onChange(clampScale(scale * 1.06), rot);
  else if (e.key === "-" || e.key === "_") onChange(clampScale(scale / 1.06), rot);
  else if (e.key === "[") onChange(scale, rot - step);
  else if (e.key === "]") onChange(scale, rot + step);
  else return false;
  e.preventDefault();
  return true;
}
