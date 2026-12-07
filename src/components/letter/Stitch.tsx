"use client";

import { useEffect, useRef, useState } from "react";
import { THREADS, type StitchId, type Thread } from "./code";

/**
 * A stitched border, sewn just inside whatever it sits in.
 *
 * A stand-in for day 8: the stitches are drawn at a fixed pitch in real
 * pixels, so they keep their size on a phone and a desktop, and the
 * pattern and thread are the two settings the real stitching will take.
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
  const color = THREADS[thread].color;
  let d = "";

  if (pattern !== "none" && w > inset * 4 && h > inset * 4) {
    const x0 = inset;
    const y0 = inset;
    const x1 = w - inset;
    const y1 = h - inset;
    /* Each side walked at the pitch, with its inward normal. */
    const sides: [number, number, number, number, number, number][] = [
      [x0, y0, x1, y0, 0, 1],
      [x1, y0, x1, y1, -1, 0],
      [x1, y1, x0, y1, 0, -1],
      [x0, y1, x0, y0, 1, 0],
    ];
    const f = (n: number) => n.toFixed(1);
    for (const [ax, ay, bx, by, nx, ny] of sides) {
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.round(len / pitch));
      const tx = (bx - ax) / len;
      const ty = (by - ay) / len;
      const step = len / n;
      for (let i = 0; i < n; i++) {
        const px = ax + tx * step * i;
        const py = ay + ty * step * i;
        const s = step;
        if (pattern === "running") {
          d += `M${f(px + tx * s * 0.15)} ${f(py + ty * s * 0.15)}L${f(px + tx * s * 0.75)} ${f(py + ty * s * 0.75)}`;
        } else if (pattern === "cross") {
          const cx = px + tx * s * 0.5;
          const cy = py + ty * s * 0.5;
          const r = s * 0.32;
          d += `M${f(cx - r)} ${f(cy - r)}L${f(cx + r)} ${f(cy + r)}M${f(cx + r)} ${f(cy - r)}L${f(cx - r)} ${f(cy + r)}`;
        } else if (pattern === "zigzag") {
          const a = s * 0.32;
          const o = i % 2 ? a : -a;
          d += `M${f(px + nx * o)} ${f(py + ny * o)}L${f(px + tx * s + nx * -o)} ${f(py + ty * s + ny * -o)}`;
        } else if (pattern === "blanket") {
          d += `M${f(px)} ${f(py)}L${f(px + tx * s)} ${f(py + ty * s)}`;
          d += `M${f(px + tx * s * 0.5)} ${f(py + ty * s * 0.5)}l${f(nx * s * 0.7)} ${f(ny * s * 0.7)}`;
        }
      }
    }
  }

  return (
    <svg ref={ref} className={className} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}>
      {/* A shadow under the thread first, so it sits on the paper rather than in it. */}
      <path d={d} fill="none" stroke="rgba(40,25,10,.28)" strokeWidth={2.6} strokeLinecap="round" transform="translate(0.6 0.9)" />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <path d={d} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth={0.6} strokeLinecap="round" transform="translate(-0.3 -0.4)" />
    </svg>
  );
}
