import { defineControls } from "@/components/playground/controls";

export const SLUG = "ripple-field";

export const controls = defineControls({
  spacing: { type: "slider", label: "Spacing", min: 12, max: 48, step: 2, default: 24, unit: "px" },
  dotSize: { type: "slider", label: "Dot size", min: 1, max: 6, step: 0.5, default: 2, unit: "px" },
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
