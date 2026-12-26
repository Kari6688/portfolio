import type { Hung, Kind, Room, Work } from "./museum";

/**
 * Where everything hangs, in pixels, from one number: how many pixels a
 * centimetre is. Every picture on the wall shares it, so a miniature is
 * small and an altarpiece is not.
 */
export type Placed = {
  work: Work;
  /** The column it stands in, which is never narrower than its label. */
  x: number;
  col: number;
  /** The picture itself, inside that column. */
  left: number;
  top: number;
  w: number;
  h: number;
  /** Height of the stand under it; 0 for anything that hangs. */
  stand: number;
};
export type PlacedRoom = { room: Room; x: number; end: number; works: Placed[] };

/** Museums hang pictures with their middles about here, in cm. */
const EYE = 150;
/** Room left under the tallest pictures, for the label. */
const SKIRT = 38;
export const INTRO = 264;
const LABEL = 132;

/** The most wall that is ever in view, floor to top, in cm. */
export function wallHeight(rooms: Hung[]) {
  let top = 260;
  for (const r of rooms)
    for (const w of r.works) top = Math.max(top, bottomOf(w.h) + w.h + 18);
  return top;
}

const bottomOf = (h: number) => Math.max(SKIRT, EYE - h / 2);
const standFor = (h: number) => Math.min(105, Math.max(12, 140 - h / 2));

export function place(
  rooms: Hung[],
  kind: Kind,
  scale: number,
  floor: number,
  lead: number,
  tail: number,
) {
  const gap = Math.max(36, 48 * scale);
  let x = lead;
  const out: PlacedRoom[] = [];
  for (const { room, works } of rooms) {
    const start = x;
    x += INTRO + gap;
    const placed: Placed[] = [];
    for (const work of works) {
      const w = work.w * scale;
      const h = work.h * scale;
      const col = Math.max(w, LABEL);
      const standCm = kind === "Sculpture" ? standFor(work.h) : 0;
      const up = kind === "Sculpture" ? standCm : bottomOf(work.h);
      placed.push({
        work,
        x,
        col,
        left: x + (col - w) / 2,
        top: floor - up * scale - h,
        w,
        h,
        stand: standCm * scale,
      });
      x += col + gap;
    }
    x += gap * 1.5;
    out.push({ room, x: start, end: x, works: placed });
  }
  return { rooms: out, width: x + tail };
}
