/**
 * Where a tile lands on the wall.
 *
 * The wall is not a grid, and it is not random either. Twenty-five boxes
 * in a grid read as a spreadsheet; twenty-five at genuinely random points
 * clump, overlap, and leave holes. So the columns do the distributing —
 * nothing can collide, and the wall reflows on any screen without a
 * single measurement — and these numbers do the scattering inside them:
 * each tile takes part of its column's width and sits somewhere across
 * it, so no two edges line up and the columns stop reading as columns.
 *
 * All of it comes off the day number, so a tile is in the same place on
 * every visit and on every machine. A wall that rearranged itself
 * between two looks would be a wall nobody could point at anything on.
 */
export type Spot = {
  /** Share of the column the tile takes, 0–1. */
  w: number;
  /** How far across the rest of the column it sits, 0–1. */
  off: number;
  /** Its shape. */
  ratio: string;
  /** Extra air under it, in rem, so the rows do not line up either. */
  drop: number;
};

/* A stable spread of numbers from one integer. Three different mixes of
   the same day, so width, offset and shape are not all the same curve. */
const mix = (n: number, salt: number) => {
  let x = (n * 2654435761 + salt * 40503) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};

const RATIOS = ["3 / 4", "4 / 5", "1 / 1", "5 / 6"];

export function spotFor(day: number): Spot {
  const a = mix(day, 1);
  const b = mix(day, 2);
  const c = mix(day, 3);
  /* Never below two thirds: a tile much smaller than its neighbours
     reads as a different kind of thing rather than as one further off. */
  const w = 0.66 + a * 0.34;
  return {
    w,
    off: b,
    ratio: RATIOS[Math.floor(c * RATIOS.length)],
    drop: 0.5 + mix(day, 4) * 3.25,
  };
}
