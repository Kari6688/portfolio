"use client";

import { useEffect, useRef } from "react";
import { AUTO_INTERVAL, MAX_RIPPLES } from "./data";
import { drawElement } from "./draw-element";
import { displacement, makeGrid, prune, scatter, wander } from "./simulation";
import type { FieldParams, Ripple } from "./types";
import { useReducedMotion } from "./use-reduced-motion";
import { useTokenColor } from "./use-token-color";

/** Full-size canvas. Tap or click anywhere to start a ripple. */
export function RippleCanvas({ params }: { params: FieldParams }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ripples = useRef<Ripple[]>([]);
  const paramsRef = useRef(params);
  const dim = useTokenColor("--muted-foreground");
  const bright = useTokenColor("--foreground");
  const reduced = useReducedMotion();

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let raf = 0;
    let lastAuto = -Infinity;
    const start = performance.now();
    const now = () => (performance.now() - start) / 1000;

    const draw = () => {
      const p = paramsRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      // Reduced motion: time stands still, so a tap shows one frozen ring.
      const t = reduced ? 0.6 : now();
      if (!reduced && p.autoRipple && t - lastAuto > AUTO_INTERVAL) {
        lastAuto = t;
        ripples.current.push({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.2 + Math.random() * 0.6), born: t });
      }
      if (!reduced) ripples.current = prune(ripples.current, t, MAX_RIPPLES);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (p.element === "ascii") {
        // Glyphs scale with spacing so the grid stays legible at any density.
        ctx.font = `${Math.round(p.spacing * 0.7 + p.dotSize * 2)}px ${getComputedStyle(canvas).fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
      }
      for (const cell of makeGrid(w, h, p.spacing)) {
        const rest = p.element === "particles" ? scatter(cell, p.spacing) : cell;
        const drift = wander(rest, t, p.drift, p.spacing);
        const dot = { x: rest.x + drift.x, y: rest.y + drift.y, seed: rest.seed };
        const { dx, dy, lift } = displacement(dot, ripples.current, t, p);
        ctx.globalAlpha = 0.35 + 0.65 * lift;
        ctx.fillStyle = lift > 0.5 ? bright : dim;
        ctx.strokeStyle = ctx.fillStyle;
        drawElement(ctx, { ...dot, dx, dy, lift }, p);
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const t = reduced ? 0 : now();
      ripples.current = [...ripples.current, { x: e.clientX - rect.left, y: e.clientY - rect.top, born: t }].slice(-MAX_RIPPLES);
      if (reduced) draw();
    };

    const ro = new ResizeObserver(() => reduced && draw());
    ro.observe(canvas);
    canvas.addEventListener("pointerdown", onPointer);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [dim, bright, reduced]);

  return <canvas ref={canvasRef} className="absolute inset-0 size-full touch-manipulation font-mono" aria-label="Ripple field. Tap to make a ripple." />;
}
