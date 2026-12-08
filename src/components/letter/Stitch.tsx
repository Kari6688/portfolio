"use client";

import { useEffect, useRef, useState } from "react";
import { THREADS, type StitchId, type Thread } from "./code";

type Pt = [number, number];

/**
 * Stitches along any line, in pixels: walked at a fixed pitch so a
 * stitch is the same size on a long line and a short one. Each stitch
 * knows the line's direction there and its normal, which is all the
 * patterns need: a running stitch lies along the line, a cross sits
 * across it, a zigzag swings either side, a blanket stitch hooks off
 * one side.
 */
export function stitchAlong(points: Pt[], pattern: StitchId, pitch: number, closed = false): string {
  if (pattern === "none" || points.length < 2) return "";
  const pts = closed ? [...points, points[0]] : points;
  const f = (n: number) => n.toFixed(1);
  let d = "";
  let i = 0;
  /* leftover distance carried from one segment to the next */
  let carry = 0;
  for (let j = 0; j < pts.length - 1; j++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[j + 1];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 0.001) continue;
    const tx = (bx - ax) / len;
    const ty = (by - ay) / len;
    const nx = -ty;
    const ny = tx;
    let at = carry;
    while (at + pitch <= len + 0.001) {
      const px = ax + tx * at;
      const py = ay + ty * at;
      const s = pitch;
      if (pattern === "running") {
        d += `M${f(px + tx * s * 0.15)} ${f(py + ty * s * 0.15)}L${f(px + tx * s * 0.75)} ${f(py + ty * s * 0.75)}`;
      } else if (pattern === "cross") {
        const cx = px + tx * s * 0.5;
        const cy = py + ty * s * 0.5;
        const r = s * 0.32;
        /* the cross stays square to the line */
        const ux = (tx + nx) * r * 0.75;
        const uy = (ty + ny) * r * 0.75;
        const vx = (tx - nx) * r * 0.75;
        const vy = (ty - ny) * r * 0.75;
        d += `M${f(cx - ux)} ${f(cy - uy)}L${f(cx + ux)} ${f(cy + uy)}M${f(cx - vx)} ${f(cy - vy)}L${f(cx + vx)} ${f(cy + vy)}`;
      } else if (pattern === "zigzag") {
        const a = s * 0.32;
        const o = i % 2 ? a : -a;
        d += `M${f(px + nx * o)} ${f(py + ny * o)}L${f(px + tx * s - nx * o)} ${f(py + ty * s - ny * o)}`;
      } else if (pattern === "blanket") {
        d += `M${f(px)} ${f(py)}L${f(px + tx * s)} ${f(py + ty * s)}`;
        d += `M${f(px + tx * s * 0.5)} ${f(py + ty * s * 0.5)}l${f(nx * s * 0.7)} ${f(ny * s * 0.7)}`;
      }
      at += pitch;
      i++;
    }
    carry = at - len;
  }
  return d;
}

/** The thread itself: a shadow under it, the colour, and a glint along the top. */
export function Thread({ d, thread }: { d: string; thread: Thread }) {
  if (!d) return null;
  return (
    <g>
      <path d={d} fill="none" stroke="rgba(40,25,10,.28)" strokeWidth={2.6} strokeLinecap="round" transform="translate(0.6 0.9)" />
      <path d={d} fill="none" stroke={THREADS[thread].color} strokeWidth={2} strokeLinecap="round" />
      <path d={d} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth={0.6} strokeLinecap="round" transform="translate(-0.3 -0.4)" />
    </g>
  );
}

/**
 * A stitched border, sewn just inside whatever it sits in, at a fixed
 * pitch in real pixels so it keeps its size on a phone and a desktop.
 */
export default function Stitch({
  pattern,
  thread,
  inset = 12,
  pitch = 11,
  className,
}: {
  pattern: StitchId;
  thread: Thread;
  inset?: number;
  pitch?: number;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [w, h] = size;
  let d = "";
  if (w > inset * 4 && h > inset * 4) {
    const x0 = inset;
    const y0 = inset;
    const x1 = w - inset;
    const y1 = h - inset;
    d = stitchAlong([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], pattern, pitch, true);
  }

  return (
    <svg
      ref={ref}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}
    >
      <Thread d={d} thread={thread} />
    </svg>
  );
}
