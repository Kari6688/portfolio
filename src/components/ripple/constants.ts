// The field's fixed numbers and vocabularies, shared by the wall's day 11
// and the playground prototype.

export const ELEMENTS = ["dots", "squares", "lines", "particles", "ascii"] as const;
export const GLYPH_SETS = ["classic", "blocks", "binary", "symbols"] as const;

/** Lightest to heaviest: a glyph further along means a stronger wave. */
export const GLYPHS: Record<(typeof GLYPH_SETS)[number], string[]> = {
  classic: [".", ":", "-", "=", "+", "*", "#", "%", "@"],
  blocks: ["·", "░", "▒", "▓", "█"],
  binary: ["0", "1"],
  symbols: ["·", "+", "×", "*", "✳", "◆"],
};

/** A ripple fades out over this many seconds. */
export const RIPPLE_LIFETIME = 4;
/** Seconds between automatic ripples. */
export const AUTO_INTERVAL = 1.6;
/** Most ripples alive at once, to keep the frame cheap. */
export const MAX_RIPPLES = 12;
