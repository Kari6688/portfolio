// The animation loop on a canvas, shared by the wall's day 11 and the
// playground prototype. No React: give it a canvas and it runs until
// you call the function it returns.
import { AUTO_INTERVAL, MAX_RIPPLES } from "./constants";
import { drawElement } from "./draw-element";
import { displacement, makeGrid, prune, scatter, wander } from "./simulation";
import type { FieldParams, Ripple } from "./types";

export type FieldOptions = {
  /** Read every frame, so settings change without a restart. */
  params: () => FieldParams;
  /** Resting elements, and elements on a ring's crest. */
  dim: string;
  bright: string;
  /** Time stands still: a tap shows one frozen ring. */
  reduced: boolean;
};

/** One frame: the field at time `t` (seconds) under `ripples`, in CSS pixels. */
export function paint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: FieldParams,
  ripples: Ripple[],
  t: number,
  dim: string,
  bright: string,
): void {
  ctx.clearRect(0, 0, w, h);
  if (p.element === "ascii") {
    // Glyphs scale with spacing so the grid stays legible at any density.
    ctx.font = `${Math.round(p.spacing * 0.7 + p.dotSize * 2)}px ${getComputedStyle(ctx.canvas).fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }
  for (const cell of makeGrid(w, h, p.spacing)) {
    const rest = p.element === "particles" ? scatter(cell, p.spacing) : cell;
    const drift = wander(rest, t, p.drift, p.spacing);
    const dot = { x: rest.x + drift.x, y: rest.y + drift.y, seed: rest.seed };
    const { dx, dy, lift } = displacement(dot, ripples, t, p);
    ctx.globalAlpha = 0.35 + 0.65 * lift;
    ctx.fillStyle = lift > 0.5 ? bright : dim;
    ctx.strokeStyle = ctx.fillStyle;
    drawElement(ctx, { ...dot, dx, dy, lift }, p);
  }
  ctx.globalAlpha = 1;
}

/** Sizes the backing store to the canvas's box and device pixels (capped at 2). */
export function fit(canvas: HTMLCanvasElement): { w: number; h: number; dpr: number } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  return { w, h, dpr };
}

export function runField(canvas: HTMLCanvasElement, { params, dim, bright, reduced }: FieldOptions): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let ripples: Ripple[] = [];
  let raf = 0;
  let lastAuto = -Infinity;
  const start = performance.now();
  const now = () => (performance.now() - start) / 1000;

  const draw = () => {
    const p = params();
    const { w, h, dpr } = fit(canvas);
    const t = reduced ? 0.6 : now();
    if (!reduced && p.autoRipple && t - lastAuto > AUTO_INTERVAL) {
      lastAuto = t;
      ripples.push({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.2 + Math.random() * 0.6), born: t });
    }
    if (!reduced) ripples = prune(ripples, t, MAX_RIPPLES);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(ctx, w, h, p, ripples, t, dim, bright);
    if (!reduced) raf = requestAnimationFrame(draw);
  };

  const onPointer = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    ripples = [...ripples, { x: e.clientX - rect.left, y: e.clientY - rect.top, born: reduced ? 0 : now() }].slice(-MAX_RIPPLES);
    if (reduced) draw();
  };

  // Moving: the next frame picks up the size. Still: redraw on resize.
  const ro = new ResizeObserver(() => reduced && draw());
  ro.observe(canvas);
  canvas.addEventListener("pointerdown", onPointer);
  draw();
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    canvas.removeEventListener("pointerdown", onPointer);
  };
}
