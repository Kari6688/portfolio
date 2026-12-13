/**
 * The characters the koi are drawn in, darkest to brightest. The first
 * entry is open water and stays a space. Every glyph here is in Spline
 * Sans Mono, so each one is a full cell wide and the grid stays straight.
 */
export const CHARSETS = {
  classic: " .:-=+*#%@",
  dots: " .·:•oO0@",
  lines: " .-~=+#",
  slashes: " .,/|\\X#",
  binary: " .0011",
  letters: " .ckoiKOI",
  crosses: " .·+x*X#",
} as const;

export type Charset = keyof typeof CHARSETS;
export const CHARSET_NAMES = Object.keys(CHARSETS) as Charset[];

/** The ramp for a set, split into single characters. */
export const ramp = (name: string): string[] =>
  Array.from(CHARSETS[name as Charset] ?? CHARSETS.classic);
