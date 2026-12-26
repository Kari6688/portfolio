/** Small colour sums for the footer's dials. */
type RGB = [number, number, number];

export const rgb = (hex: string): RGB => {
  const h = hex.replace("#", "");
  const full = h.length < 6 ? Array.from(h.slice(0, 3), (c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  return Number.isNaN(n) ? [0, 0, 0] : [n >> 16, (n >> 8) & 255, n & 255];
};

const toHex = (c: number[]) =>
  `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

const lum = ([r, g, b]: RGB) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;

export const hexOf = (hex: string) => toHex(rgb(hex));
export const isDark = (hex: string) => lum(rgb(hex)) < 0.42;

/** `k` of the way from one colour to another. */
export const mix = (from: string, to: string, k: number) => {
  const a = rgb(from);
  const b = rgb(to);
  return toHex(a.map((v, i) => v + (b[i] - v) * k));
};

/** Push a colour away from its own grey, or back toward it. */
export const vivid = (hex: string, k: number) => {
  const c = rgb(hex);
  const grey = lum(c) * 255;
  return toHex(c.map((v) => grey + (v - grey) * k));
};

/** The photos' colours are held down to read on white; this lifts them
    again for dark paper. */
export const onDark = (hex: string) => {
  const c = rgb(hex);
  const now = Math.max(0.05, lum(c));
  const want = 0.5 + now * 0.6;
  const up = c.map((v) => (v * want) / now);
  const over = Math.max(...up) / 255;
  // past full strength it goes paler rather than changing colour
  return over > 1 ? mix(toHex(up.map((v) => v / over)), "#ffffff", Math.min(0.5, (over - 1) * 0.35)) : toHex(up);
};
