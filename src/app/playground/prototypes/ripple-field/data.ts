import { defineControls } from "@/components/playground/controls";

export const SLUG = "ripple-field";

export const ELEMENTS = ["dots", "squares", "lines", "particles", "ascii"] as const;
export const GLYPH_SETS = ["classic", "blocks", "binary", "symbols"] as const;

/** Lightest to heaviest: a glyph further along means a stronger wave. */
export const GLYPHS: Record<(typeof GLYPH_SETS)[number], string[]> = {
  classic: [".", ":", "-", "=", "+", "*", "#", "%", "@"],
  blocks: ["·", "░", "▒", "▓", "█"],
  binary: ["0", "1"],
  symbols: ["·", "+", "×", "*", "✳", "◆"],
};

export const controls = defineControls({
  element: { type: "select", label: "Element", options: ELEMENTS, default: "dots" },
  glyphs: { type: "select", label: "ASCII set", options: GLYPH_SETS, default: "classic" },
  drift: { type: "slider", label: "Drift", min: 0, max: 1, step: 0.05, default: 0 },
  spacing: { type: "slider", label: "Spacing", min: 12, max: 48, step: 2, default: 24, unit: "px" },
  dotSize: { type: "slider", label: "Size", min: 1, max: 6, step: 0.5, default: 2, unit: "px" },
  amplitude: { type: "slider", label: "Amplitude", min: 0, max: 30, step: 1, default: 12, unit: "px" },
  speed: { type: "slider", label: "Speed", min: 50, max: 600, step: 10, default: 240, unit: "px/s" },
  wavelength: { type: "slider", label: "Wavelength", min: 20, max: 200, step: 5, default: 80, unit: "px" },
  autoRipple: { type: "toggle", label: "Auto ripple", default: true },
});

/** A ripple fades out over this many seconds. */
export const RIPPLE_LIFETIME = 4;
/** Seconds between automatic ripples. */
export const AUTO_INTERVAL = 1.6;
/** Most ripples alive at once, to keep the frame cheap. */
export const MAX_RIPPLES = 12;
