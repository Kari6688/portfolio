"use client";

import { useEffect, useRef } from "react";
import { paintCloth, paintStitches } from "./draw";
import { motifs, N } from "./patterns";

/**
 * Day 17 on the wall: the tree, stitched and at rest, close up on the
 * cloth so the crosses read as thread. Drawn once; nothing moves.
 */
export default function StitchTile() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const draw = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(r.width * dpr);
      const H = Math.round(r.height * dpr);
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      /* the tree is 17 wide and 20 tall, from row 4; fit it with a margin */
      const cell = Math.min(W / 21, H / 24);
      const f = { cell, ox: W / 2 - (N / 2) * cell, oy: H / 2 - (4 + 10) * cell };
      paintCloth(ctx, W, H, f);
      paintStitches(ctx, f, motifs[1].grid);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="A Christmas tree cross-stitched in greens, with a gold star and red baubles, on cream Aida"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
    />
  );
}
