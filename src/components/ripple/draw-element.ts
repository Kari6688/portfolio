// Draws one element of the field. Pure canvas calls; no React.
import { GLYPHS } from "./constants";
import { glyphFor } from "./simulation";
import type { FieldParams } from "./types";

export type Placed = { x: number; y: number; dx: number; dy: number; lift: number; seed: number };

export function drawElement(ctx: CanvasRenderingContext2D, e: Placed, p: FieldParams): void {
  const size = p.dotSize * (1 + e.lift * 0.6);
  const x = e.x + e.dx;
  const y = e.y + e.dy;

  switch (p.element) {
    case "dots":
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
      return;
    case "squares":
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
      return;
    case "lines": {
      // A dash that points the way the wave is pushing, longer where it is stronger.
      const len = p.spacing * (0.25 + 0.45 * e.lift);
      const mag = Math.hypot(e.dx, e.dy);
      const ux = mag > 0.01 ? e.dx / mag : 1;
      const uy = mag > 0.01 ? e.dy / mag : 0;
      ctx.lineWidth = Math.max(1, size * 0.6);
      ctx.beginPath();
      ctx.moveTo(x - ux * len * 0.5, y - uy * len * 0.5);
      ctx.lineTo(x + ux * len * 0.5, y + uy * len * 0.5);
      ctx.stroke();
      return;
    }
    case "particles": {
      // Mixed sizes, so the field reads as dust rather than a grid.
      const r = size * (0.35 + e.seed * 0.9);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case "ascii":
      ctx.fillText(glyphFor(e.lift, e.seed, GLYPHS[p.glyphs]), x, y);
      return;
  }
}
