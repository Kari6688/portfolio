// Pure maths for the field. No React, no DOM: testable on its own.
import { RIPPLE_LIFETIME } from "./constants";
import type { Dot, FieldParams, Ripple } from "./types";

/** Deterministic hash of two ints to [0, 1), so seeds survive resizes. */
export function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A centred grid of rest positions covering width × height. */
export function makeGrid(width: number, height: number, spacing: number): Dot[] {
  const cols = Math.floor(width / spacing);
  const rows = Math.floor(height / spacing);
  const ox = (width - (cols - 1) * spacing) / 2;
  const oy = (height - (rows - 1) * spacing) / 2;
  const dots: Dot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dots.push({ x: ox + c * spacing, y: oy + r * spacing, seed: hash(c, r) });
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

/** Particles: each grid cell holds one point scattered inside it. */
export function scatter(dot: Dot, spacing: number): Dot {
  const jx = hash(Math.floor(dot.seed * 1e6), 1) - 0.5;
  const jy = hash(Math.floor(dot.seed * 1e6), 2) - 0.5;
  return { x: dot.x + jx * spacing * 0.9, y: dot.y + jy * spacing * 0.9, seed: dot.seed };
}

/** Slow wandering offset at time t; `drift` 0 is still, 1 wanders about half a cell. */
export function wander(dot: Dot, t: number, drift: number, spacing: number): { x: number; y: number } {
  if (drift === 0) return { x: 0, y: 0 };
  const a = dot.seed * Math.PI * 2;
  const r = drift * spacing * 0.5;
  return { x: Math.sin(t * 0.7 + a) * r, y: Math.cos(t * 0.53 + a * 1.7) * r };
}

/** Picks a glyph: heavier glyphs where the wave is stronger. */
export function glyphFor(lift: number, seed: number, set: string[]): string {
  if (set.length === 2) return set[(seed + lift > 0.9 ? 1 : 0)];
  const i = Math.min(set.length - 1, Math.floor(lift * set.length));
  return set[i];
}
