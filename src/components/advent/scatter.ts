/**
 * Where a tile lands on the wall.
 *
 * The wall is one screen. Nothing scrolls, so every tile has a real
 * position on a canvas of a known size rather than a place in a flow —
 * and twenty-five free coordinates clump, overlap and leave holes.
 *
 * So the canvas is divided into cells and each tile is given one. Inside
 * its cell it is nudged off centre and sized a little differently from
 * its neighbours, which is what makes a grid of cells read as a scatter.
 * A tile never leaves its own cell, so two of them can never collide,
 * whatever the window is doing.
 *
 * Some cells are left empty, spread out, because a scatter with no gaps
 * in it is a grid with the alignment taken away.
 *
 * All of it comes off the day number, so a tile is in the same place on
 * every visit and on every machine. A wall that rearranged itself
 * between two looks would be a wall nobody could point at anything on.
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
  /**
   * The art's height as a fraction of the tallest a tile may be in its
   * cell. A fraction rather than a measurement, because what "tallest"
   * means is a sum the stylesheet knows and this does not: the cell's
   * share of the canvas, less the caption, less the room the nudge
   * needs to stay inside the cell.
   */
  h: number;
  /** Width over height, so one number carries the shape. */
  r: number;
};

export type Grid = {
  cols: number;
  rows: number;
  /**
   * Every other column dropped by this fraction of a cell.
   *
   * Without it the nudge alone cannot hide the grid: the room a tile has
   * to move inside its own cell is what is left after the tile itself,
   * so twenty-five of them still read as rows with a wobble. Shifting
   * alternate columns breaks the rows outright, and because a whole
   * column moves together nothing inside it can collide and nothing
   * beside it is in the same column to collide with.
   *
   * The cost is paid in height: the rows are laid out in the span left
   * once the drop is taken off the bottom, so the cells are a little
   * shorter rather than the bottom row hanging off the canvas.
   */
  stagger: number;
  /**
   * The share of its cell the biggest tile takes, and so the share the
   * nudge has to work with. The stylesheet is handed the same number —
   * it is the one thing the two have to agree on.
   */
  jam: number;
  /** How much smaller the smallest tile is than the biggest. */
  small: number;
  /** How many cells to leave empty, spread out. */
  gaps: number;
};

export const GRID: Grid = {
  cols: 7,
  rows: 4,
  stagger: 0.26,
  jam: 0.82,
  small: 0.78,
  gaps: 3,
};

/* A stable spread of numbers from one integer. Four different mixes of
   the same day, so position, size and shape are not the same curve. */
const mix = (n: number, salt: number) => {
  let x = (n * 2654435761 + salt * 40503) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};

/* Portrait, mostly: the tiles are small and a landscape one at this size
   reads as a different kind of object rather than a nearer one. */
const SHAPES = [0.78, 0.84, 1, 0.72];

/**
 * The cells that hold a tile, in order.
 *
 * The empty ones are spaced evenly through the set rather than picked,
 * so changing how many there are moves them all rather than adding one
 * on the end — and so no two of them are ever neighbours.
 */
export function cellsFor(g: Grid, count: number): number[] {
  const total = Math.max(1, g.cols * g.rows);
  const gaps = Math.max(0, Math.min(g.gaps, total - count));
  const empty = new Set<number>();
  for (let i = 0; i < gaps; i += 1) {
    empty.add(Math.round(((i + 0.65) * total) / (gaps + 0.3)) % total);
  }
  const open = Array.from({ length: total }, (_, i) => i).filter(
    (i) => !empty.has(i),
  );
  return open.length ? open : [0];
}

/** A cell, as a percentage of the canvas. The stylesheet sizes tiles off
    these, so they are read from here rather than written twice. */
export function cellSize(g: Grid) {
  return {
    w: 100 / g.cols,
    h: (100 - g.stagger * (100 / g.rows)) / g.rows,
    jam: g.jam,
  };
}

/** Where a column's rows start: every other one begins lower down. */
const topOf = (col: number, g: Grid) =>
  col % 2 ? g.stagger * (100 / g.rows) : 0;

/**
 * Which cell each tile gets, shuffled.
 *
 * Deal the cells out at random rather than in order — a scatter that
 * only jogged each tile inside the cell its number earned it would
 * still read down the numbers, which is the one thing a scatter is
 * not for. Seeded, so a given shuffle is stable while it is on screen
 * and a fresh one is a new number rather than a re-render.
 */
export function dealFor(cells: number[], count: number, seed: number) {
  const out = cells.slice();
  /* Fisher-Yates, from the back, off the same mix the rest uses. */
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(mix(seed * 977 + i, 7) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, Math.max(count, 1));
}

/**
 * The scatter: a cell each, nudged and resized inside it.
 *
 * The cell comes in rather than being worked out here, because which
 * cell a tile gets is the shuffle's business and what it does inside
 * one is this function's.
 */
export function spotFor(day: number, cell: number, g: Grid, seed: number): Spot {
  const n = day + seed * 1013;
  const col = cell % g.cols;
  const row = Math.floor(cell / g.cols);
  const size = cellSize(g);

  /*
    The nudge, and the budget it has to live in. A tile is at most
    g.jam of its cell in each direction — the stylesheet enforces that —
    so the half that is left over is what the nudge may spend, and the
    widest tile in the set still cannot cross a cell line.
  */
  const jx = (mix(n, 1) - 0.5) * size.w * (1 - g.jam);
  /* 0.78, because a cell's vertical budget is its height less the
     caption, and the caption is roughly a fifth of it. */
  const jy = (mix(n, 2) - 0.5) * size.h * (1 - g.jam) * 0.78;

  return {
    x: (col + 0.5) * size.w + jx,
    y: topOf(col, g) + (row + 0.5) * size.h + jy,
    h: g.small + mix(n, 3) * (1 - g.small),
    r: SHAPES[Math.floor(mix(n, 4) * SHAPES.length)],
  };
}

/**
 * The wall in order: straight across, straight down, by day.
 *
 * Every cell, not the scatter's: the ones it leaves empty are there to
 * stop a scatter reading as a grid, and in a grid they are holes in
 * it. No nudge, no shuffle and one size, because the whole of what
 * this view is for is reading the numbers in the order they come.
 *
 * Half the stagger on every column rather than none on half of them,
 * so squaring the wall up keeps it centred on the canvas instead of
 * sliding the whole thing upward.
 */
export function tidyFor(nth: number, g: Grid): Spot {
  const size = cellSize(g);
  const top = (g.stagger * (100 / g.rows)) / 2;
  return {
    x: ((nth % g.cols) + 0.5) * size.w,
    y: top + Math.floor(nth / g.cols) * size.h + size.h / 2,
    h: 1,
    r: 0.8,
  };
}
