"use client";

import { useEffect, useRef } from "react";
import { BRIGHT, DIM, WALL_PARAMS } from "./defaults";
import { fit, paint } from "./field";
import styles from "./ripple.module.css";

/**
 * Day 11 on the wall: the field caught with two rings going through it.
 * Drawn once (and again on resize); nothing moves.
 */
export default function RippleTile() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const draw = () => {
      const { w, h, dpr } = fit(canvas);
      const spacing = Math.max(10, Math.round(w / 16));
      const p = { ...WALL_PARAMS, spacing, dotSize: spacing / 12, amplitude: spacing / 2, wavelength: spacing * 3 };
      // A ring born r / speed seconds before t has its front r px out.
      const t = 1;
      const ring = (r: number) => ({ x: w * 0.5, y: h * 0.48, born: t - r / p.speed });
      const rings = [ring(w * 0.4), ring(w * 0.14)];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(ctx, w, h, p, rings, t, DIM, BRIGHT);
    };
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={styles.tile} role="img" aria-label="A dark field of dots with rings spreading through it">
      <canvas ref={ref} className={styles.canvas} />
    </div>
  );
}
