import { createContext, useContext } from "react";
import { THREADS, type Thread } from "./kit";

/**
 * The colours of the things on the card that are not the envelope's:
 * the four threads, the aida and its tacking thread. The desk can set
 * them from its dials; anywhere else they are what they always were.
 */
export type Palette = {
  threads: Record<Thread, string>;
  aida: string;
  tack: string;
};

export const PALETTE_DEFAULT: Palette = {
  threads: { red: THREADS.red.color, green: THREADS.green.color, gold: THREADS.gold.color, blue: THREADS.blue.color },
  aida: "#f7f1e4",
  tack: "#b3262f",
};

export const PaletteContext = createContext<Palette>(PALETTE_DEFAULT);
export const usePalette = () => useContext(PaletteContext);

/** Two hex colours mixed, t of the way from a to b. */
export function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => {
    const v = h.replace("#", "");
    const full = v.length === 3 ? [...v].map((c) => c + c).join("") : v.slice(0, 6);
    const n = parseInt(full, 16);
    return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
  };
  const x = p(a);
  const y = p(b);
  return "#" + x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, "0")).join("");
}
