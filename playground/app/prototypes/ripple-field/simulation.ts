// Pure maths for the field. No React, no DOM: testable on its own.
import { RIPPLE_LIFETIME } from "./data";
import type { Dot, FieldParams, Ripple } from "./types";

/** A centred grid of rest positions covering width × height. */
export function makeGrid(width: number, height: number, spacing: number): Dot[] {
  const cols = Math.floor(width / spacing);
  const rows = Math.floor(height / spacing);
  const ox = (width - (cols - 1) * spacing) / 2;
  const oy = (height - (rows - 1) * spacing) / 2;
  const dots: Dot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dots.push({ x: ox + c * spacing, y: oy + r * spacing });
  return dots;
}

/**
 * How far a dot is pushed outward by every live ripple at time `t` (seconds).
 * Each ripple is a ring travelling at `speed`, shaped by a Gaussian so only
 * dots near the ring move, and fading linearly over its lifetime.
 */
export function displacement(dot: Dot, ripples: Ripple[], t: number, p: FieldParams): { dx: number; dy: number; lift: number } {
  let dx = 0;
  let dy = 0;
  let lift = 0;
  for (const r of ripples) {
    const age = t - r.born;
    if (age < 0 || age > RIPPLE_LIFETIME) continue;
    const vx = dot.x - r.x;
    const vy = dot.y - r.y;
    const dist = Math.hypot(vx, vy) || 1;
    const front = age * p.speed;
    const off = dist - front;
    const envelope = Math.exp(-(off * off) / (2 * p.wavelength * p.wavelength));
    const fade = 1 - age / RIPPLE_LIFETIME;
    const wave = Math.sin((off / p.wavelength) * Math.PI) * envelope * fade;
    dx += (vx / dist) * wave * p.amplitude;
    dy += (vy / dist) * wave * p.amplitude;
    lift += envelope * fade;
  }
  return { dx, dy, lift: Math.min(1, lift) };
}

/** Drops dead ripples and keeps at most `max`. */
export function prune(ripples: Ripple[], t: number, max: number): Ripple[] {
  return ripples.filter((r) => t - r.born <= RIPPLE_LIFETIME).slice(-max);
}
