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
 * Three cells are left empty, spread out, because a scatter with no gaps
 * in it is a grid with the alignment taken away.
 *
 * All of it comes off the day number, so a tile is in the same place on
 * every visit and on every machine. A wall that rearranged itself
 * between two looks would be a wall nobody could point at anything on.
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
   * below needs to stay inside the cell.
   */
  h: number;
  /** Width over height, so one number carries the shape. */
  r: number;
};

export const COLS = 7;
export const ROWS = 4;

/* Three of the twenty-eight cells, kept empty and kept apart. */
const EMPTY = new Set([3, 11, 24]);

/*
  The share of its cell the biggest tile takes, and so the share the
  nudge has to work with: 0.74 of the cell for the tile, 0.26 for the
  nudge, split either side. The stylesheet holds the same number — it
  is the one place the two files have to agree, and it is named in
  both.
*/
const JAM = 0.82;

/* How much smaller the smallest tile is than the biggest. Its own
   number, not the one above: how much room the nudge gets and how
   varied the sizes are were two decisions sharing a constant. */
const SMALL = 0.78;

/*
  Every other column dropped by a quarter of a cell.

  Without it the nudge alone cannot hide the grid: the room a tile has
  to move inside its own cell is small — it is the room left over after
  the tile itself — so twenty-five of them still read as four rows with
  a wobble. Shifting alternate columns breaks the rows outright, and
  because a whole column moves together nothing inside it can collide
  and nothing beside it is in the same column to collide with.

  The cost is paid in height: the rows are laid out in the span that is
  left once the drop is taken off the bottom, so the cells are a little
  shorter rather than the bottom row hanging off the canvas.
*/
const STAGGER = 0.26;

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

/** The cells that hold a tile, in order. */
const cells = Array.from({ length: COLS * ROWS }, (_, i) => i).filter(
  (i) => !EMPTY.has(i),
);

/** A cell, as a percentage of the canvas. The stylesheet sizes tiles
    off these, so they are read from here rather than written twice. */
export const CELL = {
  w: 100 / COLS,
  h: (100 - STAGGER * (100 / ROWS)) / ROWS,
  jam: JAM,
};

/** Where a column's rows start: every other one begins lower down. */
const topOf = (col: number) => (col % 2 ? STAGGER * (100 / ROWS) : 0);

/**
 * The scatter: a cell each, nudged and resized inside it.
 *
 * `nth` is the tile's place in the set rather than its day, so a
 * filtered or shortened wall still fills the canvas from the top left.
 */
export function spotFor(day: number, nth: number): Spot {
  const cell = cells[nth % cells.length];
  const col = cell % COLS;
  const row = Math.floor(cell / COLS);

  /*
    The nudge, and the budget it has to live in. A tile is at most JAM
    of its cell in each direction — the stylesheet enforces that — so
    the half that is left over is what the nudge may spend, and the
    widest tile in the set still cannot cross a cell line.
  */
  const jx = (mix(day, 1) - 0.5) * CELL.w * (1 - JAM);
  /* 0.78, because a cell's vertical budget is its height less the
     caption, and the caption is roughly a fifth of it. */
  const jy = (mix(day, 2) - 0.5) * CELL.h * (1 - JAM) * 0.78;

  return {
    x: (col + 0.5) * CELL.w + jx,
    y: topOf(col) + (row + 0.5) * CELL.h + jy,
    h: SMALL + mix(day, 3) * (1 - SMALL),
    r: SHAPES[Math.floor(mix(day, 4) * SHAPES.length)],
  };
}

/** The same cells, squarely: the wall with the scatter taken out. */
export function tidyFor(nth: number): Spot {
  /* Straight through, not into the cells the scatter uses: the three
     it leaves empty are there to stop a scatter reading as a grid, and
     in a grid they are three holes in it.

     Half the stagger on every column rather than none on half of them,
     so squaring the wall up keeps it centred on the canvas instead of
     sliding the whole thing upward. */
  const top = (STAGGER * (100 / ROWS)) / 2;
  return {
    x: ((nth % COLS) + 0.5) * CELL.w,
    y: top + (Math.floor(nth / COLS) + 0.5) * CELL.h,
    h: 1,
    r: 0.8,
  };
}
