/**
 * Where a tile sits on the wall.
 *
 * The wall is one screen. Nothing scrolls, so every tile has a real
 * position on a canvas of a known size rather than a place in a flow.
 *
 * In order, straight across and straight down. It is a calendar: the
 * numbers run one to twenty-five and reading them in that order is the
 * first thing anyone does with it, so the layout is the order and
 * nothing else. There was a scatter here for a while, dealt out at
 * random with each tile nudged inside its cell. It made a better
 * picture and a worse calendar, and the calendar is what the page is.
 *
 * Every number the layout turns on is in GRID rather than scattered
 * through this file, because they are the numbers worth turning: the
 * panel hands this module a Grid and the stylesheet the cell size that
 * comes out of it, so tuning the wall and shipping the tuning are the
 * same shape of change.
 */
export type Spot = {
  /** Across the canvas, 0–100. */
  x: number;
  /** Down the canvas, 0–100. */
  y: number;
  /** Width over height, so one number carries the shape. */
  r: number;
};

export type Grid = {
  cols: number;
  rows: number;
  /**
   * The share of its cell a tile takes. The stylesheet is handed the
   * same number — it is the one thing the two have to agree on — and
   * the rest of the cell is the air between tiles.
   */
  jam: number;
  /** Width over height. Portrait below 1, landscape above. */
  ratio: number;
};

export const GRID: Grid = { cols: 7, rows: 4, jam: 0.82, ratio: 0.8 };

/** A cell, as a percentage of the canvas. The stylesheet sizes tiles
    off these, so they are read from here rather than written twice. */
export function cellSize(g: Grid) {
  return { w: 100 / g.cols, h: 100 / g.rows, jam: g.jam };
}

/**
 * A tile's cell, by its place in the set.
 *
 * `nth` rather than the day number, so a shortened wall still fills the
 * canvas from the top left rather than leaving the gaps where the
 * missing days would have been.
 */
export function spotFor(nth: number, g: Grid): Spot {
  const size = cellSize(g);
  return {
    x: ((nth % g.cols) + 0.5) * size.w,
    y: (Math.floor(nth / g.cols) + 0.5) * size.h,
    r: g.ratio,
  };
}
