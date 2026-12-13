export type Ripple = { x: number; y: number; born: number };

import type { ELEMENTS, GLYPH_SETS } from "./constants";

export type Element = (typeof ELEMENTS)[number];
export type GlyphSet = (typeof GLYPH_SETS)[number];

export type FieldParams = {
  element: Element;
  glyphs: GlyphSet;
  drift: number;
  spacing: number;
  dotSize: number;
  amplitude: number;
  speed: number;
  wavelength: number;
  autoRipple: boolean;
};

/** A rest position plus a stable per-element random seed in [0, 1). */
export type Dot = { x: number; y: number; seed: number };
