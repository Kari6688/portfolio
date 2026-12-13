import { defaults } from "@/components/playground/controls/schema";
import { controls } from "./controls";
import type { Element, FieldParams, GlyphSet } from "./types";

/** The field as it first appears: the dials' defaults. */
export const WALL_PARAMS: FieldParams = defaults(controls);

export const ELEMENT_LABELS: Record<Element, string> = {
  dots: "Dots",
  squares: "Squares",
  lines: "Lines",
  particles: "Dust",
  ascii: "ASCII",
};

export const GLYPH_LABELS: Record<GlyphSet, string> = {
  classic: "Classic",
  blocks: "Blocks",
  binary: "Binary",
  symbols: "Symbols",
};

/** On a dark ground: resting elements, and elements on a crest. */
export const DIM = "#a1a1a1";
export const BRIGHT = "#fafafa";
