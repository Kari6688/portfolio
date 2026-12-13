// The field's dials, defined once for the wall's day 11 and the
// playground prototype. The schema helpers are pure TS (no Tailwind).
import { defineControls } from "@/components/playground/controls/schema";
import { ELEMENTS, GLYPH_SETS } from "./constants";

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

/** The sliders, in panel order. */
export const SLIDERS = ["drift", "spacing", "dotSize", "amplitude", "speed", "wavelength"] as const;
