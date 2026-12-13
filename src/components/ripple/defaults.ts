import type { Element, FieldParams } from "./types";

/** The wall's field: the playground's defaults, one element picked. */
export const WALL_PARAMS: FieldParams = {
  element: "dots",
  glyphs: "classic",
  drift: 0,
  spacing: 24,
  dotSize: 2,
  amplitude: 12,
  speed: 240,
  wavelength: 80,
  autoRipple: true,
};

export const ELEMENT_LABELS: Record<Element, string> = {
  dots: "Dots",
  squares: "Squares",
  lines: "Lines",
  particles: "Dust",
  ascii: "ASCII",
};

/** On a dark ground: resting elements, and elements on a crest. */
export const DIM = "#a1a1a1";
export const BRIGHT = "#fafafa";
