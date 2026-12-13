"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { draw, stillFrame, type Face } from "./faces";
import type { Live } from "./useRecorder";

/**
 * One face, drawn. A canvas the size of its box, redrawn every frame
 * from `live`, or once from a made-up take when `still`.
 */
export default function Scope({
  face,
  live,
  still,
  className,
}: {
  face: Face;
  live?: MutableRefObject<Live>;
  still?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const c = cv.getContext("2d");
    if (!c) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let d = 1;
    const size = () => {
      d = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(cv.clientWidth * d));
      h = Math.max(1, Math.round(cv.clientHeight * d));
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
    };
    const paint = () => {
      size();
      c.clearRect(0, 0, w, h);
      const f = still || !live ? stillFrame() : { ...live.current, now: performance.now(), calm };
      draw[face](c, w, h, f, d);
    };
    if (still) {
      paint();
      const ro = new ResizeObserver(paint);
      ro.observe(cv);
      return () => ro.disconnect();
    }
    let raf = 0;
    const loop = () => {
      paint();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [face, live, still]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
